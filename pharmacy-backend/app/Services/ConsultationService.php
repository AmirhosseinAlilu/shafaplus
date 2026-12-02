<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\ConsultationSlotStatus;
use App\Exceptions\BusinessLogicException;
use App\Models\Consultation;
use App\Models\ConsultationSlot;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class ConsultationService
{
    /**
     * Get slots with computed dynamic effective status.
     */
    public function getSlots(?int $pharmacistId = null, ?string $date = null): Collection
    {
        $query = ConsultationSlot::with(['pharmacist', 'lockedByUser'])
            ->orderBy('start_time', 'asc');

        if ($pharmacistId) {
            $query->where('pharmacist_id', $pharmacistId);
        }

        if ($date) {
            $query->whereDate('start_time', $date);
        }

        return $query->get();
    }

    /**
     * Pessimistic hold on a consultation slot for 5 minutes.
     * Prevents race conditions and double bookings.
     */
    public function holdSlot(int $slotId, User $user): ConsultationSlot
    {
        return DB::transaction(function () use ($slotId, $user) {
            /** @var ConsultationSlot|null $slot */
            $slot = ConsultationSlot::where('id', $slotId)
                ->lockForUpdate()
                ->first();

            if (! $slot) {
                throw new BusinessLogicException('Requested consultation slot was not found.', 404);
            }

            if ($slot->status === ConsultationSlotStatus::BOOKED) {
                throw new BusinessLogicException(
                    'Conflict: This slot has already been permanently booked by another patient.',
                    409
                );
            }

            if ($slot->status === ConsultationSlotStatus::LOCKED) {
                $hasActiveLock = $slot->locked_until && $slot->locked_until->isFuture();
                $isAnotherUser = $slot->locked_by_user_id !== $user->id;

                if ($hasActiveLock && $isAnotherUser) {
                    $minutesRemaining = now()->diffInMinutes($slot->locked_until, false);
                    $remainingNotice = $minutesRemaining > 0 ? "in approx. {$minutesRemaining} minute(s)" : 'shortly';

                    throw new BusinessLogicException(
                        "Conflict: This slot is currently held under a 5-minute pessimistic lock by another user. Please pick another slot or retry {$remainingNotice}.",
                        409
                    );
                }
            }

            $slot->status = ConsultationSlotStatus::LOCKED;
            $slot->locked_by_user_id = $user->id;
            $slot->locked_until = now()->addMinutes(5);
            $slot->save();

            return $slot->fresh(['pharmacist', 'lockedByUser']);
        });
    }

    /**
     * Finalize and confirm booking within the 5-minute hold window.
     */
    public function confirmBooking(
        int $slotId,
        User $user,
        ?string $topic = null,
        ?string $notes = null
    ): Consultation {
        return DB::transaction(function () use ($slotId, $user, $topic, $notes) {
            /** @var ConsultationSlot|null $slot */
            $slot = ConsultationSlot::where('id', $slotId)
                ->lockForUpdate()
                ->first();

            if (! $slot) {
                throw new BusinessLogicException('Requested consultation slot was not found.', 404);
            }

            if ($slot->status === ConsultationSlotStatus::BOOKED) {
                throw new BusinessLogicException('This slot is already confirmed and booked.', 409);
            }

            if ($slot->locked_by_user_id !== $user->id) {
                throw new BusinessLogicException(
                    'You do not hold an active lock on this consultation slot.',
                    422
                );
            }

            if ($slot->locked_until && $slot->locked_until->isPast()) {
                throw new BusinessLogicException(
                    'Your 5-minute reservation lock has expired. Please re-select the slot.',
                    422
                );
            }

            $slot->status = ConsultationSlotStatus::BOOKED;
            $slot->locked_until = null;
            $slot->save();

            $consultation = Consultation::create([
                'consultation_slot_id' => $slot->id,
                'patient_id' => $user->id,
                'pharmacist_id' => $slot->pharmacist_id,
                'topic' => $topic ?? 'Clinical Pharmacy Telehealth Consultation',
                'notes' => $notes,
                'status' => 'scheduled',
            ]);

            return $consultation->load(['slot.pharmacist', 'patient']);
        });
    }

    /**
     * Get user's booked consultations.
     */
    public function getUserConsultations(User $user): Collection
    {
        $column = $user->isPharmacist() ? 'pharmacist_id' : 'patient_id';

        return Consultation::where($column, $user->id)
            ->with(['slot.pharmacist', 'patient'])
            ->latest()
            ->get();
    }
}
