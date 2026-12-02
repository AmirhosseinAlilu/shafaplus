<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Enums\ConsultationSlotStatus;
use App\Models\ConsultationSlot;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ConsultationSlot
 */
class ConsultationSlotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $statusEnum = ConsultationSlotStatus::tryFrom($this->effective_status);

        return [
            'id' => $this->id,
            'pharmacist_id' => $this->pharmacist_id,
            'pharmacist' => new UserResource($this->whenLoaded('pharmacist')),
            'start_time' => $this->start_time->toIso8601String(),
            'end_time' => $this->end_time->toIso8601String(),
            'formatted_time' => $this->start_time->format('H:i') . ' - ' . $this->end_time->format('H:i'),
            'formatted_date' => $this->start_time->format('Y-m-d'),
            'status' => $this->status->value,
            'effective_status' => $this->effective_status,
            'effective_status_label' => $statusEnum?->label() ?? 'Unknown',
            'is_available' => $this->isAvailable(),
            'locked_until' => $this->locked_until?->toIso8601String(),
        ];
    }
}
