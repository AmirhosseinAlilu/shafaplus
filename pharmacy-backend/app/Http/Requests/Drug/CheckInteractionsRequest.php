<?php

declare(strict_types=1);

namespace App\Http\Requests\Drug;

use Illuminate\Foundation\Http\FormRequest;

class CheckInteractionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'drug_ids' => ['required', 'array', 'min:2', 'max:25'],
            'drug_ids.*' => ['required', 'integer', 'exists:drugs,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'drug_ids.required' => 'A list of drug IDs is required to check interactions.',
            'drug_ids.min' => 'At least 2 medications are required to check pairwise interactions.',
            'drug_ids.*.exists' => 'One or more specified drug IDs do not exist in our catalog.',
        ];
    }
}
