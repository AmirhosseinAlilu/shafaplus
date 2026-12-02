import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePrescriptionTotals,
  canPharmacistDispatchReview,
  canSelectTimeSlot,
  canUnlockPayment,
  computePrescriptionStep,
  detectDrugInteractions,
  extractApiErrorMessage,
  filterConsultationsForUser,
  filterPrescriptionsForUser,
  formatCountdown,
  validateNationalId,
  validateTrackingCode,
} from './pharmacyLogic';
import {
  AuthUser,
  ConsultationSlot,
  DrugInteractionRule,
  OTCProduct,
  Prescription,
} from '../types/pharmacy';
import {
  DRUG_INTERACTION_RULES,
  INITIAL_BOOKED_CONSULTATIONS,
  INITIAL_PRESCRIPTIONS,
  OTC_PRODUCTS,
} from '../data/mockPharmacyData';

const createMockPrescription = (): Prescription => ({
  id: 'rx-test-1',
  prescriptionNumber: 'RX-2026-100',
  patientName: 'Alex Morgan',
  nationalId: '0012345678',
  patientPhone: '+14155550192',
  insuranceType: 'ppo',
  trackingCode: '58492',
  prescribingDoctor: 'Dr. Robert Vance, MD',
  doctorSpecialty: 'Cardiology',
  createdAtLabel: 'Nov 30, 2026 - 10:15 AM',
  pharmacistReviewed: true,
  pharmacistReviewerName: 'Dr. Sarah Mitchell, PharmD',
  isPaid: false,
  items: [
    {
      id: 'item-1',
      drugCode: 'NDC-101',
      prescribedName: 'Warfarin Sodium 5mg Tablets',
      genericCode: 'warfarin',
      manufacturer: 'Taro Pharmaceuticals',
      dosageInstruction: 'Take 1 tablet daily at 6 PM',
      quantity: 30,
      originalPriceUsd: 24.50,
      insuranceSharePercent: 70,
      stockStatus: 'available',
      availableAlternatives: [],
      selectedAlternativeId: null,
      pharmacistNote: '',
      patientApprovedAlternative: true,
    },
    {
      id: 'item-2',
      drugCode: 'NDC-202',
      prescribedName: 'Lipitor 20mg Tablets',
      genericCode: 'atorvastatin',
      manufacturer: 'Pfizer',
      dosageInstruction: 'Take 1 tablet daily at bedtime',
      quantity: 30,
      originalPriceUsd: 168.00,
      insuranceSharePercent: 30,
      stockStatus: 'out_of_stock_alternative',
      availableAlternatives: [
        {
          id: 'alt-teva',
          brandName: 'Atorvastatin Calcium 20mg (Generic)',
          genericName: 'Atorvastatin Calcium 20mg',
          manufacturer: 'Teva Pharmaceuticals',
          dosage: '20mg - 30 tablets',
          unitPriceUsd: 0.45,
          totalPriceUsd: 13.50,
          clinicalEquivalenceNote: 'FDA AB-rated bioequivalent generic with PPO Tier-1 coverage.',
        },
      ],
      selectedAlternativeId: 'alt-teva',
      pharmacistNote: 'Brand Lipitor on backorder; FDA AB-rated generic Atorvastatin recommended.',
      patientApprovedAlternative: false,
    },
  ],
});

test('validateNationalId and validateTrackingCode validate IDs and numeric tracking codes', () => {
  assert.equal(validateNationalId('0012345678').valid, true);
  assert.equal(validateNationalId('123').valid, false);
  assert.equal(validateTrackingCode('58492').valid, true);
  assert.equal(validateTrackingCode('123').valid, false);
});

test('prescription workflow locks payment until pharmacist reviews AND patient approves alternatives', () => {
  const rx = createMockPrescription();

  assert.equal(computePrescriptionStep(rx), 3);
  assert.equal(canUnlockPayment(rx), false);

  rx.items[1].patientApprovedAlternative = true;
  assert.equal(computePrescriptionStep(rx), 4);
  assert.equal(canUnlockPayment(rx), true);

  rx.isPaid = true;
  assert.equal(computePrescriptionStep(rx), 5);
  assert.equal(canUnlockPayment(rx), false);
});

test('canPharmacistDispatchReview requires alternative drug selection and clinical note for out-of-stock items', () => {
  const rx = createMockPrescription();
  rx.items[1].selectedAlternativeId = null;
  assert.equal(canPharmacistDispatchReview(rx).canSubmit, false);

  rx.items[1].selectedAlternativeId = 'alt-teva';
  rx.items[1].pharmacistNote = '';
  assert.equal(canPharmacistDispatchReview(rx).canSubmit, false);

  rx.items[1].pharmacistNote = 'FDA AB-rated 20mg generic selected for substitution.';
  assert.equal(canPharmacistDispatchReview(rx).canSubmit, true);
});

test('calculatePrescriptionTotals computes price difference and insurance share accurately', () => {
  const rx = createMockPrescription();
  const totals = calculatePrescriptionTotals(rx);

  assert.equal(totals.originalTotal, 192.5);
  assert.equal(totals.finalTotal, 38);
  assert.equal(totals.priceDifference, -154.5);
  assert.ok(totals.patientPayable > 0);
});

test('conflict-free consultation slot locking prevents selecting booked or other-user locked slots', () => {
  const bookedSlot: ConsultationSlot = {
    id: 's1',
    pharmacistId: 'p1',
    dayKey: 'mon',
    dayLabel: 'Monday',
    dateLabel: 'Nov 30, 2026',
    startTime: '16:00',
    endTime: '16:15',
    status: 'booked',
  };
  const lockedOtherSlot: ConsultationSlot = {
    ...bookedSlot,
    id: 's2',
    status: 'locked_other',
    otherUserLockRemainingSec: 180,
  };
  const freeSlot: ConsultationSlot = {
    ...bookedSlot,
    id: 's3',
    status: 'available',
  };

  assert.equal(canSelectTimeSlot(bookedSlot, null).allowed, false);
  assert.equal(canSelectTimeSlot(lockedOtherSlot, null).allowed, false);
  assert.equal(canSelectTimeSlot(freeSlot, null).allowed, true);
  assert.equal(formatCountdown(300), '05:00');
});

test('detectDrugInteractions detects severe interaction between cart OTC items and prescription drugs', () => {
  const rx = createMockPrescription();
  const mockProducts: OTCProduct[] = [
    {
      id: 'otc-aspirin',
      sku: 'OTC-1',
      title: 'Low-Dose Aspirin 81mg',
      genericKey: 'aspirin',
      brand: 'Bayer',
      countryOrigin: 'USA',
      category: 'cardiovascular',
      categoryLabel: 'Cardiovascular',
      dosageTag: '81mg',
      packCountLabel: '30 tablets',
      priceUsd: 9.5,
      stockCount: 25,
      activeIngredients: ['Acetylsalicylic Acid'],
      clinicalSummary: 'Antiplatelet therapy',
      usageWarning: 'Take with food',
      svgTheme: 'aspirin',
    },
  ];
  const rules: DrugInteractionRule[] = [
    {
      id: 'rule-warfarin-aspirin',
      substanceAKey: 'warfarin',
      substanceAName: 'Warfarin 5mg',
      substanceBKey: 'aspirin',
      substanceBName: 'Aspirin 81mg',
      severity: 'severe',
      mechanismTitle: 'High Gastrointestinal & Internal Bleeding Risk',
      clinicalExplanation: 'Combining Warfarin anticoagulation with Aspirin antiplatelet effect significantly elevates bleeding risk.',
      pharmacistRecommendation: 'Avoid co-administration unless directed by a cardiologist.',
    },
  ];

  const interactions = detectDrugInteractions(
    [{ productId: 'otc-aspirin', quantity: 1 }],
    rx.items,
    mockProducts,
    rules
  );

  assert.equal(interactions.length, 1);
  assert.equal(interactions[0].severity, 'severe');
  assert.equal(interactions[0].ruleId, 'rule-warfarin-aspirin');
});

test('filterPrescriptionsForUser and filterConsultationsForUser enforce strict patient isolation', () => {
  const guest: AuthUser | null = null;
  const patientAlex: AuthUser = {
    id: 1,
    name: 'Alex Morgan',
    email: 'patient@shafaplus.ir',
    role: 'patient',
    panel: 'patient',
  };
  const patientNew: AuthUser = {
    id: 99,
    name: 'New Patient',
    email: 'new.patient@example.com',
    role: 'patient',
    panel: 'patient',
  };
  const pharmacist: AuthUser = {
    id: 2,
    name: 'Dr. Sarah Mitchell, PharmD',
    email: 'pharmacist@shafaplus.ir',
    role: 'pharmacist',
    panel: 'pharmacist',
  };

  assert.equal(filterPrescriptionsForUser(INITIAL_PRESCRIPTIONS, guest).length, 0);
  assert.equal(filterConsultationsForUser(INITIAL_BOOKED_CONSULTATIONS, guest).length, 0);

  const alexRx = filterPrescriptionsForUser(INITIAL_PRESCRIPTIONS, patientAlex);
  assert.equal(alexRx.length, 1);
  assert.equal(alexRx[0].patientName, 'Alex Morgan');

  const alexConsults = filterConsultationsForUser(INITIAL_BOOKED_CONSULTATIONS, patientAlex);
  assert.equal(alexConsults.length, 1);
  assert.equal(alexConsults[0].bookingCode, 'CNS-4092');

  assert.equal(filterPrescriptionsForUser(INITIAL_PRESCRIPTIONS, patientNew).length, 0);
  assert.equal(filterPrescriptionsForUser(INITIAL_PRESCRIPTIONS, pharmacist).length, INITIAL_PRESCRIPTIONS.length);
  assert.equal(filterConsultationsForUser(INITIAL_BOOKED_CONSULTATIONS, pharmacist).length, INITIAL_BOOKED_CONSULTATIONS.length);
});

test('Warfarin + Ibuprofen triggers severe bleeding interaction alert', () => {
  const alexRx = INITIAL_PRESCRIPTIONS[0];
  const interactions = detectDrugInteractions(
    [{ productId: 'otc-ibuprofen-400', quantity: 1 }],
    alexRx.items,
    OTC_PRODUCTS,
    DRUG_INTERACTION_RULES
  );

  assert.equal(interactions.length, 1);
  assert.equal(interactions[0].ruleId, 'int-warfarin-ibuprofen');
  assert.equal(interactions[0].severity, 'severe');
});

test('extractApiErrorMessage prioritizes specific Laravel validation field errors', () => {
  const err = extractApiErrorMessage(
    {
      message: 'The given data was invalid.',
      errors: {
        password: ['The password field must contain at least one symbol.'],
      },
    },
    'Fallback'
  );
  assert.equal(err, 'The password field must contain at least one symbol.');
  assert.equal(extractApiErrorMessage({ message: 'Forbidden' }, 'Fallback'), 'Forbidden');
  assert.equal(extractApiErrorMessage(null, 'Fallback'), 'Fallback');
});
