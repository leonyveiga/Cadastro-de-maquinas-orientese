<?php
declare(strict_types=1);

final class ConfigRepository
{
    public function __construct(private PDO $db) {}

    public function all(): array
    {
        $saved = $this->db->query('SELECT chave, valor FROM configuracoes')->fetchAll(PDO::FETCH_KEY_PAIR);

        return $saved + ['wa' => '', 'msg' => '', 'lbl' => 'sq', 'paper' => 'a4'];
    }

    public function save(array $cfg): void
    {
        $allowed = ['lbl' => ['sq', 'md', 'st'], 'paper' => ['a4', 'roll']];
        $st = $this->db->prepare('REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)');

        foreach (['wa', 'msg', 'lbl', 'paper'] as $key) {
            if (!isset($cfg[$key]) || !is_scalar($cfg[$key])) {
                continue;
            }
            $value = mb_substr(trim((string) $cfg[$key]), 0, 500);
            if ($key === 'wa') {
                $value = preg_replace('/\D/', '', $value);
            }
            if (isset($allowed[$key]) && !in_array($value, $allowed[$key], true)) {
                continue;
            }
            $st->execute([$key, $value]);
        }
    }
}
