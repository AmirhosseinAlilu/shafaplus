<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescription;

use App\Enums\InsuranceType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class StorePrescriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];
        if ($this->has('notes') && is_string($this->notes)) {
            $sanitized['notes'] = strip_tags(trim($this->notes));
        }

        if ($this->input('insurance_type') === 'self_pay') {
            $sanitized['insurance_type'] = InsuranceType::NONE->value;
        }

        if ($this->has('items') && is_array($this->items)) {
            $items = $this->items;
            foreach ($items as $index => $item) {
                if (isset($item['instructions']) && is_string($item['instructions'])) {
                    $items[$index]['instructions'] = strip_tags(trim($item['instructions']));
                }
            }
            $sanitized['items'] = $items;
        }

        if (! empty($sanitized)) {
            $this->merge($sanitized);
        }
    }

    public function rules(): array
    {
        return [
            'national_id' => ['required', 'string', 'min:6', 'max:20', 'regex:/^[A-Za-z0-9\-]{6,20}$/'],
            'insurance_type' => ['nullable', new Enum(InsuranceType::class)],
            'tracking_code' => ['nullable', 'string', 'max:50', 'unique:prescriptions,tracking_code'],
            'image_url' => ['nullable', 'url:http,https', 'max:500'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:25'],
            'items.*.drug_id' => ['required', 'integer', 'exists:drugs,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'items.*.instructions' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'national_id.required' => 'Patient Health ID / National ID is required.',
            'national_id.regex' => 'Health ID must be 6 to 20 alphanumeric characters.',
            'items.required' => 'At least one medication item is required.',
            'items.*.drug_id.exists' => 'Selected medication was not found in the pharmacy catalog.',
            'items.*.quantity.min' => 'Medication quantity must be at least 1.',
            'tracking_code.unique' => 'A prescription with this tracking code already exists.',
        ];
    }
}
