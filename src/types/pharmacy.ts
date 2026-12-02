export type UserRole = 'patient' | 'pharmacist';

export interface AuthUser {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  panel: 'patient' | 'pharmacist';
  nationalId?: string;
  phoneNumber?: string;
  medicalCouncilCode?: string;
  medicalCenterName?: string;
  insuranceType?: string;
  token?: string;
}

export type ActiveTab = 'prescription' | 'consultation' | 'store';

export type InsuranceType = 'ppo' | 'medicare' | 'aetna' | 'self_pay';

export type PrescriptionStep = 1 | 2 | 3 | 4 | 5;
// 1: E-Prescription Submitted
// 2: In Clinical Pharmacist Review Queue
// 3: Awaiting Patient Approval for Therapeutic Alternatives
// 4: Approved & Payment Unlocked
// 5: Paid & Cold-Chain Courier Dispatched

export type ItemStockStatus = 'available' | 'out_of_stock_alternative';

export interface AlternativeDrugOption {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  dosage: string;
  unitPriceUsd: number;
  totalPriceUsd: number;
  clinicalEquivalenceNote: string;
}

export interface PrescriptionItem {
  id: string;
  drugCode: string;
  prescribedName: string;
  genericCode: string;
  manufacturer: string;
  dosageInstruction: string;
  quantity: number;
  originalPriceUsd: number;
  insuranceSharePercent: number;
  stockStatus: ItemStockStatus;
  availableAlternatives: AlternativeDrugOption[];
  selectedAlternativeId: string | null;
  pharmacistNote: string;
  patientApprovedAlternative: boolean;
}

export interface Prescription {
  id: string;
  prescriptionNumber: string;
  patientName: string;
  patientEmail?: string;
  nationalId: string;
  patientPhone: string;
  insuranceType: InsuranceType;
  trackingCode: string;
  prescribingDoctor: string;
  doctorSpecialty: string;
  createdAtLabel: string;
  pharmacistReviewed: boolean;
  pharmacistReviewerName: string;
  isPaid: boolean;
  paymentReferenceCode?: string;
  deliveryCourierName?: string;
  deliveryEtaMinutes?: number;
  uploadedImageName?: string;
  items: PrescriptionItem[];
}

export type SlotStatus = 'available' | 'booked' | 'locked_other' | 'held_by_me';

export interface ConsultationSlot {
  id: string;
  pharmacistId: string;
  dayKey: string;
  dayLabel: string;
  dateLabel: string;
  startTime: string; // e.g. "16:00"
  endTime: string;   // e.g. "16:15"
  status: SlotStatus;
  otherUserLockRemainingSec?: number;
  patientHoldRemainingSec?: number;
}

export interface PharmacistDoctor {
  id: string;
  fullName: string;
  medicalCouncilCode: string;
  specialtyTitle: string;
  university: string;
  experienceYears: number;
  consultationFeeUsd: number;
  rating: number;
  completedConsultations: number;
  bio: string;
  specialties: string[];
  avatarInitials: string;
  avatarAccent: 'emerald' | 'teal' | 'indigo';
}

export interface BookedConsultation {
  id: string;
  bookingCode: string;
  pharmacistId: string;
  pharmacistName: string;
  patientName?: string;
  patientEmail?: string;
  dayLabel: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  consultationType: 'video' | 'voice';
  patientTopic: string;
  currentMedicationsNote: string;
  createdAtLabel: string;
}

export type OtcCategory = 'all' | 'cardiovascular' | 'vitamins' | 'pain_relief' | 'herbal_cognitive' | 'digestive';

export interface OTCProduct {
  id: string;
  sku: string;
  title: string;
  genericKey: string;
  brand: string;
  countryOrigin: string;
  category: Exclude<OtcCategory, 'all'>;
  categoryLabel: string;
  dosageTag: string;
  packCountLabel: string;
  priceUsd: number;
  stockCount: number;
  requiresAgeVerification?: boolean;
  activeIngredients: string[];
  clinicalSummary: string;
  usageWarning: string;
  svgTheme: 'aspirin' | 'ginkgo' | 'omega' | 'vitaminc' | 'ibuprofen' | 'zinc' | 'magnesium' | 'melatonin';
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type InteractionSeverity = 'severe' | 'moderate';

export interface DrugInteractionRule {
  id: string;
  substanceAKey: string;
  substanceAName: string;
  substanceBKey: string;
  substanceBName: string;
  severity: InteractionSeverity;
  mechanismTitle: string;
  clinicalExplanation: string;
  pharmacistRecommendation: string;
}

export interface DetectedInteraction {
  ruleId: string;
  substanceAName: string;
  substanceBName: string;
  sourceALabel: string;
  sourceBLabel: string;
  severity: InteractionSeverity;
  mechanismTitle: string;
  clinicalExplanation: string;
  pharmacistRecommendation: string;
}
