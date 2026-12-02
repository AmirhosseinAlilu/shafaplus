<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BusinessLogicException extends Exception
{
    public function __construct(
        string $message,
        private readonly int $statusCode = 422,
        private readonly mixed $errorData = null
    ) {
        parent::__construct($message, $statusCode);
    }

    public function getStatusCode(): int
    {
        return $this->statusCode;
    }

    public function getErrorData(): mixed
    {
        return $this->errorData;
    }

    public function render(Request $request): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => $this->getMessage(),
            'data' => $this->errorData,
            'meta' => (object) [],
        ], $this->statusCode);
    }
}
