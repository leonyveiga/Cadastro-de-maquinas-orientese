<?php
declare(strict_types=1);

final class MachineRepository
{
    /** campo na API => coluna no banco */
    private const MAP = [
        'id' => 'id', 'emp' => 'emp', 'set' => 'setor_sigla', 'num' => 'num',
        'empresa' => 'empresa', 'setor' => 'setor', 'filial' => 'filial', 'nome' => 'nome',
        'serie' => 'serie', 'desc' => 'descricao', 'comp' => 'comp', 'cpu' => 'cpu',
        'ramQ' => 'ram_qtd', 'ramT' => 'ram_tipo', 'ramF' => 'ram_freq', 'so' => 'so',
        'nb' => 'nb', 'tec' => 'tec', 'mou' => 'mou',
    ];
    private const BOOLS = ['comp', 'nb', 'tec', 'mou'];

    public function __construct(private PDO $db) {}

    public function all(): array
    {
        $rows = $this->db->query('SELECT * FROM maquinas ORDER BY seq DESC')->fetchAll();

        return array_map($this->toApi(...), $rows);
    }

    public function find(string $id): array
    {
        $st = $this->db->prepare('SELECT * FROM maquinas WHERE id = ?');
        $st->execute([$id]);
        $row = $st->fetch();
        if (!$row) {
            throw new ApiException('Máquina não encontrada.', 404);
        }

        return $this->toApi($row);
    }

    public function create(array $input): array
    {
        $data = $this->validate($input);

        return $this->transaction(function () use ($data) {
            $data['num'] = $this->nextNumber($data['emp'], $data['set']);
            $data['id'] = $this->makeId($data);
            $this->insert($data);

            return $this->find($data['id']);
        });
    }

    /** ID, siglas e número não mudam na edição: a etiqueta já pode estar colada. */
    public function update(string $id, array $input): array
    {
        $current = $this->find($id);
        $data = $this->validate(['emp' => $current['emp'], 'set' => $current['set']] + $input);
        unset($data['emp'], $data['set']);

        $sets = [];
        $values = [];
        foreach ($data as $field => $value) {
            $sets[] = self::MAP[$field] . ' = ?';
            $values[] = $value;
        }
        $values[] = $id;

        $this->guardDuplicate(function () use ($sets, $values) {
            $sql = 'UPDATE maquinas SET ' . implode(', ', $sets) . ', updated_at = NOW() WHERE id = ?';
            $this->db->prepare($sql)->execute($values);
        });

        return $this->find($id);
    }

    public function delete(string $id): void
    {
        $st = $this->db->prepare('DELETE FROM maquinas WHERE id = ?');
        $st->execute([$id]);
        if ($st->rowCount() === 0) {
            throw new ApiException('Máquina não encontrada.', 404);
        }
    }

    /**
     * Importa linhas de planilha, CSV ou backup JSON. Tudo ou nada em caso de falha
     * do banco; linhas incompletas ou duplicadas são ignoradas e contadas.
     */
    public function import(array $rows, bool $replace): array
    {
        return $this->transaction(function () use ($rows, $replace) {
            if ($replace) {
                $this->db->exec('DELETE FROM maquinas');
                $this->db->exec('DELETE FROM sequencias');
                // o backup lista da mais nova para a mais antiga
                $rows = array_reverse($rows);
            }

            $ids = [];
            $skipped = 0;
            foreach ($rows as $row) {
                if (!is_array($row)) {
                    $skipped++;
                    continue;
                }
                try {
                    $ids[] = $this->importRow($row);
                } catch (ApiException) {
                    $skipped++;
                }
            }

            if ($replace && $rows && !$ids) {
                throw new ApiException('Nenhuma linha válida no backup. Nada foi alterado.');
            }

            return ['added' => count($ids), 'skipped' => $skipped, 'ids' => $ids];
        });
    }

    private function importRow(array $r): string
    {
        $get = static function (string $a, string $b) use ($r): string {
            $v = $r[$a] ?? $r[$b] ?? '';
            return is_scalar($v) ? trim((string) $v) : '';
        };
        $flag = static function (string $a, string $b, bool $default) use ($r): bool {
            $v = $r[$a] ?? $r[$b] ?? null;
            if ($v === null) {
                return $default;
            }
            return is_bool($v) ? $v : in_array(strtoupper(trim((string) $v)), ['SIM', 'S', 'TRUE', '1', 'X'], true);
        };

        $empresa = $get('Empresa', 'empresa');
        $setor = $get('Setor', 'setor');

        $data = $this->validate([
            'empresa' => $empresa,
            'setor' => $setor,
            'emp' => $get('Sigla_Empresa', 'emp') ?: mb_substr(self::sigla($empresa), 0, 4),
            'set' => $get('Sigla_Setor', 'set') ?: mb_substr(self::sigla($setor), 0, 3),
            'filial' => $get('Filial', 'filial'),
            'nome' => $get('Nome_Maquina', 'nome'),
            'serie' => $get('Numero_Serie', 'serie'),
            'desc' => $get('Descricao', 'desc'),
            'comp' => $flag('Computador', 'comp', true),
            'cpu' => $get('Processador', 'cpu'),
            'ramQ' => preg_replace('/\D/', '', $get('Quantidade_RAM_GB', 'ramQ')),
            'ramT' => strtoupper($get('Tipo_RAM', 'ramT')),
            'ramF' => preg_replace('/\D/', '', $get('Frequencia_RAM_MHz', 'ramF')),
            'so' => $get('Sistema_Operacional', 'so'),
            'nb' => $flag('Notebook', 'nb', false),
            'tec' => $flag('Teclado_Auxiliar', 'tec', false),
            'mou' => $flag('Mouse_Auxiliar', 'mou', false),
        ]);

        // Preserva o ID original (já impresso em etiqueta) quando estiver livre.
        $id = $get('ID', 'id');
        if (preg_match('/^[A-Z0-9]+-[A-Z0-9]+-(\d+)$/', $id, $m) && strlen($id) <= 40 && !$this->exists($id)) {
            $data['id'] = $id;
            $data['num'] = (int) $m[1];
            [$emp, $set] = explode('-', $id);
            $this->reserveNumber($emp, $set, $data['num']);
        } else {
            $data['num'] = $this->nextNumber($data['emp'], $data['set']);
            $data['id'] = $this->makeId($data);
        }

        $this->insert($data);

        return $data['id'];
    }

    private function validate(array $in): array
    {
        $text = static function (string $key, int $max = 120) use ($in): string {
            $v = $in[$key] ?? '';
            return is_scalar($v) ? mb_substr(trim((string) $v), 0, $max) : '';
        };

        $d = [
            'emp' => mb_substr(self::sigla($text('emp')), 0, 12),
            'set' => mb_substr(self::sigla($text('set')), 0, 12),
            'empresa' => preg_replace('/\s+/u', ' ', $text('empresa')),
            'setor' => $text('setor'),
            'filial' => $text('filial'),
            'nome' => preg_replace('/\s+/u', ' ', $text('nome')) ?: null,
            'serie' => $text('serie'),
            'desc' => $text('desc', 255),
        ];
        if ($d['emp'] === '' || $d['set'] === '' || $d['empresa'] === '' || $d['setor'] === '') {
            throw new ApiException('Preencha Empresa, Sigla da empresa, Setor e Sigla do setor.');
        }

        $comp = !empty($in['comp']);
        $nb = $comp && !empty($in['nb']);

        return $d + [
            'comp' => (int) $comp,
            'cpu' => $comp ? $text('cpu') : '',
            'ramQ' => $comp ? $text('ramQ', 8) : '',
            'ramT' => $comp ? $text('ramT', 8) : '',
            'ramF' => $comp ? $text('ramF', 8) : '',
            'so' => $comp ? $text('so') : '',
            'nb' => (int) $nb,
            'tec' => (int) ($nb && !empty($in['tec'])),
            'mou' => (int) ($nb && !empty($in['mou'])),
        ];
    }

    private static function sigla(string $s): string
    {
        $map = ['á'=>'a','à'=>'a','â'=>'a','ã'=>'a','ä'=>'a','é'=>'e','ê'=>'e','è'=>'e','ë'=>'e','í'=>'i','î'=>'i','ì'=>'i','ï'=>'i',
                'ó'=>'o','ô'=>'o','õ'=>'o','ò'=>'o','ö'=>'o','ú'=>'u','û'=>'u','ù'=>'u','ü'=>'u','ç'=>'c','ñ'=>'n'];

        return strtoupper(preg_replace('/[^a-z0-9]/i', '', strtr(mb_strtolower($s), $map)));
    }

    /** Atômico: dois cadastros simultâneos nunca recebem o mesmo número. */
    private function nextNumber(string $emp, string $set): int
    {
        $this->db->prepare(
            'INSERT INTO sequencias (emp, setor_sigla, ultimo) VALUES (?, ?, LAST_INSERT_ID(1))
             ON DUPLICATE KEY UPDATE ultimo = LAST_INSERT_ID(ultimo + 1)'
        )->execute([$emp, $set]);

        return (int) $this->db->query('SELECT LAST_INSERT_ID()')->fetchColumn();
    }

    private function reserveNumber(string $emp, string $set, int $num): void
    {
        $this->db->prepare(
            'INSERT INTO sequencias (emp, setor_sigla, ultimo) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE ultimo = GREATEST(ultimo, ?)'
        )->execute([$emp, $set, $num, $num]);
    }

    private function makeId(array $d): string
    {
        return sprintf('%s-%s-%03d', $d['emp'], $d['set'], $d['num']);
    }

    private function exists(string $id): bool
    {
        $st = $this->db->prepare('SELECT 1 FROM maquinas WHERE id = ?');
        $st->execute([$id]);

        return (bool) $st->fetchColumn();
    }

    private function insert(array $data): void
    {
        $columns = array_map(static fn(string $f) => self::MAP[$f], array_keys($data));
        $marks = implode(', ', array_fill(0, count($data), '?'));
        $sql = 'INSERT INTO maquinas (' . implode(', ', $columns) . ") VALUES ($marks)";

        $this->guardDuplicate(fn() => $this->db->prepare($sql)->execute(array_values($data)));
    }

    private function guardDuplicate(callable $fn): void
    {
        try {
            $fn();
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? 0) !== 1062) {
                throw $e;
            }
            throw new ApiException(
                str_contains($e->getMessage(), 'uk_empresa_nome')
                    ? 'Esta empresa já possui uma máquina com esse nome.'
                    : 'Já existe uma máquina com esse ID.',
                409
            );
        }
    }

    private function transaction(callable $fn): mixed
    {
        $this->db->beginTransaction();
        try {
            $result = $fn();
            $this->db->commit();
            return $result;
        } catch (Throwable $e) {
            $this->db->rollBack();
            throw $e;
        }
    }

    private function toApi(array $row): array
    {
        $item = [];
        foreach (self::MAP as $field => $column) {
            $item[$field] = in_array($field, self::BOOLS, true) ? (bool) $row[$column] : ($row[$column] ?? '');
        }

        return $item + ['createdAt' => $row['created_at'], 'updatedAt' => $row['updated_at']];
    }
}
