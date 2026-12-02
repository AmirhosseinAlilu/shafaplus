<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Drug;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Drug
 */
class DrugResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name_en,
            'name_fa' => $this->name_fa,
            'name_en' => $this->name_en,
            'generic_name' => $this->generic_name,
            'category' => $this->category,
            'description' => $this->description_fa,
            'price' => $this->price,
            'price_formatted' => '$' . number_format($this->price / 100, 2),
            'stock' => $this->stock,
            'in_stock' => $this->stock > 0,
            'is_otc' => $this->is_otc,
            'dosage_form' => $this->dosage_form,
            'image_url' => $this->image_url,
        ];
    }
}
