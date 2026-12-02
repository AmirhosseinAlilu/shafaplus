<?php

declare(strict_types=1);

namespace App\Http\Requests\Auth;

use App\Enums\InsuranceType;
use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];
        if ($this->has('name') && is_string($this->name)) {
            $sanitized['name'] = strip_tags(trim($this->name));
        }
        if ($this->has('email') && is_string($this->email)) {
            $sanitized['email'] = strtolower(trim($this->email));
        }
        if ($this->has('medical_council_code') && is_string($this->medical_council_code)) {
            $sanitized['medical_council_code'] = strip_tags(trim($this->medical_council_code));
        }
        if ($this->has('medical_center_name') && is_string($this->medical_center_name)) {
            $sanitized['medical_center_name'] = strip_tags(trim($this->medical_center_name));
        }
        if ($this->input('insurance_type') === 'self_pay') {
            $sanitized['insurance_type'] = InsuranceType::NONE->value;
        }

        if (! empty($sanitized)) {
            $this->merge($sanitized);
        }
    }

    public function rules(): array
    {
        $isDoctor = $this->input('role') === UserRole::PHARMACIST->value;

        return [
            'name' => ['required', 'string', 'min:3', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', 'string', Rule::in([UserRole::PATIENT->value, UserRole::PHARMACIST->value])],
            'password' => ['required', 'string', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            'national_id' => ['required', 'string', 'min:6', 'max:20', 'regex:/^[A-Za-z0-9\-]{6,20}$/', 'unique:users,national_id'],
            'phone_number' => ['required', 'string', 'min:7', 'max:20', 'regex:/^\+?[0-9\-\(\)\s]{7,20}$/'],
            'medical_council_code' => [
                $isDoctor ? 'required' : 'nullable',
                'string',
                'max:50',
            ],
            'medical_center_name' => ['nullable', 'string', 'max:255'],
            'insurance_type' => ['nullable', new Enum(InsuranceType::class)],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Full name is required.',
            'name.min' => 'Full name must be at least 3 characters.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please provide a valid email address.',
            'email.unique' => 'This email address is already registered.',
            'role.required' => 'Account role (patient or pharmacist) is required.',
            'role.in' => 'Selected role is invalid.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 8 characters.',
            'password.confirmed' => 'Password confirmation does not match.',
            'national_id.required' => 'Patient Health ID / National ID is required.',
            'national_id.regex' => 'Health ID must be 6 to 20 alphanumeric characters.',
            'national_id.unique' => 'This Health ID is already registered.',
            'phone_number.required' => 'Phone number is required.',
            'phone_number.regex' => 'Invalid phone number format (e.g., +14155550192).',
            'medical_council_code.required' => 'Pharmacy License / NPI number is required for clinical practitioner registration.',
        ];
    }
}
