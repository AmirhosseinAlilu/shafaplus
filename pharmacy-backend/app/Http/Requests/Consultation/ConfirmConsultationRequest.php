<?php

declare(strict_types=1);

namespace App\Http\Requests\Consultation;

use Illuminate\Foundation\Http\FormRequest;

class ConfirmConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $sanitized = [];
        if ($this->has('topic') && is_string($this->topic)) {
            $sanitized['topic'] = strip_tags(trim($this->topic));
        }
        if ($this->has('notes') && is_string($this->notes)) {
            $sanitized['notes'] = strip_tags(trim($this->notes));
        }
        if (! empty($sanitized)) {
            $this->merge($sanitized);
        }
    }

    public function rules(): array
    {
        return [
            'topic' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'topic.max' => 'Consultation topic cannot exceed 255 characters.',
            'notes.max' => 'Consultation notes cannot exceed 1000 characters.',
        ];
    }
}
