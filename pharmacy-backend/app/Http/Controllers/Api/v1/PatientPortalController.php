<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Enums\PrescriptionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ConsultationResource;
use App\Http\Resources\PrescriptionResource;
use App\Models\Consultation;
use App\Models\Prescription;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientPortalController extends Controller
{
    use ApiResponseTrait;

    /**
     * Dashboard statistics and overview for the Patient Portal.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $patient = $request->user();

        $activePrescriptionsCount = Prescription::where('patient_id', $patient->id)
            ->whereIn('status', [
                PrescriptionStatus::PENDING_REVIEW,
                PrescriptionStatus::AWAITING_PATIENT_APPROVAL,
                PrescriptionStatus::APPROVED_FOR_PAYMENT,
                PrescriptionStatus::PAID_AND_PROCESSING,
            ])
            ->count();

        $awaitingApprovalCount = Prescription::where('patient_id', $patient->id)
            ->where('status', PrescriptionStatus::AWAITING_PATIENT_APPROVAL)
            ->count();

        $readyForPaymentCount = Prescription::where('patient_id', $patient->id)
            ->where('status', PrescriptionStatus::APPROVED_FOR_PAYMENT)
            ->count();

        $bookedConsultations = Consultation::where('patient_id', $patient->id)
            ->with(['slot.pharmacist', 'pharmacist'])
            ->latest()
            ->take(5)
            ->get();

        $recentPrescriptions = Prescription::where('patient_id', $patient->id)
            ->with(['items.drug', 'items.suggestedAlternativeDrug', 'pharmacist'])
            ->latest()
            ->take(5)
            ->get();

        return $this->successResponse([
            'panel' => 'patient',
            'summary' => [
                'active_prescriptions_count' => $activePrescriptionsCount,
                'awaiting_approval_count' => $awaitingApprovalCount,
                'ready_for_payment_count' => $readyForPaymentCount,
                'booked_consultations_count' => $bookedConsultations->count(),
            ],
            'recent_prescriptions' => PrescriptionResource::collection($recentPrescriptions),
            'upcoming_consultations' => ConsultationResource::collection($bookedConsultations),
        ], 'Patient portal dashboard overview retrieved.');
    }
}
