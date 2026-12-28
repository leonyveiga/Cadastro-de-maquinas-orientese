<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('error_log', __DIR__ . '/../storage/logs/app.log');

require __DIR__ . '/Database.php';
require __DIR__ . '/ApiException.php';
require __DIR__ . '/MachineRepository.php';
require __DIR__ . '/ConfigRepository.php';
