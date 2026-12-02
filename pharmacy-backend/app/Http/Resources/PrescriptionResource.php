<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Prescription;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Prescription
 */
class PrescriptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tracking_code' => $this->tracking_code,
            'national_id' => $this->national_id,
            'insurance_type' => $this->insurance_type->value,
            'insurance_type_label' => $this->insurance_type->label(),
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'image_url' => $this->image_url,
            'notes' => $this->notes,
            'patient' => new UserResource($this->whenLoaded('patient')),
            'pharmacist' => new UserResource($this->whenLoaded('pharmacist')),
            'reviewed_at' => $this->reviewed_at?->toIso8601String(),
            'items' => PrescriptionItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
