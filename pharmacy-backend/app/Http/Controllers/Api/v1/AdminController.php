<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\BackupService;
use App\Services\SecurityLogger;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    use ApiResponseTrait;

    /**
     * List unverified pharmacist/doctor accounts awaiting verification.
     */
    public function pendingPharmacists(): JsonResponse
    {
        $pending = User::where('role', UserRole::PHARMACIST)
            ->where('is_verified', false)
            ->latest()
            ->get();

        return $this->successResponse(
            UserResource::collection($pending),
            'Pending pharmacist verification applications retrieved.'
        );
    }

    /**
     * Verify and activate a pharmacist/doctor account.
     */
    public function verifyPharmacist(User $pharmacist, Request $request): JsonResponse
    {
        if (! $pharmacist->isPharmacist()) {
            return $this->errorResponse('Target user does not hold a pharmacist role.', 422);
        }

        $pharmacist->forceFill([
            'is_verified' => true,
            'verified_at' => now(),
            'verified_by' => $request->user()->id,
        ])->save();

        SecurityLogger::event('admin.pharmacist_verified', 'notice', [
            'verified_user_id' => $pharmacist->id,
            'medical_council_code' => $pharmacist->medical_council_code,
        ], $request->user(), $request);

        return $this->successResponse(
            new UserResource($pharmacist->fresh()),
            'Pharmacist account verified and activated successfully.'
        );
    }

    /**
     * Reject or suspend a pharmacist account and revoke active tokens.
     */
    public function rejectPharmacist(User $pharmacist, Request $request): JsonResponse
    {
        if (! $pharmacist->isPharmacist()) {
            return $this->errorResponse('Target user does not hold a pharmacist role.', 422);
        }

        $pharmacist->forceFill([
            'is_verified' => false,
            'verified_at' => null,
            'verified_by' => $request->user()->id,
        ])->save();

        $pharmacist->tokens()->delete();

        SecurityLogger::event('admin.pharmacist_rejected', 'warning', [
            'rejected_user_id' => $pharmacist->id,
        ], $request->user(), $request);

        return $this->successResponse(
            new UserResource($pharmacist->fresh()),
            'Pharmacist account suspended and active access tokens revoked.'
        );
    }

    /**
     * List database backups.
     */
    public function listBackups(BackupService $backupService): JsonResponse
    {
        return $this->successResponse(
            $backupService->listBackups(),
            'Backup archives retrieved successfully.'
        );
    }

    /**
     * Trigger a new backup archive.
     */
    public function createBackup(BackupService $backupService, Request $request): JsonResponse
    {
        $result = $backupService->createBackup(14);

        SecurityLogger::event('admin.backup_triggered', 'info', [
            'filename' => $result['filename'],
        ], $request->user(), $request);

        return $this->successResponse(
            $result,
            'Compressed backup created with SHA-256 integrity manifest.',
            201
        );
    }
}
