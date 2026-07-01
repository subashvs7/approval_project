<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Provides a single, consistent JSON envelope for every API response:
 *
 * {
 *   "success": bool,
 *   "message": string,
 *   "data":    mixed|null,
 *   "errors":  object|null,
 *   "meta":    { pagination } | null
 * }
 */
trait ApiResponse
{
    protected function successResponse(
        mixed $data = null,
        string $message = 'Success',
        int $status = 200,
        ?array $meta = null
    ): JsonResponse {
        $payload = [
            'success' => true,
            'message' => $message,
            'data' => $data,
        ];

        if ($meta !== null) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    protected function errorResponse(
        string $message = 'Something went wrong',
        int $status = 400,
        mixed $errors = null
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors,
        ], $status);
    }

    protected function createdResponse(mixed $data = null, string $message = 'Created successfully'): JsonResponse
    {
        return $this->successResponse($data, $message, 201);
    }

    protected function noContentResponse(string $message = 'Deleted successfully'): JsonResponse
    {
        return $this->successResponse(null, $message, 200);
    }

    /**
     * Wrap a paginator (or a resource collection backed by a paginator)
     * into the standard envelope with pagination meta.
     */
    protected function paginatedResponse(
        LengthAwarePaginator|AnonymousResourceCollection $paginator,
        string $message = 'Success'
    ): JsonResponse {
        if ($paginator instanceof AnonymousResourceCollection) {
            $resource = $paginator->resource;
            $data = $paginator->resolve();
        } else {
            $resource = $paginator;
            $data = $paginator->items();
        }

        return $this->successResponse($data, $message, 200, [
            'pagination' => [
                'total' => $resource->total(),
                'count' => $resource->count(),
                'per_page' => $resource->perPage(),
                'current_page' => $resource->currentPage(),
                'last_page' => $resource->lastPage(),
                'from' => $resource->firstItem(),
                'to' => $resource->lastItem(),
            ],
        ]);
    }
}
