<?php

declare(strict_types=1);

namespace App\Enums;

enum InsuranceType: string
{
    case PPO = 'ppo';
    case MEDICARE = 'medicare';
    case AETNA = 'aetna';
    case NONE = 'none';

    public function label(): string
    {
        return match ($this) {
            self::PPO => 'BlueCross BlueShield PPO',
            self::MEDICARE => 'Medicare Advantage Part D',
            self::AETNA => 'Aetna Premier Health',
            self::NONE => 'Self-Pay (Uninsured)',
        };
    }
}
