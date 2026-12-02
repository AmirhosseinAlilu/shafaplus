<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'role',
        'national_id',
        'phone_number',
        'medical_council_code',
        'medical_center_name',
        'insurance_type',
        'is_verified',
        'verified_at',
        'verified_by',
        'password',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'verified_at' => 'datetime',
            'is_verified' => 'boolean',
            'password' => 'hashed',
            'role' => UserRole::class,
        ];
    }

    public function isPatient(): bool
    {
        return $this->role === UserRole::PATIENT;
    }

    public function isPharmacist(): bool
    {
        return $this->role === UserRole::PHARMACIST;
    }

    public function isVerifiedPharmacist(): bool
    {
        return $this->role === UserRole::PHARMACIST && (bool) $this->is_verified;
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function getPanel(): string
    {
        return match ($this->role) {
            UserRole::PHARMACIST, UserRole::ADMIN => 'pharmacist',
            default => 'patient',
        };
    }

    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'patient_id');
    }

    public function reviewedPrescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'reviewed_by_pharmacist_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'user_id');
    }

    public function consultationSlots(): HasMany
    {
        return $this->hasMany(ConsultationSlot::class, 'pharmacist_id');
    }

    public function patientConsultations(): HasMany
    {
        return $this->hasMany(Consultation::class, 'patient_id');
    }

    public function pharmacistConsultations(): HasMany
    {
        return $this->hasMany(Consultation::class, 'pharmacist_id');
    }
}
