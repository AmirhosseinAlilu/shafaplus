<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescription;

use Illuminate\Foundation\Http\FormRequest;

class ResolveAlternativesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'decisions' => ['required', 'array', 'min:1'],
            'decisions.*.prescription_item_id' => ['required', 'integer', 'exists:prescription_items,id'],
            'decisions.*.accepted' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'decisions.required' => 'Patient decisions for suggested substitutions are required.',
            'decisions.*.prescription_item_id.required' => 'Prescription item ID is required.',
            'decisions.*.accepted.required' => 'Consent decision (true/false) is required.',
        ];
    }
}
