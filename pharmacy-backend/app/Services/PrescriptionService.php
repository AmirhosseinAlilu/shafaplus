<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\InsuranceType;
use App\Enums\OrderStatus;
use App\Enums\PrescriptionStatus;
use App\Exceptions\BusinessLogicException;
use App\Jobs\SendPrescriptionStatusNotificationJob;
use App\Models\Drug;
use App\Models\Order;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PrescriptionService
{
    /**
     * Submit a new prescription by patient.
     */
    public function createPrescription(User $patient, array $data): Prescription
    {
        return DB::transaction(function () use ($patient, $data) {
            $trackingCode = $data['tracking_code'] ?? 'RX-' . strtoupper(Str::random(8));

            $insurance = isset($data['insurance_type'])
                ? InsuranceType::tryFrom($data['insurance_type']) ?? InsuranceType::NONE
                : InsuranceType::NONE;

            $prescription = Prescription::create([
                'patient_id' => $patient->id,
                'national_id' => $data['national_id'] ?? $patient->national_id ?? '0012345678',
                'insurance_type' => $insurance,
                'tracking_code' => $trackingCode,
                'status' => PrescriptionStatus::PENDING_REVIEW,
                'image_url' => $data['image_url'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            if (! empty($data['items']) && is_array($data['items'])) {
                foreach ($data['items'] as $itemData) {
                    PrescriptionItem::create([
                        'prescription_id' => $prescription->id,
                        'drug_id' => $itemData['drug_id'],
                        'quantity' => $itemData['quantity'] ?? 1,
                        'instructions' => $itemData['instructions'] ?? null,
                    ]);
                }
            }

            return $prescription->load('items.drug');
        });
    }

    /**
     * Pharmacist reviews prescription items and suggests alternatives if out of stock.
     */
    public function reviewPrescription(Prescription $prescription, User $pharmacist, array $itemsReview): Prescription
    {
        return DB::transaction(function () use ($prescription, $pharmacist, $itemsReview) {
            $hasAlternativeNeedingApproval = false;

            foreach ($itemsReview as $review) {
                /** @var PrescriptionItem|null $item */
                $item = $prescription->items()->find($review['prescription_item_id'] ?? $review['id']);

                if (! $item) {
                    continue;
                }

                $isAvailable = (bool) $review['is_available'];
                $item->is_available = $isAvailable;

                if (! $isAvailable) {
                    $item->suggested_alternative_drug_id = $review['suggested_alternative_drug_id'] ?? null;
                    $item->pharmacist_note = $review['pharmacist_note'] ?? 'Prescribed brand is out of stock; an FDA AB-rated bioequivalent alternative has been recommended.';
                    $item->patient_accepted_alternative = null;

                    if ($item->suggested_alternative_drug_id) {
                        $hasAlternativeNeedingApproval = true;
                    }
                } else {
                    $item->suggested_alternative_drug_id = null;
                    $item->pharmacist_note = $review['pharmacist_note'] ?? 'Medication verified in stock.';
                    $item->patient_accepted_alternative = null;
                }

                $item->save();
            }

            // Determine status based on pharmacist alternatives
            $newStatus = $hasAlternativeNeedingApproval
                ? PrescriptionStatus::AWAITING_PATIENT_APPROVAL
                : PrescriptionStatus::APPROVED_FOR_PAYMENT;

            $prescription->status = $newStatus;
            $prescription->reviewed_by_pharmacist_id = $pharmacist->id;
            $prescription->reviewed_at = now();
            $prescription->save();

            // Dispatch notification job
            $message = $hasAlternativeNeedingApproval
                ? 'Your prescription was reviewed by our pharmacist and requires your consent for a suggested therapeutic substitution.'
                : 'Your prescription has been verified by our pharmacist and is ready for checkout.';

            SendPrescriptionStatusNotificationJob::dispatch($prescription, $message);

            return $prescription->fresh(['items.drug', 'items.suggestedAlternativeDrug', 'pharmacist']);
        });
    }

    /**
     * Patient approves or rejects suggested alternatives.
     */
    public function resolveAlternatives(Prescription $prescription, User $patient, array $decisions): Prescription
    {
        if ($prescription->patient_id !== $patient->id && ! $patient->isAdmin()) {
            SecurityLogger::event('idor.resolve_alternatives_forbidden', 'warning', [
                'prescription_id' => $prescription->id,
                'owner_id' => $prescription->patient_id,
            ], $patient);

            throw new BusinessLogicException('Forbidden: You are not authorized to modify this prescription.', 403);
        }

        if ($prescription->status !== PrescriptionStatus::AWAITING_PATIENT_APPROVAL) {
            throw new BusinessLogicException(
                "This prescription is not awaiting substitution consent. Current status: {$prescription->status->label()}",
                422
            );
        }

        return DB::transaction(function () use ($prescription, $decisions) {
            foreach ($decisions as $decision) {
                /** @var PrescriptionItem|null $item */
                $item = $prescription->items()->find($decision['prescription_item_id'] ?? $decision['id']);

                if ($item) {
                    $item->patient_accepted_alternative = (bool) $decision['accepted'];
                    $item->save();
                }
            }

            $prescription->status = PrescriptionStatus::APPROVED_FOR_PAYMENT;
            $prescription->save();

            SendPrescriptionStatusNotificationJob::dispatch(
                $prescription,
                'Substitution preferences recorded. Your prescription is now unlocked for checkout.'
            );

            return $prescription->fresh(['items.drug', 'items.suggestedAlternativeDrug']);
        });
    }

    /**
     * Atomically checkout the prescription, deduct inventory, and create order/transaction.
     */
    public function checkout(Prescription $prescription, User $patient, ?string $shippingAddress = null): Order
    {
        if ($prescription->patient_id !== $patient->id && ! $patient->isAdmin()) {
            SecurityLogger::event('idor.checkout_forbidden', 'warning', [
                'prescription_id' => $prescription->id,
                'owner_id' => $prescription->patient_id,
            ], $patient);

            throw new BusinessLogicException('Forbidden: You may only checkout your own prescriptions.', 403);
        }

        // CRUCIAL BUSINESS RULE: Reject payment if status is not approved_for_payment
        if ($prescription->status !== PrescriptionStatus::APPROVED_FOR_PAYMENT) {
            throw new BusinessLogicException(
                "Checkout denied: prescription must be in 'Approved for Payment' state first. Current status: {$prescription->status->label()}",
                422
            );
        }

        return DB::transaction(function () use ($prescription, $patient, $shippingAddress) {
            /** @var Prescription $lockedPrescription */
            $lockedPrescription = Prescription::where('id', $prescription->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPrescription->status !== PrescriptionStatus::APPROVED_FOR_PAYMENT) {
                throw new BusinessLogicException(
                    "Prescription state changed concurrently and cannot be checked out. Status: {$lockedPrescription->status->label()}",
                    422
                );
            }

            $totalAmount = 0;
            $items = $lockedPrescription->items()->with(['drug', 'suggestedAlternativeDrug'])->get();

            if ($items->isEmpty()) {
                throw new BusinessLogicException('Cannot checkout a prescription with zero line items.', 422);
            }

            foreach ($items as $item) {
                // If the item was unavailable and the patient rejected the alternative, skip it from checkout
                if ($item->is_available === false && $item->patient_accepted_alternative === false) {
                    continue;
                }

                $targetDrug = $item->getEffectiveDrug();

                /** @var Drug $lockedDrug */
                $lockedDrug = Drug::where('id', $targetDrug->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedDrug->stock < $item->quantity) {
                    throw new BusinessLogicException(
                        "Insufficient inventory for '{$lockedDrug->name_en}' (available stock: {$lockedDrug->stock} units).",
                        422
                    );
                }

                // Atomic stock deduction
                $lockedDrug->decrement('stock', $item->quantity);

                $totalAmount += ($lockedDrug->price * $item->quantity);
            }

            // Create Order
            $order = Order::create([
                'order_number' => 'ORD-' . date('Ymd') . '-' . strtoupper(Str::random(6)),
                'user_id' => $patient->id,
                'prescription_id' => $lockedPrescription->id,
                'total_amount' => $totalAmount,
                'status' => OrderStatus::PAID,
                'shipping_address' => $shippingAddress ?? '742 Market Street, Suite 400, San Francisco, CA 94102',
                'paid_at' => now(),
            ]);

            // Create Transaction record (Simulated sandbox payment gateway)
            Transaction::create([
                'order_id' => $order->id,
                'user_id' => $patient->id,
                'amount' => $totalAmount,
                'gateway' => 'Stripe Health Sandbox Gateway',
                'tracking_code' => 'TRX-' . strtoupper(Str::random(10)),
                'status' => 'success',
                'card_pan' => '4242-42**-****-4242',
            ]);

            // Transition prescription status
            $lockedPrescription->status = PrescriptionStatus::PAID_AND_PROCESSING;
            $lockedPrescription->save();

            SecurityLogger::event('order.checkout_completed', 'info', [
                'prescription_id' => $lockedPrescription->id,
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'total_amount' => $totalAmount,
            ], $patient);

            SendPrescriptionStatusNotificationJob::dispatch(
                $lockedPrescription,
                'Checkout succeeded for $' . number_format($totalAmount / 100, 2) . '. Order queued for cold-chain fulfillment.'
            );

            return $order->load(['transactions', 'prescription.items.drug']);
        });
    }

    /**
     * Get patient prescriptions list.
     */
    public function getPatientPrescriptions(User $user): Collection
    {
        return Prescription::where('patient_id', $user->id)
            ->with(['items.drug', 'items.suggestedAlternativeDrug', 'pharmacist'])
            ->latest()
            ->get();
    }

    /**
     * Get all prescriptions for pharmacist review.
     */
    public function getPharmacistQueue(): Collection
    {
        return Prescription::with(['patient', 'items.drug', 'items.suggestedAlternativeDrug'])
            ->latest()
            ->get();
    }
}
