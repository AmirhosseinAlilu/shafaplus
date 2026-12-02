<?php

declare(strict_types=1);

namespace App\Enums;

enum UserRole: string
{
    case PATIENT = 'patient';
    case PHARMACIST = 'pharmacist';
    case ADMIN = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::PATIENT => 'Patient',
            self::PHARMACIST => 'Clinical Pharmacist',
            self::ADMIN => 'Platform Administrator',
        };
    }
}
