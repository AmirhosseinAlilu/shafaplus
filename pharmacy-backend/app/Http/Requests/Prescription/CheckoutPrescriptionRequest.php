<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescription;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutPrescriptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('shipping_address') && is_string($this->shipping_address)) {
            $this->merge([
                'shipping_address' => strip_tags(trim($this->shipping_address)),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'shipping_address' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'shipping_address.max' => 'Shipping address cannot exceed 500 characters.',
        ];
    }
}
