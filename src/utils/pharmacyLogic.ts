import {
  AuthUser,
  BookedConsultation,
  CartItem,
  ConsultationSlot,
  DetectedInteraction,
  DrugInteractionRule,
  InsuranceType,
  OTCProduct,
  Prescription,
  PrescriptionItem,
  PrescriptionStep,
} from '../types/pharmacy';

/**
 * Formats numbers cleanly using standard ASCII numerals.
 */
export function formatDigits(value: number | string): string {
  return String(value);
}

/**
 * Formats numeric amounts in USD with two decimal places.
 */
export function formatCurrency(amount: number): string {
  const safe = Math.max(0, amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Formats seconds into MM:SS (e.g., 04:59).
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * Validates Patient National / Health ID (6-20 alphanumeric digits).
 */
export function validateNationalId(rawCode: string): { valid: boolean; message?: string } {
  const clean = rawCode.trim();
  if (!/^[A-Za-z0-9\-]{6,20}$/.test(clean)) {
    return {
      valid: false,
      message: 'Patient Health ID / SSN must be 6 to 20 alphanumeric characters.',
    };
  }
  return { valid: true };
}

/**
 * Validates 5-to-6-digit electronic prescription tracking code.
 */
export function validateTrackingCode(rawCode: string): { valid: boolean; message?: string } {
  const clean = rawCode.trim();
  if (!/^\d{5,6}$/.test(clean)) {
    return {
      valid: false,
      message: 'E-Prescription tracking code must be 5 or 6 numeric digits.',
    };
  }
  return { valid: true };
}

/**
 * Returns human-readable English label and coverage ratio for an insurance plan.
 */
export function getInsuranceMeta(insurance: InsuranceType): {
  label: string;
  organization: string;
  coverageMultiplier: number;
} {
  switch (insurance) {
    case 'ppo':
      return {
        label: 'BlueCross BlueShield PPO',
        organization: 'BlueCross E-Prescribing Network (RxNorm)',
        coverageMultiplier: 1,
      };
    case 'medicare':
      return {
        label: 'Medicare Advantage Part D',
        organization: 'Centers for Medicare & Medicaid Services',
        coverageMultiplier: 1,
      };
    case 'aetna':
      return {
        label: 'Aetna Premier Health',
        organization: 'Aetna Clinical Pharmacy Benefit Manager',
        coverageMultiplier: 1.1,
      };
    case 'self_pay':
    default:
      return {
        label: 'Self-Pay (Uninsured)',
        organization: 'Direct Cash / Out-of-Pocket Pricing',
        coverageMultiplier: 0,
      };
  }
}

/**
 * Determines which items in a prescription require alternative approval by the patient.
 */
export function getSubstitutionItems(prescription: Prescription): PrescriptionItem[] {
  return prescription.items.filter(
    (item) => item.stockStatus === 'out_of_stock_alternative' && item.selectedAlternativeId !== null
  );
}

/**
 * Checks whether all out-of-stock items have a valid alternative selected by the pharmacist.
 */
export function canPharmacistDispatchReview(prescription: Prescription): {
  canSubmit: boolean;
  reason?: string;
} {
  if (prescription.items.length === 0) {
    return { canSubmit: false, reason: 'No medication items are attached to this prescription.' };
  }
  for (const item of prescription.items) {
    if (item.stockStatus === 'out_of_stock_alternative') {
      if (!item.selectedAlternativeId) {
        return {
          canSubmit: false,
          reason: `Please select a therapeutic alternative for "${item.prescribedName}".`,
        };
      }
      if (!item.pharmacistNote || item.pharmacistNote.trim().length < 5) {
        return {
          canSubmit: false,
          reason: `Please add a clinical pharmacist note explaining the substitution for "${item.prescribedName}".`,
        };
      }
    }
  }
  return { canSubmit: true };
}

/**
 * Computes the current workflow step (1..5) for a prescription based on state.
 */
export function computePrescriptionStep(prescription: Prescription): PrescriptionStep {
  if (prescription.isPaid) {
    return 5;
  }
  if (!prescription.pharmacistReviewed) {
    return 2;
  }
  const substitutions = getSubstitutionItems(prescription);
  const allApprovedByPatient = substitutions.every((item) => item.patientApprovedAlternative);

  if (substitutions.length > 0 && !allApprovedByPatient) {
    return 3;
  }
  return 4;
}

/**
 * Determines if the final payment gateway button is unlocked for the patient.
 */
export function canUnlockPayment(prescription: Prescription): boolean {
  if (prescription.isPaid) return false;
  if (!prescription.pharmacistReviewed) return false;

  for (const item of prescription.items) {
    if (item.stockStatus === 'out_of_stock_alternative') {
      if (!item.selectedAlternativeId || !item.patientApprovedAlternative) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Calculates original total, final total (accounting for suggested alternatives),
 * insurance coverage, and final patient payable amount in USD.
 */
export function calculatePrescriptionTotals(prescription: Prescription): {
  originalTotal: number;
  finalTotal: number;
  priceDifference: number;
  insuranceCoverage: number;
  dispensingFee: number;
  patientPayable: number;
} {
  const insuranceMeta = getInsuranceMeta(prescription.insuranceType);
  let originalTotal = 0;
  let finalTotal = 0;
  let insuranceCoverage = 0;

  for (const item of prescription.items) {
    originalTotal += item.originalPriceUsd;

    let effectiveItemPrice = item.originalPriceUsd;
    if (item.stockStatus === 'out_of_stock_alternative' && item.selectedAlternativeId) {
      const alt = item.availableAlternatives.find((a) => a.id === item.selectedAlternativeId);
      if (alt) {
        effectiveItemPrice = alt.totalPriceUsd;
      }
    }
    finalTotal += effectiveItemPrice;

    if (insuranceMeta.coverageMultiplier > 0) {
      const effectivePercent = Math.min(
        90,
        Math.round(item.insuranceSharePercent * insuranceMeta.coverageMultiplier)
      );
      insuranceCoverage += Number(((effectiveItemPrice * effectivePercent) / 100).toFixed(2));
    }
  }

  const dispensingFee = 4.50; // Standard clinical pharmacy dispensing fee
  const patientPayable = Math.max(0, Number((finalTotal - insuranceCoverage + dispensingFee).toFixed(2)));

  return {
    originalTotal: Number(originalTotal.toFixed(2)),
    finalTotal: Number(finalTotal.toFixed(2)),
    priceDifference: Number((finalTotal - originalTotal).toFixed(2)),
    insuranceCoverage: Number(insuranceCoverage.toFixed(2)),
    dispensingFee,
    patientPayable,
  };
}

/**
 * Conflict-free consultation slot validation.
 * Prevents selecting booked slots, slots locked by another user, or holding multiple overlapping slots.
 */
export function canSelectTimeSlot(
  slot: ConsultationSlot,
  currentHeldSlotId: string | null
): { allowed: boolean; reason?: string } {
  if (slot.status === 'booked') {
    return {
      allowed: false,
      reason: 'This time slot has already been confirmed by another patient and is unavailable.',
    };
  }
  if (slot.status === 'locked_other') {
    return {
      allowed: false,
      reason: 'This slot is currently held by another patient (5-minute pessimistic lock window).',
    };
  }
  if (currentHeldSlotId && currentHeldSlotId !== slot.id) {
    return {
      allowed: true,
      reason: 'Previous hold released. The newly selected slot is exclusively locked for you for 5 minutes.',
    };
  }
  return { allowed: true };
}

/**
 * Cross-checks shopping cart items against both each other AND the patient's active prescription drugs
 * to detect severe or moderate pharmacological interactions.
 */
export function detectDrugInteractions(
  cartItems: CartItem[],
  activePrescriptionItems: PrescriptionItem[],
  products: OTCProduct[],
  rules: DrugInteractionRule[]
): DetectedInteraction[] {
  interface PresentSubstance {
    genericKey: string;
    displayName: string;
    sourceLabel: string;
  }

  const present: PresentSubstance[] = [];

  for (const cartItem of cartItems) {
    if (cartItem.quantity <= 0) continue;
    const product = products.find((p) => p.id === cartItem.productId);
    if (product) {
      present.push({
        genericKey: product.genericKey,
        displayName: product.title,
        sourceLabel: 'OTC Shopping Cart',
      });
    }
  }

  for (const rxItem of activePrescriptionItems) {
    present.push({
      genericKey: rxItem.genericCode,
      displayName: rxItem.prescribedName,
      sourceLabel: 'Active E-Prescription',
    });
  }

  const detected: DetectedInteraction[] = [];

  for (const rule of rules) {
    const matchA = present.find((p) => p.genericKey === rule.substanceAKey);
    const matchB = present.find((p) => p.genericKey === rule.substanceBKey);

    const cartHasA = cartItems.some((c) => {
      const prod = products.find((p) => p.id === c.productId);
      return c.quantity > 0 && prod?.genericKey === rule.substanceAKey;
    });
    const cartHasB = cartItems.some((c) => {
      const prod = products.find((p) => p.id === c.productId);
      return c.quantity > 0 && prod?.genericKey === rule.substanceBKey;
    });

    if (matchA && matchB && (cartHasA || cartHasB)) {
      detected.push({
        ruleId: rule.id,
        substanceAName: matchA.displayName,
        substanceBName: matchB.displayName,
        sourceALabel: matchA.sourceLabel,
        sourceBLabel: matchB.sourceLabel,
        severity: rule.severity,
        mechanismTitle: rule.mechanismTitle,
        clinicalExplanation: rule.clinicalExplanation,
        pharmacistRecommendation: rule.pharmacistRecommendation,
      });
    }
  }

  return detected.sort((a, b) => (a.severity === 'severe' && b.severity !== 'severe' ? -1 : 1));
}

/**
 * Enforces strict tenant/role isolation for prescriptions:
 * - Unauthenticated users see nothing.
 * - Clinical Pharmacists see the clinic verification queue.
 * - Patients only see prescriptions matching their authenticated email ownership.
 */
export function filterPrescriptionsForUser(
  prescriptions: Prescription[],
  currentUser: AuthUser | null
): Prescription[] {
  if (!currentUser) return [];
  if (currentUser.role === 'pharmacist') {
    return prescriptions;
  }
  const normalizedEmail = currentUser.email.trim().toLowerCase();
  return prescriptions.filter(
    (rx) => rx.patientEmail?.trim().toLowerCase() === normalizedEmail
  );
}

/**
 * Enforces strict patient privacy on consultation bookings:
 * - Unauthenticated users see nothing.
 * - Clinical Pharmacists see clinic consultations scheduled on the telehealth desk.
 * - Patients only see their own confirmed consultations.
 */
export function filterConsultationsForUser(
  consultations: BookedConsultation[],
  currentUser: AuthUser | null
): BookedConsultation[] {
  if (!currentUser) return [];
  if (currentUser.role === 'pharmacist') {
    return consultations;
  }
  const normalizedEmail = currentUser.email.trim().toLowerCase();
  return consultations.filter(
    (c) => c.patientEmail?.trim().toLowerCase() === normalizedEmail
  );
}

/**
 * Extracts a clean error message from Laravel API validation or error JSON payloads.
 */
export function extractApiErrorMessage(
  json: { message?: string; errors?: Record<string, string[] | string> } | null | undefined,
  fallback: string
): string {
  if (!json) return fallback;
  if (json.errors && typeof json.errors === 'object') {
    const firstField = Object.values(json.errors)[0];
    if (Array.isArray(firstField) && firstField[0]) {
      return String(firstField[0]);
    }
    if (typeof firstField === 'string' && firstField) {
      return firstField;
    }
  }
  return json.message || fallback;
}
