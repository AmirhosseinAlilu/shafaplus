<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ConsultationSlotStatus;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ConsultationSlot extends Model
{
    use HasFactory;

    protected $fillable = [
        'pharmacist_id',
        'start_time',
        'end_time',
        'status',
        'locked_by_user_id',
        'locked_until',
    ];

    protected $appends = [
        'effective_status',
    ];

    protected function casts(): array
    {
        return [
            'status' => ConsultationSlotStatus::class,
            'start_time' => 'datetime',
            'end_time' => 'datetime',
            'locked_until' => 'datetime',
        ];
    }

    public function pharmacist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pharmacist_id');
    }

    public function lockedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'locked_by_user_id');
    }

    public function consultation(): HasOne
    {
        return $this->hasOne(Consultation::class, 'consultation_slot_id');
    }

    /**
     * Determine if this slot is freely available or its lock has expired.
     */
    public function isAvailable(): bool
    {
        if ($this->status === ConsultationSlotStatus::BOOKED) {
            return false;
        }

        if ($this->status === ConsultationSlotStatus::LOCKED) {
            return $this->locked_until === null || $this->locked_until->isPast();
        }

        return $this->status === ConsultationSlotStatus::AVAILABLE;
    }

    /**
     * Compute effective status dynamically respecting expired locks.
     */
    public function getEffectiveStatusAttribute(): string
    {
        if ($this->status === ConsultationSlotStatus::BOOKED) {
            return ConsultationSlotStatus::BOOKED->value;
        }

        if ($this->status === ConsultationSlotStatus::LOCKED) {
            if ($this->locked_until && $this->locked_until->isFuture()) {
                return ConsultationSlotStatus::LOCKED->value;
            }
            return ConsultationSlotStatus::AVAILABLE->value;
        }

        return ConsultationSlotStatus::AVAILABLE->value;
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->where('status', ConsultationSlotStatus::AVAILABLE)
              ->orWhere(function (Builder $sub) {
                  $sub->where('status', ConsultationSlotStatus::LOCKED)
                      ->where('locked_until', '<', Carbon::now());
              });
        });
    }
}
