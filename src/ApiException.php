<?php
declare(strict_types=1);

/** Erro cuja mensagem pode ser mostrada ao usuário. */
final class ApiException extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 422)
    {
        parent::__construct($message);
    }
}
