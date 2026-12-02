<?php

declare(strict_types=1);

namespace App\Enums;

enum OrderStatus: string
{
    case PENDING = 'pending';
    case PAID = 'paid';
    case PROCESSING = 'processing';
    case DELIVERED = 'delivered';
    case CANCELLED = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::PENDING => 'Pending Payment',
            self::PAID => 'Payment Confirmed',
            self::PROCESSING => 'Dispensing & Cold-Chain Packing',
            self::DELIVERED => 'Delivered to Patient',
            self::CANCELLED => 'Cancelled',
        };
    }
}
