<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Consultation\ConfirmConsultationRequest;
use App\Http\Resources\ConsultationResource;
use App\Http\Resources\ConsultationSlotResource;
use App\Services\ConsultationService;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConsultationController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        private readonly ConsultationService $consultationService
    ) {}

    /**
     * List all consultation slots with dynamic status.
     */
    public function slots(Request $request): JsonResponse
    {
        $pharmacistId = $request->query('pharmacist_id') ? (int) $request->query('pharmacist_id') : null;
        $date = $request->query('date');

        $slots = $this->consultationService->getSlots($pharmacistId, $date);

        return $this->successResponse(
            ConsultationSlotResource::collection($slots),
            'Consultation schedule slots retrieved.'
        );
    }

    /**
     * Acquire a 5-minute hold on a consultation slot.
     */
    public function hold(Request $request, int $id): JsonResponse
    {
        $slot = $this->consultationService->holdSlot($id, $request->user());

        return $this->successResponse(
            new ConsultationSlotResource($slot),
            'Consultation slot locked exclusively for 5 minutes. Please complete booking before lease expiry.'
        );
    }

    /**
     * Finalize and confirm consultation booking.
     */
    public function confirm(ConfirmConsultationRequest $request, int $id): JsonResponse
    {
        $consultation = $this->consultationService->confirmBooking(
            $id,
            $request->user(),
            $request->validated('topic'),
            $request->validated('notes')
        );

        return $this->successResponse(
            new ConsultationResource($consultation),
            'Consultation appointment confirmed and locked permanently.',
            201
        );
    }

    /**
     * Get user's booked consultations.
     */
    public function myConsultations(Request $request): JsonResponse
    {
        $consultations = $this->consultationService->getUserConsultations($request->user());

        return $this->successResponse(
            ConsultationResource::collection($consultations),
            'Confirmed consultations retrieved.'
        );
    }
}
