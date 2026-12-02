<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Order
 */
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'total_amount' => $this->total_amount,
            'total_amount_formatted' => '$' . number_format($this->total_amount / 100, 2),
            'status' => $this->status->value,
            'status_label' => $this->status->label(),
            'shipping_address' => $this->shipping_address,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'prescription' => new PrescriptionResource($this->whenLoaded('prescription')),
            'transactions' => $this->whenLoaded('transactions'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
