import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FilePlus2,
  FileText,
  Lock,
  PackageCheck,
  Pill,
  RefreshCw,
  Stethoscope,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import {
  AuthUser,
  InsuranceType,
  ItemStockStatus,
  Prescription,
  UserRole,
} from '../types/pharmacy';
import {
  calculatePrescriptionTotals,
  canPharmacistDispatchReview,
  canUnlockPayment,
  computePrescriptionStep,
  formatCurrency,
  formatDigits,
  getInsuranceMeta,
  getSubstitutionItems,
  validateNationalId,
  validateTrackingCode,
} from '../utils/pharmacyLogic';

interface PrescriptionWorkflowModuleProps {
  prescriptions: Prescription[];
  selectedPrescriptionId: string;
  onSelectPrescription: (id: string) => void;
  userRole: UserRole;
  onSwitchRole: (role: UserRole) => void;
  currentUser?: AuthUser | null;
  onSubmitNewPrescription: (data: {
    patientName: string;
    nationalId: string;
    insuranceType: InsuranceType;
    trackingCode: string;
    uploadedImageName?: string;
  }) => void;
  onPharmacistUpdateItem: (
    prescriptionId: string,
    itemId: string,
    updates: {
      stockStatus?: ItemStockStatus;
      selectedAlternativeId?: string | null;
      pharmacistNote?: string;
    }
  ) => void;
  onPharmacistSubmitReview: (prescriptionId: string) => void;
  onPatientToggleApproveAlternative: (
    prescriptionId: string,
    itemId: string,
    approved: boolean
  ) => void;
  onCompletePayment: (prescriptionId: string, refCode: string) => void;
}

export const PrescriptionWorkflowModule: React.FC<PrescriptionWorkflowModuleProps> = ({
  prescriptions,
  selectedPrescriptionId,
  onSelectPrescription,
  userRole,
  onSwitchRole,
  currentUser,
  onSubmitNewPrescription,
  onPharmacistUpdateItem,
  onPharmacistSubmitReview,
  onPatientToggleApproveAlternative,
  onCompletePayment,
}) => {
  const activePrescription: Prescription | null =
    prescriptions.find((p) => p.id === selectedPrescriptionId) ?? prescriptions[0] ?? null;

  const [showNewRxForm, setShowNewRxForm] = useState<boolean>(false);
  const [patientName, setPatientName] = useState<string>(currentUser?.name || 'Alex Morgan');
  const [nationalId, setNationalId] = useState<string>(currentUser?.nationalId || '0012345678');
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('ppo');
  const [trackingCode, setTrackingCode] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (currentUser?.name) setPatientName(currentUser.name);
    if (currentUser?.nationalId) setNationalId(currentUser.nationalId);
  }, [currentUser]);

  // Payment sandbox modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [cardNumber, setCardNumber] = useState<string>('4242-4242-4242-4242');
  const [cvv2, setCvv2] = useState<string>('849');
  const [expiryDate, setExpiryDate] = useState<string>('08/29');

  const currentStep = activePrescription ? computePrescriptionStep(activePrescription) : 1;
  const totals = activePrescription ? calculatePrescriptionTotals(activePrescription) : null;
  const paymentUnlocked = activePrescription ? canUnlockPayment(activePrescription) : false;
  const insuranceMeta = activePrescription
    ? getInsuranceMeta(activePrescription.insuranceType)
    : getInsuranceMeta('ppo');
  const pharmacistValidation = activePrescription
    ? canPharmacistDispatchReview(activePrescription)
    : { canSubmit: false };

  const steps = [
    {
      num: 1,
      title: '1. E-Rx Intake',
      subtitle: 'Verify Health ID & e-Rx code',
    },
    {
      num: 2,
      title: '2. Pharmacist Review',
      subtitle: 'Stock check & bioequivalent swap',
    },
    {
      num: 3,
      title: '3. Patient Consent',
      subtitle: 'Approve generic savings & swap',
    },
    {
      num: 4,
      title: '4. Checkout & Dispatch',
      subtitle: 'Unlock payment & cold-chain delivery',
    },
  ];

  const handleCreatePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nidCheck = validateNationalId(nationalId);
    if (!nidCheck.valid) {
      setFormError(nidCheck.message ?? 'Invalid Patient Health ID.');
      return;
    }

    const trackCheck = validateTrackingCode(trackingCode);
    if (!trackCheck.valid && !uploadedFileName) {
      setFormError('Please enter a 5-to-6-digit e-prescription tracking code or attach a prescription scan.');
      return;
    }

    const finalTracking = trackingCode.trim() || '84920';
    onSubmitNewPrescription({
      patientName: patientName.trim() || 'Guest Patient',
      nationalId,
      insuranceType,
      trackingCode: finalTracking,
      uploadedImageName: uploadedFileName || undefined,
    });

    setShowNewRxForm(false);
    setTrackingCode('');
    setUploadedFileName('');
    setStatusFeedback(
      'E-Prescription submitted successfully and queued for clinical pharmacist verification (Stage 2).'
    );
  };

  const handlePharmacistDispatch = () => {
    if (!activePrescription) return;
    if (!pharmacistValidation.canSubmit) {
      setStatusFeedback(pharmacistValidation.reason ?? 'Clinical review details are incomplete.');
      return;
    }
    onPharmacistSubmitReview(activePrescription.id);
    setStatusFeedback(
      'Clinical verification and generic substitution proposal dispatched to the patient for approval.'
    );
  };

  const handleConfirmSandboxPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePrescription) return;
    const refCode = `SHP-${Math.floor(100000 + Math.random() * 900000)}`;
    onCompletePayment(activePrescription.id, refCode);
    setIsPaymentModalOpen(false);
    setStatusFeedback(
      'Payment confirmed! Medications have been deducted from vault inventory and handed to our cold-chain medical courier.'
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Context Banner & Prescription Switcher */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
              <span>Multi-Stage E-Prescription State Machine</span>
              <span aria-hidden="true">·</span>
              <span>PPO, Medicare & Pharmacy Benefit Integration</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {userRole === 'patient'
                ? 'Patient Portal — Track Prescriptions & Approve Substitutions'
                : 'Clinical Pharmacist Workbench — Verify Stock & Recommend Equivalents'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {userRole === 'patient' && (
              <button
                type="button"
                onClick={() => {
                  setShowNewRxForm((prev) => !prev);
                  setFormError(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{showNewRxForm ? 'Close Intake Form' : 'Submit New E-Prescription (Step 1)'}</span>
              </button>
            )}

            {userRole === 'pharmacist' && (
              <div className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs font-bold flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-indigo-600" />
                <span>On-Duty Pharmacist Verification Desk</span>
              </div>
            )}

            {!currentUser && (
              <button
                type="button"
                onClick={() => onSwitchRole(userRole === 'patient' ? 'pharmacist' : 'patient')}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>
                  {userRole === 'patient'
                    ? 'Preview Pharmacist Workbench'
                    : 'Preview Patient Portal'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Active Prescription Selector Tabs */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>
              {userRole === 'pharmacist'
                ? 'Select Active Prescription Case in Queue:'
                : 'Your Prescriptions:'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {prescriptions.length === 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                No prescriptions submitted under your account yet.
              </span>
            ) : (
              prescriptions.map((rx) => {
                const step = computePrescriptionStep(rx);
                const isSelected = rx.id === activePrescription?.id;
                const badgeClass = isSelected
                  ? step === 5
                    ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/30'
                    : step === 2
                    ? 'bg-indigo-500/30 text-indigo-100 border border-indigo-400/30'
                    : 'bg-amber-500/30 text-amber-100 border border-amber-400/30'
                  : step === 5
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : step === 2
                  ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800';

                return (
                  <button
                    key={rx.id}
                    type="button"
                    onClick={() => {
                      onSelectPrescription(rx.id);
                      setShowNewRxForm(false);
                      setStatusFeedback(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-shadow flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-emerald-700 text-white border-slate-900 dark:border-emerald-600 shadow-sm'
                        : 'bg-white dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <span>Rx #{rx.trackingCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rx.patientName}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${badgeClass}`}>
                      {step === 2
                        ? 'Pending Review'
                        : step === 3
                        ? 'Awaiting Consent'
                        : step === 4
                        ? 'Ready to Pay'
                        : 'Dispatched'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Live Status Feedback Banner */}
      {statusFeedback && (
        <div
          role="status"
          className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 rounded-xl p-4 flex items-center justify-between gap-4 text-sm text-emerald-900 dark:text-emerald-200"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="font-medium leading-relaxed">{statusFeedback}</p>
          </div>
          <button
            type="button"
            onClick={() => setStatusFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 1: Collapsible New Electronic Prescription Submission Form */}
      {showNewRxForm && (
        <section
          aria-label="New E-Prescription Intake Form"
          className="bg-white dark:bg-slate-900 border-2 border-emerald-600/80 dark:border-emerald-500/70 rounded-2xl p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FilePlus2 className="w-5 h-5 text-emerald-600" />
                <span>Step 1: Submit New Electronic Prescription</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Provide your Patient Health ID and 5-digit e-Rx tracking code from your physician to initiate pharmacy verification.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPatientName('Jordan Taylor');
                setNationalId('0012345678');
                setInsuranceType('ppo');
                setTrackingCode('94821');
                setFormError(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Auto-Fill Valid Sample Data
            </button>
          </div>

          <form onSubmit={handleCreatePrescription} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="rx-patient-name"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Patient Full Name
              </label>
              <input
                id="rx-patient-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="e.g., Alex Morgan"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="rx-national-id"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Patient Health ID (6-20 chars)
              </label>
              <input
                id="rx-national-id"
                type="text"
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="e.g., 0012345678"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="rx-insurance-type"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Health Insurance Plan
              </label>
              <select
                id="rx-insurance-type"
                value={insuranceType}
                onChange={(e) => setInsuranceType(e.target.value as InsuranceType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="ppo">BlueCross BlueShield PPO</option>
                <option value="medicare">Medicare Advantage Part D</option>
                <option value="aetna">Aetna Premier Health</option>
                <option value="self_pay">Self-Pay (Uninsured)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="rx-tracking-code"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                E-Rx Tracking Code (5 digits)
              </label>
              <input
                id="rx-tracking-code"
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="e.g., 94821"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Optional Prescription Image Upload */}
            <div className="md:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <Upload className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Upload Paper Prescription Scan (Optional if E-Rx code unavailable)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {uploadedFileName
                      ? `Selected file: ${uploadedFileName} (stored on private encrypted disk)`
                      : 'Accepted formats: JPG, PNG, WEBP, PDF — Max 5MB'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUploadedFileName('rx-scan-2026.jpg')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                {uploadedFileName ? 'Replace Sample Scan' : 'Attach Sample Rx Scan'}
              </button>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Submit & Queue for Review
              </button>
            </div>
          </form>

          {formError && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </section>
      )}

      {!activePrescription || !totals ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <FilePlus2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            No Active Prescriptions in Your Account
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Only prescriptions belonging strictly to your verified account appear here. Submit a new e-prescription tracking code above to start clinical verification.
          </p>
          {userRole === 'patient' && !showNewRxForm && (
            <button
              type="button"
              onClick={() => setShowNewRxForm(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer"
            >
              Submit New E-Prescription (Step 1)
            </button>
          )}
        </section>
      ) : (
        <>
      {/* Visual 4-Step Workflow Stepper */}
      <section
        aria-label="Prescription Workflow Progress"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step) => {
            const isCompleted = currentStep > step.num || currentStep === 5;
            const isCurrent =
              currentStep === step.num || (currentStep === 5 && step.num === 4);

            return (
              <div
                key={step.num}
                className={`p-4 rounded-xl border transition-shadow ${
                  isCurrent
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-600 dark:border-emerald-500'
                    : isCompleted
                    ? 'bg-slate-50 dark:bg-slate-800/40 border-emerald-500/40'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-xs font-extrabold px-2 py-0.5 rounded tabular-nums ${
                      isCompleted
                        ? 'bg-emerald-700 text-white'
                        : isCurrent
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {isCompleted
                      ? 'Completed'
                      : isCurrent
                      ? 'Active Stage'
                      : 'Upcoming'}
                  </span>
                  {isCompleted && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {step.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {step.subtitle}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Prescription Metadata Header Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                  <span>Case: {activePrescription.prescriptionNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>Tracking ID: {activePrescription.trackingCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted: {activePrescription.createdAtLabel}</span>
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                  Patient: {activePrescription.patientName} (Health ID: {activePrescription.nationalId})
                </h2>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {insuranceMeta.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Prescriber: {activePrescription.prescribingDoctor}
                </div>
              </div>
            </div>

            {/* ROLE VIEW 1: PHARMACIST ADMIN VIEW */}
            {userRole === 'pharmacist' ? (
              <div className="pt-5 space-y-5" data-testid="pharmacist-review-panel">
                <div className="p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Stethoscope className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                        Clinical Pharmacist Verification — Inventory & Bioequivalence Review
                      </h3>
                      <p className="text-xs text-indigo-800/90 dark:text-indigo-300/80 mt-0.5">
                        Verify stock for each medication. For backordered brand drugs, select an FDA AB-rated generic substitute and provide a clinical note for patient approval.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Pharmacist Items List */}
                <div className="space-y-4">
                  {activePrescription.items.map((item, idx) => {
                    const isOut = item.stockStatus === 'out_of_stock_alternative';
                    return (
                      <div
                        key={item.id}
                        className={`p-5 rounded-xl border transition-shadow ${
                          isOut
                            ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                            : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                          <div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              Item #{formatDigits(idx + 1)} · Code: {item.drugCode} · Qty:{' '}
                              {formatDigits(item.quantity)}
                            </div>
                            <h4 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                              {item.prescribedName}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                              Sig: {item.dosageInstruction} · Retail Price:{' '}
                              {formatCurrency(item.originalPriceUsd)}
                            </p>
                          </div>

                          {/* Stock Toggle Buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onPharmacistUpdateItem(activePrescription.id, item.id, {
                                  stockStatus: 'available',
                                  selectedAlternativeId: null,
                                })
                              }
                              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                !isOut
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              In Stock (Available)
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onPharmacistUpdateItem(activePrescription.id, item.id, {
                                  stockStatus: 'out_of_stock_alternative',
                                  selectedAlternativeId:
                                    item.selectedAlternativeId ??
                                    item.availableAlternatives[0]?.id ??
                                    null,
                                  pharmacistNote:
                                    item.pharmacistNote ||
                                    'Prescribed brand is temporarily on backorder; FDA AB-rated generic substitute recommended.',
                                })
                              }
                              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isOut
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                              }`}
                            >
                              Out of Stock — Suggest Swap
                            </button>
                          </div>
                        </div>

                        {/* Alternative Selector & Note */}
                        {isOut && (
                          <div className="pt-4 space-y-4">
                            <div>
                              <label
                                htmlFor={`alt-select-${item.id}`}
                                className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                              >
                                Select Bioequivalent Alternative Drug:
                              </label>
                              {item.availableAlternatives.length > 0 ? (
                                <select
                                  id={`alt-select-${item.id}`}
                                  value={item.selectedAlternativeId ?? ''}
                                  onChange={(e) =>
                                    onPharmacistUpdateItem(activePrescription.id, item.id, {
                                      selectedAlternativeId: e.target.value,
                                    })
                                  }
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                                >
                                  {item.availableAlternatives.map((alt) => (
                                    <option key={alt.id} value={alt.id}>
                                      {alt.brandName} ({alt.manufacturer}) — Total:{' '}
                                      {formatCurrency(alt.totalPriceUsd)}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <p className="text-xs text-slate-500">
                                  All standard formulations for this line item are available.
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`pharm-note-${item.id}`}
                                className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                              >
                                Clinical Pharmacist Substitution Rationale:
                              </label>
                              <textarea
                                id={`pharm-note-${item.id}`}
                                rows={2}
                                value={item.pharmacistNote}
                                onChange={(e) =>
                                  onPharmacistUpdateItem(activePrescription.id, item.id, {
                                    pharmacistNote: e.target.value,
                                  })
                                }
                                placeholder="Explain bioequivalence, dosage match, and cost savings for the patient..."
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs leading-relaxed text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Pharmacist Submit Footer */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    Current Case Status:{' '}
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activePrescription.pharmacistReviewed
                        ? 'Reviewed & Sent to Patient'
                        : 'Pending Final Pharmacist Sign-Off'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handlePharmacistDispatch}
                    data-testid="pharmacist-submit-review-btn"
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Dispatch Review to Patient</span>
                  </button>
                </div>
              </div>
            ) : (
              /* ROLE VIEW 2: PATIENT VIEW */
              <div className="pt-5 space-y-5" data-testid="patient-prescription-panel">
                {!activePrescription.pharmacistReviewed && (
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <RefreshCw className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                          Awaiting Clinical Pharmacist Verification (Stage 2)
                        </h3>
                        <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                          A licensed pharmacist is checking vault stock and bioequivalent coverage before unlocking payment.
                        </p>
                      </div>
                    </div>
                    {!currentUser && (
                      <button
                        type="button"
                        onClick={() => onSwitchRole('pharmacist')}
                        className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Switch to Pharmacist Desk
                      </button>
                    )}
                  </div>
                )}

                {/* Patient Items & Substitution Comparison Cards */}
                <div className="space-y-4">
                  {activePrescription.items.map((item, index) => {
                    const isSubstitution =
                      item.stockStatus === 'out_of_stock_alternative' &&
                      item.selectedAlternativeId !== null;
                    const selectedAlt = item.availableAlternatives.find(
                      (a) => a.id === item.selectedAlternativeId
                    );
                    const priceDiff = selectedAlt
                      ? selectedAlt.totalPriceUsd - item.originalPriceUsd
                      : 0;

                    return (
                      <div
                        key={item.id}
                        className={`p-5 rounded-xl border transition-shadow ${
                          isSubstitution
                            ? item.patientApprovedAlternative
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-500/70'
                              : 'bg-amber-50/60 dark:bg-amber-950/25 border-2 border-amber-500'
                            : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                          <div className="flex items-center gap-2">
                            <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                              Medication #{formatDigits(index + 1)} · Qty: {formatDigits(item.quantity)}
                            </span>
                          </div>

                          <div className="text-xs font-bold">
                            {!isSubstitution ? (
                              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>In Stock & Verified</span>
                              </span>
                            ) : item.patientApprovedAlternative ? (
                              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Substitution Approved</span>
                              </span>
                            ) : (
                              <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" />
                                <span>Action Required: Approve Substitution</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {!isSubstitution ? (
                          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                                {item.prescribedName}
                              </h4>
                              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                                Manufacturer: {item.manufacturer} · Sig: {item.dosageInstruction}
                              </p>
                            </div>
                            <div className="text-left sm:text-right shrink-0">
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                {formatCurrency(item.originalPriceUsd)}
                              </div>
                              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                                Plan Coverage: {formatDigits(item.insuranceSharePercent)}%
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* Highlighted Comparison Card */
                          <div className="pt-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Original Prescribed Drug */}
                              <div className="p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                                <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400 mb-1">
                                  Originally Prescribed (Backordered)
                                </div>
                                <div className="text-sm font-bold text-slate-700 dark:text-slate-300 line-through">
                                  {item.prescribedName}
                                </div>
                                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                                  Brand: {item.manufacturer} · Retail: {formatCurrency(item.originalPriceUsd)}
                                </div>
                              </div>

                              {/* Pharmacist Suggested Alternative */}
                              {selectedAlt && (
                                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700">
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                                      Pharmacist-Recommended Equivalent
                                    </span>
                                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                      {priceDiff < 0
                                        ? `Save ${formatCurrency(Math.abs(priceDiff))}`
                                        : priceDiff > 0
                                        ? `+${formatCurrency(priceDiff)} diff`
                                        : 'Same Price'}
                                    </span>
                                  </div>
                                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                                    {selectedAlt.brandName}
                                  </div>
                                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                                    Maker: {selectedAlt.manufacturer} · Total:{' '}
                                    <strong className="font-extrabold">
                                      {formatCurrency(selectedAlt.totalPriceUsd)}
                                    </strong>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Pharmacist Clinical Note */}
                            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                              <span className="font-bold text-indigo-700 dark:text-indigo-400 mr-1.5">
                                Clinical Note ({activePrescription.pharmacistReviewerName}):
                              </span>
                              {item.pharmacistNote}
                            </div>

                            {/* Patient Approval Toggle */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                              <div className="text-xs text-slate-600 dark:text-slate-400">
                                Confirm substitution consent to unlock checkout:
                              </div>

                              <button
                                type="button"
                                role="switch"
                                aria-checked={item.patientApprovedAlternative}
                                data-testid={`approve-alternative-toggle-${item.id}`}
                                onClick={() =>
                                  onPatientToggleApproveAlternative(
                                    activePrescription.id,
                                    item.id,
                                    !item.patientApprovedAlternative
                                  )
                                }
                                className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-shadow flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                                  item.patientApprovedAlternative
                                    ? 'bg-emerald-700 hover:bg-emerald-800 !text-white shadow-xs'
                                    : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>
                                  {item.patientApprovedAlternative
                                    ? 'Approved (Click to Revoke)'
                                    : 'Approve Suggested Generic'}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Column (4 cols): Financial Summary & Checkout */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
              <div
                className={`text-xs font-bold ${
                  userRole === 'pharmacist'
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {userRole === 'pharmacist'
                  ? 'Benefit Impact & Substitution Savings'
                  : 'Step 4 · Itemized Pharmacy Billing'}
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                {userRole === 'pharmacist'
                  ? 'Clinical Cost & Dispense Audit'
                  : 'Copay Breakdown & Fulfillment'}
              </h3>
            </div>

            {/* Breakdown Table */}
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Original Retail Total:</span>
                <span className="font-bold tabular-nums">{formatCurrency(totals.originalTotal)}</span>
              </div>

              {totals.priceDifference !== 0 && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Generic Substitution Adjustment:</span>
                  <span className="font-bold tabular-nums">
                    {totals.priceDifference < 0
                      ? `-${formatCurrency(Math.abs(totals.priceDifference))}`
                      : `+${formatCurrency(totals.priceDifference)}`}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span>Adjusted Medication Subtotal:</span>
                <span className="font-bold tabular-nums">{formatCurrency(totals.finalTotal)}</span>
              </div>

              <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                <span>Insurance Benefit ({insuranceMeta.label}):</span>
                <span className="font-bold tabular-nums">
                  -{formatCurrency(totals.insuranceCoverage)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Clinical Dispensing & Packaging Fee:</span>
                <span className="font-bold tabular-nums">
                  {formatCurrency(totals.dispensingFee)}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Patient Out-of-Pocket Copay:</span>
                <span className="text-base text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(totals.patientPayable)}
                </span>
              </div>
            </div>

            {/* Role-Isolated Right Action Panel */}
            {userRole === 'pharmacist' ? (
              <div className="space-y-3 pt-1">
                <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs space-y-2">
                  <div className="font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Pharmacist Fulfillment Gate</span>
                  </div>
                  <p className="text-[11px] text-indigo-800 dark:text-indigo-300 leading-relaxed">
                    {activePrescription.isPaid
                      ? 'Patient payment completed. Sealed cold-chain order handed to courier.'
                      : !activePrescription.pharmacistReviewed
                      ? 'Complete clinical stock & generic substitution review on the left, then dispatch to patient.'
                      : paymentUnlocked
                      ? 'Patient approved substitutions and is authorized to pay copay.'
                      : 'Review dispatched — awaiting patient approval for generic alternative(s) before checkout.'}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    Case Verification Checklist
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Pharmacist Sign-Off</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activePrescription.pharmacistReviewed ? 'Signed Off' : 'Pending'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Patient Consent</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activePrescription.isPaid || paymentUnlocked ? 'Approved' : 'Awaiting'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Cold-Chain Dispatch</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {activePrescription.isPaid ? 'Dispatched' : 'Held in Vault'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Payment Gate Status (Patient Only) */}
                {activePrescription.isPaid ? (
                  <div
                    data-testid="order-dispatched-card"
                    className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                      <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>Dispatched via Cold-Chain Courier</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      Sealed with temperature monitoring and handed to courier “{activePrescription.deliveryCourierName ?? 'Marcus Vance'}”.
                    </p>
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums pt-1 border-t border-emerald-200 dark:border-emerald-800/80 flex items-center justify-between">
                      <span>Ref: {activePrescription.paymentReferenceCode}</span>
                      <span>ETA: 35 mins</span>
                    </div>
                  </div>
                ) : !paymentUnlocked ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                    <div className="font-extrabold flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Checkout Locked</span>
                    </div>
                    <p className="leading-relaxed text-[11px] text-amber-800 dark:text-amber-300">
                      {!activePrescription.pharmacistReviewed
                        ? 'Payment unlocks only after clinical pharmacist verification is completed.'
                        : 'Please toggle “Approve Suggested Generic” on the comparison card to authorize checkout.'}
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-bold">
                      All items & substitutions approved. Checkout unlocked.
                    </span>
                  </div>
                )}

                {/* Primary Payment Button (Patient Only) */}
                <button
                  type="button"
                  disabled={!paymentUnlocked}
                  data-testid="unlock-payment-btn"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className={`w-full py-3.5 px-4 rounded-xl text-sm font-extrabold transition-shadow flex items-center justify-center gap-2 ${
                    paymentUnlocked
                      ? 'bg-emerald-700 hover:bg-emerald-800 !text-white shadow-sm cursor-pointer'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {activePrescription.isPaid ? (
                    <>
                      <PackageCheck className="w-4 h-4" />
                      <span>Paid & Out for Delivery</span>
                    </>
                  ) : paymentUnlocked ? (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Proceed to Secure Checkout</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Proceed to Checkout (Locked)</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Sandbox Payment Modal (Patient Only) */}
      {userRole === 'patient' && isPaymentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sandbox-payment-title"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-emerald-600">
                  PCI-Compliant Payment Sandbox
                </div>
                <h3
                  id="sandbox-payment-title"
                  className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5"
                >
                  Complete Copay — ShafaPlus Pharmacy
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                aria-label="Cancel payment"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Total Patient Copay:</span>
              <span className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatCurrency(totals.patientPayable)}
              </span>
            </div>

            <form onSubmit={handleConfirmSandboxPayment} className="space-y-4">
              <div>
                <label
                  htmlFor="pay-card"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Test Card Number (HSA / FSA / Credit)
                </label>
                <input
                  id="pay-card"
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pay-expiry"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Expiration (MM/YY)
                  </label>
                  <input
                    id="pay-expiry"
                    type="text"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pay-cvv2"
                    className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    CVC / CVV
                  </label>
                  <input
                    id="pay-cvv2"
                    type="text"
                    value={cvv2}
                    onChange={(e) => setCvv2(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  data-testid="confirm-sandbox-payment-btn"
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition-colors cursor-pointer"
                >
                  Authorize & Pay {formatCurrency(totals.patientPayable)}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
