<?php

declare(strict_types=1);

namespace App\Http\Requests\Prescription;

use Illuminate\Foundation\Http\FormRequest;

class UploadPrescriptionImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => [
                'required',
                'file',
                'mimes:jpeg,jpg,png,webp,pdf',
                'mimetypes:image/jpeg,image/png,image/webp,application/pdf',
                'max:5120', // Max 5MB
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'A prescription image or PDF file is required.',
            'file.file' => 'Uploaded input must be a valid file.',
            'file.mimes' => 'Only JPEG, JPG, PNG, WEBP, and PDF files are permitted.',
            'file.max' => 'Maximum allowed prescription file size is 5MB.',
        ];
    }
}
