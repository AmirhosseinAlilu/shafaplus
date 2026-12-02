<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\InteractionSeverity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DrugInteraction extends Model
{
    use HasFactory;

    protected $fillable = [
        'drug_id',
        'interacts_with_drug_id',
        'severity',
        'warning_message_fa',
    ];

    protected function casts(): array
    {
        return [
            'severity' => InteractionSeverity::class,
        ];
    }

    public function drug(): BelongsTo
    {
        return $this->belongsTo(Drug::class, 'drug_id');
    }

    public function interactsWithDrug(): BelongsTo
    {
        return $this->belongsTo(Drug::class, 'interacts_with_drug_id');
    }
}
