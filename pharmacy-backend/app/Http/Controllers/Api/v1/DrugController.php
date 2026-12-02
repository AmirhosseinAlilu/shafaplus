<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Resources\DrugResource;
use App\Models\Drug;
use App\Services\DrugService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DrugController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        private readonly DrugService $drugService
    ) {}

    /**
     * Get paginated & cached drug list with search & category filters.
     */
    public function index(Request $request): JsonResponse
    {
        $paginator = $this->drugService->listDrugs($request->query());

        return $this->successResponse(
            DrugResource::collection($paginator->items()),
            'Drug catalog retrieved successfully.',
            200,
            [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ]
        );
    }

    /**
     * Get available drug categories.
     */
    public function categories(): JsonResponse
    {
        $categories = $this->drugService->getCategories();

        return $this->successResponse($categories, 'Drug categories retrieved successfully.');
    }

    /**
     * Get single drug details.
     */
    public function show(Drug $drug): JsonResponse
    {
        $drug->load(['interactions.interactsWithDrug']);

        return $this->successResponse(
            new DrugResource($drug),
            'Drug details retrieved successfully.'
        );
    }
}
