<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Prescription\CheckoutPrescriptionRequest;
use App\Http\Requests\Prescription\ResolveAlternativesRequest;
use App\Http\Requests\Prescription\StorePrescriptionRequest;
use App\Http\Requests\Prescription\UploadPrescriptionImageRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\PrescriptionResource;
use App\Models\Prescription;
use App\Services\PrescriptionService;
use App\Services\SecurityLogger;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PrescriptionController extends Controller
{
    use ApiResponseTrait;

    private const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

    public function __construct(
        private readonly PrescriptionService $prescriptionService
    ) {}

    /**
     * List patient prescriptions.
     */
    public function index(Request $request): JsonResponse
    {
        $prescriptions = $this->prescriptionService->getPatientPrescriptions($request->user());

        return $this->successResponse(
            PrescriptionResource::collection($prescriptions),
            'Patient prescriptions retrieved successfully.'
        );
    }

    /**
     * Submit a new prescription.
     */
    public function store(StorePrescriptionRequest $request): JsonResponse
    {
        $prescription = $this->prescriptionService->createPrescription(
            $request->user(),
            $request->validated()
        );

        return $this->successResponse(
            new PrescriptionResource($prescription),
            'Prescription submitted and queued for clinical pharmacist verification.',
            201
        );
    }

    /**
     * Securely upload prescription image or PDF file into private storage.
     */
    public function uploadImage(UploadPrescriptionImageRequest $request): JsonResponse
    {
        $user = $request->user();
        $file = $request->file('file');
        $detectedExt = strtolower((string) $file->extension());

        if (! in_array($detectedExt, self::ALLOWED_EXTENSIONS, true)) {
            SecurityLogger::event('upload.rejected_extension', 'warning', [
                'detected_ext' => $detectedExt,
            ], $user, $request);

            return $this->errorResponse('Uploaded file content does not match allowed image or PDF formats.', 422);
        }

        if ($detectedExt === 'pdf') {
            $handle = @fopen($file->getRealPath(), 'rb');
            $header = $handle ? fread($handle, 5) : '';
            if ($handle) {
                fclose($handle);
            }
            if ($header !== '%PDF-') {
                SecurityLogger::event('upload.rejected_fake_pdf', 'warning', [], $user, $request);

                return $this->errorResponse('Invalid PDF file structure.', 422);
            }
        } elseif (@getimagesize($file->getRealPath()) === false) {
            SecurityLogger::event('upload.rejected_fake_image', 'warning', [], $user, $request);

            return $this->errorResponse('Uploaded file is not a valid or intact image.', 422);
        }

        $normalizedExt = $detectedExt === 'jpeg' ? 'jpg' : $detectedExt;
        $safeName = Str::uuid()->toString() . '.' . $normalizedExt;
        $directory = "prescriptions/{$user->id}";
        $path = $file->storeAs($directory, $safeName, 'local');

        SecurityLogger::event('upload.success', 'info', [
            'path' => $path,
        ], $user, $request);

        return $this->successResponse([
            'path' => $path,
            'url' => route('prescriptions.files.show', [
                'ownerId' => $user->id,
                'filename' => $safeName,
            ]),
            'filename' => $safeName,
        ], 'Prescription scan encrypted-stored in private storage.', 201);
    }

    /**
     * Download/view a privately stored prescription file with strict owner/pharmacist authorization.
     */
    public function downloadFile(Request $request, int $ownerId, string $filename): StreamedResponse|JsonResponse
    {
        if (! preg_match('/^[0-9a-f\-]{36}\.(jpg|jpeg|png|webp|pdf)$/i', $filename)) {
            return $this->errorResponse('Requested filename format is invalid.', 404);
        }

        $user = $request->user();
        $isOwner = $user->id === $ownerId;
        $isAuthorizedClinician = $user->isVerifiedPharmacist() || $user->isAdmin();

        if (! $isOwner && ! $isAuthorizedClinician) {
            SecurityLogger::event('idor.file_forbidden', 'warning', [
                'target_owner_id' => $ownerId,
                'filename' => $filename,
            ], $user, $request);

            return $this->errorResponse('Forbidden: You are not authorized to access this prescription file.', 403);
        }

        $path = "prescriptions/{$ownerId}/{$filename}";

        if (! Storage::disk('local')->exists($path)) {
            return $this->errorResponse('Requested file was not found.', 404);
        }

        return Storage::disk('local')->response($path, $filename, [
            'Content-Disposition' => 'inline; filename="' . $filename . '"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store, max-age=0',
        ]);
    }

    /**
     * Show prescription details.
     */
    public function show(Prescription $prescription, Request $request): JsonResponse
    {
        $user = $request->user();

        if ($prescription->patient_id !== $user->id && ! $user->isVerifiedPharmacist() && ! $user->isAdmin()) {
            SecurityLogger::event('idor.prescription_forbidden', 'warning', [
                'prescription_id' => $prescription->id,
                'owner_id' => $prescription->patient_id,
            ], $user, $request);

            return $this->errorResponse('Forbidden: You do not have permission to view this prescription.', 403);
        }

        $prescription->load(['items.drug', 'items.suggestedAlternativeDrug', 'pharmacist', 'patient']);

        return $this->successResponse(
            new PrescriptionResource($prescription),
            'Prescription details retrieved successfully.'
        );
    }

    /**
     * Patient approves/rejects suggested alternatives.
     */
    public function resolveAlternatives(ResolveAlternativesRequest $request, Prescription $prescription): JsonResponse
    {
        $updatedPrescription = $this->prescriptionService->resolveAlternatives(
            $prescription,
            $request->user(),
            $request->validated('decisions')
        );

        return $this->successResponse(
            new PrescriptionResource($updatedPrescription),
            'Patient substitution consent recorded. Prescription is now unlocked for payment.'
        );
    }

    /**
     * Checkout and pay prescription with atomic inventory deduction.
     */
    public function checkout(CheckoutPrescriptionRequest $request, Prescription $prescription): JsonResponse
    {
        $order = $this->prescriptionService->checkout(
            $prescription,
            $request->user(),
            $request->validated('shipping_address')
        );

        return $this->successResponse(
            new OrderResource($order),
            'Prescription paid atomically, vault inventory deducted, and order queued for dispatch.'
        );
    }
}
