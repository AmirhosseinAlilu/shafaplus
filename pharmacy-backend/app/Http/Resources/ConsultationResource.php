<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Consultation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Consultation
 */
class ConsultationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slot' => new ConsultationSlotResource($this->whenLoaded('slot')),
            'patient' => new UserResource($this->whenLoaded('patient')),
            'pharmacist' => new UserResource($this->whenLoaded('pharmacist')),
            'topic' => $this->topic,
            'notes' => $this->notes,
            'status' => $this->status,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
