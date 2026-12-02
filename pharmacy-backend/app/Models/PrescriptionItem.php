<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PrescriptionItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'prescription_id',
        'drug_id',
        'quantity',
        'instructions',
        'is_available',
        'suggested_alternative_drug_id',
        'pharmacist_note',
        'patient_accepted_alternative',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'is_available' => 'boolean',
            'patient_accepted_alternative' => 'boolean',
        ];
    }

    public function prescription(): BelongsTo
    {
        return $this->belongsTo(Prescription::class, 'prescription_id');
    }

    public function drug(): BelongsTo
    {
        return $this->belongsTo(Drug::class, 'drug_id');
    }

    public function suggestedAlternativeDrug(): BelongsTo
    {
        return $this->belongsTo(Drug::class, 'suggested_alternative_drug_id');
    }

    /**
     * Get the active drug for checkout:
     * If out of stock and patient approved alternative, returns the suggested alternative drug.
     * Otherwise, returns the original drug.
     */
    public function getEffectiveDrug(): Drug
    {
        if ($this->is_available === false && $this->patient_accepted_alternative === true && $this->suggestedAlternativeDrug) {
            return $this->suggestedAlternativeDrug;
        }

        return $this->drug;
    }
}
