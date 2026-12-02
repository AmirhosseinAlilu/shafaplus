<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role->value,
            'role_label' => $this->role->label(),
            'panel' => $this->getPanel(),
            'national_id' => $this->national_id,
            'phone_number' => $this->phone_number,
            'medical_council_code' => $this->medical_council_code,
            'medical_center_name' => $this->medical_center_name,
            'insurance_type' => $this->insurance_type,
            'is_verified' => (bool) ($this->is_verified ?? true),
            'verified_at' => $this->verified_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
