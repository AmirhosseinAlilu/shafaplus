<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Drug\CheckInteractionsRequest;
use App\Services\DrugService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;

class CartController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        private readonly DrugService $drugService
    ) {}

    /**
     * Check medical drug interactions for items in cart or prescription.
     */
    public function checkInteractions(CheckInteractionsRequest $request): JsonResponse
    {
        $analysis = $this->drugService->checkInteractions(
            $request->validated('drug_ids')
        );

        $message = $analysis['has_interactions']
            ? ($analysis['has_high_risk']
                ? 'HIGH-RISK DRUG INTERACTION WARNING! Critical pharmacological conflict detected.'
                : 'Moderate drug interaction detected. Please review clinical guidance.')
            : 'No known drug-drug interactions detected among the selected items.';

        return $this->successResponse($analysis, $message);
    }
}
