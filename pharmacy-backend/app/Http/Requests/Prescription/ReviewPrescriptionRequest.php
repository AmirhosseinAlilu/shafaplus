<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescription;

use Illuminate\Foundation\Http\FormRequest;

class ReviewPrescriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('items') && is_array($this->items)) {
            $items = $this->items;
            foreach ($items as $index => $item) {
                if (isset($item['pharmacist_note']) && is_string($item['pharmacist_note'])) {
                    $items[$index]['pharmacist_note'] = strip_tags(trim($item['pharmacist_note']));
                }
            }
            $this->merge(['items' => $items]);
        }
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1', 'max:25'],
            'items.*.prescription_item_id' => ['required', 'integer', 'exists:prescription_items,id'],
            'items.*.is_available' => ['required', 'boolean'],
            'items.*.suggested_alternative_drug_id' => [
                'nullable',
                'required_if:items.*.is_available,false',
                'integer',
                'exists:drugs,id',
            ],
            'items.*.pharmacist_note' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Review decisions for prescription items are required.',
            'items.*.prescription_item_id.required' => 'Prescription item ID is required.',
            'items.*.is_available.required' => 'Item stock availability flag is required.',
            'items.*.suggested_alternative_drug_id.required_if' => 'An alternative drug ID is required when marking an item out of stock.',
            'items.*.suggested_alternative_drug_id.exists' => 'Selected alternative medication does not exist in the catalog.',
        ];
    }
}
