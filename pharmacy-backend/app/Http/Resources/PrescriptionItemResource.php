<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\PrescriptionItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PrescriptionItem
 */
class PrescriptionItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'drug_id' => $this->drug_id,
            'drug' => new DrugResource($this->whenLoaded('drug')),
            'quantity' => $this->quantity,
            'instructions' => $this->instructions,
            'is_available' => $this->is_available,
            'suggested_alternative_drug_id' => $this->suggested_alternative_drug_id,
            'suggested_alternative_drug' => new DrugResource($this->whenLoaded('suggestedAlternativeDrug')),
            'pharmacist_note' => $this->pharmacist_note,
            'patient_accepted_alternative' => $this->patient_accepted_alternative,
        ];
    }
}
