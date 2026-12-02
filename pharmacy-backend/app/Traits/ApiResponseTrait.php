<?php

declare(strict_types=1);

namespace App\Traits;

use Illuminate\Http\JsonResponse;

trait ApiResponseTrait
{
    /**
     * Send a standardized successful JSON response.
     */
    protected function successResponse(
        mixed $data = null,
        string $message = 'Operation completed successfully.',
        int $statusCode = 200,
        array $meta = []
    ): JsonResponse {
        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => $data,
            'meta' => empty($meta) ? (object) [] : $meta,
        ], $statusCode);
    }

    /**
     * Send a standardized error JSON response.
     */
    protected function errorResponse(
        string $message = 'An error occurred while processing the request.',
        int $statusCode = 400,
        mixed $data = null,
        array $meta = []
    ): JsonResponse {
        return response()->json([
            'status' => 'error',
            'message' => $message,
            'data' => $data,
            'meta' => empty($meta) ? (object) [] : $meta,
        ], $statusCode);
    }
}
