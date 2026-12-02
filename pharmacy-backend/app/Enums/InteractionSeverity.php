<?php

declare(strict_types=1);

namespace App\Enums;

enum InteractionSeverity: string
{
    case LOW = 'low';
    case MODERATE = 'moderate';
    case HIGH = 'high';

    public function label(): string
    {
        return match ($this) {
            self::LOW => 'Mild Interaction',
            self::MODERATE => 'Moderate Interaction — Caution Advised',
            self::HIGH => 'Severe / High-Risk Contraindication',
        };
    }
}
