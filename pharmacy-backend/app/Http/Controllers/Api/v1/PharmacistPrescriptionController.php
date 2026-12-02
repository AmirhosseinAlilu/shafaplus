<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Prescription\ReviewPrescriptionRequest;
use App\Http\Resources\PrescriptionResource;
use App\Models\Prescription;
use App\Services\PrescriptionService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;

class PharmacistPrescriptionController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        private readonly PrescriptionService $prescriptionService
    ) {}

    /**
     * Prescriptions queue for pharmacist review.
     */
    public function index(): JsonResponse
    {
        $queue = $this->prescriptionService->getPharmacistQueue();

        return $this->successResponse(
            PrescriptionResource::collection($queue),
            'Pharmacist verification queue retrieved.'
        );
    }

    /**
     * Pharmacist submits item reviews and alternatives.
     */
    public function review(ReviewPrescriptionRequest $request, Prescription $prescription): JsonResponse
    {
        $reviewedPrescription = $this->prescriptionService->reviewPrescription(
            $prescription,
            $request->user(),
            $request->validated('items')
        );

        return $this->successResponse(
            new PrescriptionResource($reviewedPrescription),
            'Pharmacist clinical review submitted and prescription status updated.'
        );
    }
}
