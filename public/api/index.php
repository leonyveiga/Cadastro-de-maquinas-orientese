<?php
declare(strict_types=1);

require __DIR__ . '/../../src/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$respond = static function (array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
};

try {
    $method = $_SERVER['REQUEST_METHOD'];
    $route = $_GET['r'] ?? '';
    $id = (string) ($_GET['id'] ?? '');
    $body = [];

    if ($method !== 'GET') {
        // Cabeçalho próprio obriga preflight em requisições de outros sites (proteção CSRF).
        if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') {
            throw new ApiException('Requisição não permitida.', 403);
        }
        $raw = file_get_contents('php://input');
        if ($raw !== '') {
            $body = json_decode($raw, true);
            if (!is_array($body)) {
                throw new ApiException('JSON inválido ou grande demais.', 400);
            }
        }
    }

    $file = __DIR__ . '/../../config/config.php';
    if (!is_file($file)) {
        throw new ApiException('Crie config/config.php a partir de config.example.php.', 500);
    }
    $db = Database::connect((require $file)['db']);
    $machines = new MachineRepository($db);
    $config = new ConfigRepository($db);

    switch ("$method $route") {
        case 'GET data':
            $respond(['cfg' => $config->all(), 'items' => $machines->all()]);
        case 'POST machines':
            $respond(['item' => $machines->create($body)], 201);
        case 'PUT machines':
            $respond(['item' => $machines->update($id, $body)]);
        case 'DELETE machines':
            $machines->delete($id);
            $respond(['ok' => true]);
        case 'PUT config':
            $config->save($body);
            $respond(['cfg' => $config->all()]);
        case 'POST import':
            $rows = $body['rows'] ?? null;
            if (!is_array($rows)) {
                throw new ApiException('Nenhuma linha recebida.');
            }
            $replace = ($body['mode'] ?? '') === 'replace';
            $result = $machines->import($rows, $replace);
            if ($replace && is_array($body['cfg'] ?? null)) {
                $config->save($body['cfg']);
            }
            $respond($result);
        default:
            throw new ApiException('Rota não encontrada.', 404);
    }
} catch (ApiException $e) {
    $respond(['error' => $e->getMessage()], $e->status);
} catch (PDOException $e) {
    error_log((string) $e);
    $respond(['error' => 'Erro no banco de dados. Verifique se o MySQL está ligado e se o schema.sql foi importado.'], 500);
} catch (Throwable $e) {
    error_log((string) $e);
    $respond(['error' => 'Erro interno. Veja storage/logs/app.log.'], 500);
}
