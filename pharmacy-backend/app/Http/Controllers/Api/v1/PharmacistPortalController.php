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
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PharmacistPortalController extends Controller
{
    use ApiResponseTrait;

    /**
     * Dashboard overview and clinical statistics for Pharmacist/Doctor Portal.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $pharmacist = $request->user();

        $pendingReviewCount = Prescription::where('status', PrescriptionStatus::PENDING_REVIEW)->count();

        $reviewedByMeTodayCount = Prescription::where('reviewed_by_pharmacist_id', $pharmacist->id)
            ->whereDate('reviewed_at', Carbon::today())
            ->count();

        $todayConsultations = Consultation::where('pharmacist_id', $pharmacist->id)
            ->whereHas('slot', function ($q) {
                $q->whereDate('start_time', Carbon::today());
            })
            ->with(['slot', 'patient'])
            ->get();

        $queue = Prescription::where('status', PrescriptionStatus::PENDING_REVIEW)
            ->with(['patient', 'items.drug'])
            ->oldest()
            ->take(5)
            ->get();

        return $this->successResponse([
            'panel' => 'pharmacist',
            'summary' => [
                'pending_review_count' => $pendingReviewCount,
                'reviewed_today_count' => $reviewedByMeTodayCount,
                'today_consultations_count' => $todayConsultations->count(),
            ],
            'pending_queue' => PrescriptionResource::collection($queue),
            'today_consultations' => ConsultationResource::collection($todayConsultations),
        ], 'Clinical pharmacist dashboard overview retrieved.');
    }
}
