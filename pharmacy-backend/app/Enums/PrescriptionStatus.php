<?php

declare(strict_types=1);

namespace App\Enums;

enum PrescriptionStatus: string
{
    case PENDING_REVIEW = 'pending_review';
    case AWAITING_PATIENT_APPROVAL = 'awaiting_patient_approval';
    case APPROVED_FOR_PAYMENT = 'approved_for_payment';
    case PAID_AND_PROCESSING = 'paid_and_processing';
    case REJECTED = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::PENDING_REVIEW => 'Pending Pharmacist Review',
            self::AWAITING_PATIENT_APPROVAL => 'Awaiting Patient Substitution Consent',
            self::APPROVED_FOR_PAYMENT => 'Approved & Ready for Checkout',
            self::PAID_AND_PROCESSING => 'Paid & Cold-Chain Fulfillment Processing',
            self::REJECTED => 'Rejected',
        };
    }
}
