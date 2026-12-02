<?php

declare(strict_types=1);

namespace App\Enums;

enum ConsultationSlotStatus: string
{
    case AVAILABLE = 'available';
    case LOCKED = 'locked';
    case BOOKED = 'booked';

    public function label(): string
    {
        return match ($this) {
            self::AVAILABLE => 'Available for Booking',
            self::LOCKED => 'Temporarily Held (5-Minute Lock)',
            self::BOOKED => 'Confirmed & Booked',
        };
    }
}
