<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Drug extends Model
{
    use HasFactory;

    protected $fillable = [
        'name_fa',
        'name_en',
        'generic_name',
        'category',
        'description_fa',
        'price',
        'stock',
        'is_otc',
        'dosage_form',
        'image_url',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'stock' => 'integer',
            'is_otc' => 'boolean',
        ];
    }

    public function interactions(): HasMany
    {
        return $this->hasMany(DrugInteraction::class, 'drug_id');
    }

    public function reverseInteractions(): HasMany
    {
        return $this->hasMany(DrugInteraction::class, 'interacts_with_drug_id');
    }

    public function prescriptionItems(): HasMany
    {
        return $this->hasMany(PrescriptionItem::class, 'drug_id');
    }

    public function scopeOtc(Builder $query): Builder
    {
        return $query->where('is_otc', true);
    }

    public function scopeInStock(Builder $query): Builder
    {
        return $query->where('stock', '>', 0);
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (blank($term)) {
            return $query;
        }

        // Sanitize and escape special LIKE characters to prevent wildcard injection and query amplification
        $trimmed = mb_substr(trim($term), 0, 100);
        $escaped = addcslashes($trimmed, '%_\\');

        return $query->where(function (Builder $q) use ($escaped) {
            $q->where('name_fa', 'like', "%{$escaped}%")
                ->orWhere('name_en', 'like', "%{$escaped}%")
                ->orWhere('generic_name', 'like', "%{$escaped}%")
                ->orWhere('category', 'like', "%{$escaped}%");
        });
    }
}
