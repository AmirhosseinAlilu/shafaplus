<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\InsuranceType;
use App\Enums\PrescriptionStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Prescription extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'national_id',
        'insurance_type',
        'tracking_code',
        'status',
        'image_url',
        'notes',
        'reviewed_by_pharmacist_id',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => PrescriptionStatus::class,
            'insurance_type' => InsuranceType::class,
            'reviewed_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    public function pharmacist(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_pharmacist_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PrescriptionItem::class, 'prescription_id');
    }

    public function order(): HasOne
    {
        return $this->hasOne(Order::class, 'prescription_id');
    }

    public function isPendingReview(): bool
    {
        return $this->status === PrescriptionStatus::PENDING_REVIEW;
    }

    public function isAwaitingPatientApproval(): bool
    {
        return $this->status === PrescriptionStatus::AWAITING_PATIENT_APPROVAL;
    }

    public function isApprovedForPayment(): bool
    {
        return $this->status === PrescriptionStatus::APPROVED_FOR_PAYMENT;
    }

    public function isPaidAndProcessing(): bool
    {
        return $this->status === PrescriptionStatus::PAID_AND_PROCESSING;
    }
}
