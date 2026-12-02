import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  UserCheck,
  Zap,
} from 'lucide-react';
import { UserRole } from '../types/pharmacy';

interface LandingPageProps {
  onOpenAuthModal: (mode: 'login' | 'register', role?: UserRole) => void;
  onQuickDemo: (role: UserRole) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenAuthModal,
  onQuickDemo,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  const faqs = [
    {
      q: 'Are PPO, Medicare Advantage, and Aetna e-prescriptions supported on ShafaPlus?',
      a: 'Yes. Patients can submit valid 5-to-6-digit e-prescription tracking codes or upload scanned prescriptions under BlueCross PPO, Medicare Part D, Aetna, or Self-Pay plans. Insurance co-pays and out-of-pocket totals are calculated transparently prior to checkout.',
    },
    {
      q: 'How does the clinical pharmacist therapeutic substitution workflow operate?',
      a: 'If a prescribed brand-name medication is out of stock, a board-certified pharmacist evaluates the order, selects an FDA AB-rated bioequivalent generic alternative, and attaches a clinical rationale note. Checkout remains strictly locked until the patient explicitly reviews and approves the substitution.',
    },
    {
      q: 'How does the real-time Drug-Drug Interaction Engine (DDIE) protect patients?',
      a: 'Whenever supplements or OTC items are added to the cart, the DDIE cross-checks active ingredients pairwise against the patient’s active e-prescription medications (e.g., Warfarin + Aspirin or Ginkgo Biloba) and flags severe or moderate clinical contraindications before order placement.',
    },
    {
      q: 'How are race conditions and double-bookings prevented during telehealth scheduling?',
      a: 'ShafaPlus enforces database-level pessimistic concurrency locking (SELECT ... FOR UPDATE). Clicking an available 15-minute slot acquires an exclusive 5-minute reservation lease. Concurrent attempts by other users automatically receive an HTTP 409 Conflict until confirmation or lease expiry.',
    },
    {
      q: 'How are Patient and Clinical Pharmacist portals isolated?',
      a: 'Role-Based Access Control (RBAC) is strictly enforced server-side via Sanctum tokens and custom role middleware. Furthermore, newly registered pharmacist accounts require administrative license verification before gaining clinical queue access.',
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 py-4 animate-in fade-in duration-500">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-12 lg:p-16 shadow-2xl border border-emerald-800/40">
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs sm:text-sm font-bold backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Next-Generation Smart Online Pharmacy & Clinical Telehealth Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Intelligent E-Prescription Fulfillment, Telehealth & Drug Safety
          </h1>

          <p className="text-base sm:text-xl text-slate-300 font-medium leading-relaxed max-w-3xl mx-auto">
            An end-to-end digital healthcare platform featuring a multi-stage prescription state machine,
            conflict-free consultation scheduling with pessimistic locking, real-time drug-interaction screening,
            and cold-chain pharmacy fulfillment.
          </p>

          {/* Action CTAs */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => onOpenAuthModal('register', 'patient')}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm sm:text-base transition-all shadow-lg hover:shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-5 h-5 text-emerald-100" />
              <span>Patient Sign Up</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAuthModal('register', 'pharmacist')}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm sm:text-base transition-all shadow-lg hover:shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Stethoscope className="w-5 h-5 text-indigo-200" />
              <span>Pharmacist / MD Sign Up</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAuthModal('login')}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm sm:text-base transition-all backdrop-blur-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Trust Indicators */}
          <div className="pt-6 border-t border-slate-700/60 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold text-slate-300">
            <div className="flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>HIPAA-Aligned Access Controls</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Lock className="w-4 h-4 text-indigo-400" />
              <span>Sanctum RBAC & OWASP Headers</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Real-Time DDIE Screening</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Zero Double-Booking Lock</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Portfolio Quick Demo Strip */}
      <section className="p-6 sm:p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 shadow-sm">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-black">
              <Zap className="w-3.5 h-3.5" />
              <span>Interactive Reviewer Access (Zero-Friction Demo)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              Evaluating this portfolio project? Launch a live workspace in 1 click.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Jump directly into the authenticated Patient Portal or the Clinical Pharmacist Workspace with pre-seeded prescriptions, active slot hold timers, and live drug-interaction scenarios.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3.5 w-full lg:w-auto shrink-0 justify-center">
            <button
              type="button"
              onClick={() => onQuickDemo('patient')}
              data-testid="landing-demo-patient"
              className="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <div className="text-left">
                <div className="leading-tight">Launch Patient Demo</div>
                <div className="text-[10px] text-emerald-100 font-normal">Alex Morgan · BlueCross PPO</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onQuickDemo('pharmacist')}
              data-testid="landing-demo-pharmacist"
              className="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4 shrink-0" />
              <div className="text-left">
                <div className="leading-tight">Launch Pharmacist Demo</div>
                <div className="text-[10px] text-indigo-100 font-normal">Dr. Sarah Mitchell, PharmD</div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Core Capabilities & Architecture Grid */}
      <section className="space-y-8" id="capabilities">
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <span className="text-xs font-black tracking-wider text-emerald-600 dark:text-emerald-400 uppercase">
            Clinical & Software Engineering Pillars
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
            Four Core Modules Powering ShafaPlus
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Architected with clean domain separation, transactional safety, and human-in-the-loop clinical verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Feature 1 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Multi-Stage Prescription Pipeline
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Submit e-Rx tracking codes or private prescription scans, review stock status, approve generic substitutions, and unlock atomic checkout.
              </p>
            </div>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Automated PPO / Medicare coverage math</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Strict payment gate until patient consent</span>
              </li>
            </ul>
          </div>

          {/* Feature 2 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <CalendarClock className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Conflict-Free Telehealth Booking
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Schedule 15-minute video or voice consults protected by 5-minute database-level pessimistic locking (`lockForUpdate()`) to prevent race conditions.
              </p>
            </div>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>Live 5-min hold countdown & expiry release</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span>HTTP 409 Conflict guard on concurrent clicks</span>
              </li>
            </ul>
          </div>

          {/* Feature 3 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Drug-Drug Interaction Engine (DDIE)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Continuously cross-checks OTC cart items against active prescriptions to intercept dangerous combinations such as Warfarin + Aspirin or Ginkgo.
              </p>
            </div>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Severe & moderate risk classification</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Pharmacist-authored clinical guidance</span>
              </li>
            </ul>
          </div>

          {/* Feature 4 */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Smart OTC & Supplement Store
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Browse pharmacist-curated vitamins, cardiovascular aids, and OTC medications with cached filtering and mandatory safety acknowledgments.
              </p>
            </div>
            <ul className="text-xs text-slate-500 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Atomic inventory deduction on checkout</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Temperature-controlled courier dispatch</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Two Dedicated Portals Comparison */}
      <section className="space-y-8" id="portals">
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <span className="text-xs font-black tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">
            Strict Role-Based Access Control
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
            Two Strictly Isolated Workspaces
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Authentication binds each session strictly to the user’s verified role—separating patient tracking from clinical pharmacist review queues.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Patient Portal Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-emerald-50 to-white dark:from-slate-900 dark:to-emerald-950/20 border-2 border-emerald-500/30 shadow-md space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Patient Portal
                  </h3>
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                    Designed for patients managing prescriptions & care
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold whitespace-nowrap">
                Role: Patient
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Eliminates waiting-room delays by giving patients real-time visibility into pharmacist verification, insurance savings, generic substitution consent, and delivery dispatch.
            </p>

            <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Submit e-Rx tracking codes or privately encrypted prescription scans</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Compare itemized insurance coverage, generic savings, and copay totals</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Explicitly approve or decline pharmacist-suggested drug substitutions</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Book 15-minute telehealth consultations and screen OTC interactions</span>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuthModal('register', 'patient')}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Create Patient Account</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickDemo('patient')}
                className="py-3 px-4 rounded-xl border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Try Patient Demo
              </button>
            </div>
          </div>

          {/* Pharmacist Portal Card */}
          <div className="p-8 rounded-3xl bg-gradient-to-br from-indigo-50 to-white dark:from-slate-900 dark:to-indigo-950/20 border-2 border-indigo-500/30 shadow-md space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    Clinical Pharmacist Workspace
                  </h3>
                  <span className="text-xs text-indigo-700 dark:text-indigo-400 font-bold">
                    Licensed pharmacists & prescribing clinicians
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 text-xs font-extrabold whitespace-nowrap">
                Role: Pharmacist
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A clinical verification workbench for reviewing incoming prescription queues, flagging stock shortages, proposing bioequivalent generics, and managing consult calendars.
            </p>

            <div className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span>Verify incoming prescriptions item-by-item against live inventory</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span>Recommend AB-rated therapeutic equivalents with clinical notes</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span>Admin verification gate validates pharmacy license numbers before activation</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span>Trigger queued patient status notifications on state transitions</span>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuthModal('register', 'pharmacist')}
                className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Stethoscope className="w-4 h-4" />
                <span>Apply as Pharmacist</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickDemo('pharmacist')}
                className="py-3 px-4 rounded-xl border border-indigo-300 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 font-bold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Try Pharmacist Demo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How It Works: 4-Step Patient Journey */}
      <section className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-10">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-xs font-black tracking-wider text-emerald-600 dark:text-emerald-400 uppercase">
            End-to-End State Machine
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            How ShafaPlus Fulfillment Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Four deterministic states enforce clinical safety from prescription intake to doorstep delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black text-base flex items-center justify-center shadow-md">
              1
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Submit E-Prescription
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Enter your Health ID, insurance plan, and e-Rx tracking code or securely upload a prescription image.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-black text-base flex items-center justify-center shadow-md">
              2
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Pharmacist Verification
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              A licensed pharmacist audits inventory and attaches bioequivalent generic substitutions with clinical notes if needed.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white font-black text-base flex items-center justify-center shadow-md">
              3
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Consent & DDIE Check
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Patients review cost savings, approve proposed substitutions, and receive automated drug-interaction alerts.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white font-black text-base flex items-center justify-center shadow-md">
              4
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Atomic Pay & Dispatch
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Transactional checkout deducts stock atomically under row-level locks and dispatches a cold-chain courier.
            </p>
          </div>
        </div>
      </section>

      {/* 6. Security, Concurrency & Engineering Highlights */}
      <section className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl space-y-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-slate-700/80 pb-6">
          <div className="space-y-2 text-center md:text-left">
            <span className="text-xs font-bold text-emerald-400 uppercase">
              Production Architecture & Security Engineering
            </span>
            <h2 className="text-2xl sm:text-3xl font-black">
              Concurrency-Safe, OWASP-Hardened Full-Stack Design
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              PHP 8.4 + Laravel 12 API
            </div>
            <div className="px-4 py-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-bold">
              React 19 + TypeScript
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-sm">
              <Lock className="w-4 h-4" />
              <span>Pessimistic Concurrency Locking</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Uses database row-level locks (<code className="px-1.5 py-0.5 rounded bg-black/40 text-emerald-300">lockForUpdate()</code>) inside atomic transactions to eliminate race conditions on slot holds and stock deductions.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-indigo-400 font-extrabold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>RBAC + Private Medical Storage</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Sanctum bearer tokens, verified pharmacist onboarding, and private non-public prescription file storage protected by ownership checks.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm">
              <ShieldAlert className="w-4 h-4" />
              <span>OWASP Headers, Backups & Audit Logs</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Enforces CSP/HSTS headers, multi-tier rate limiting, automated SHA-256 checksum backups, and dedicated security event audit trails.
            </p>
          </div>
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section className="space-y-6 max-w-4xl mx-auto" id="faq">
        <div className="text-center space-y-2">
          <span className="text-xs font-black tracking-wider text-emerald-600 dark:text-emerald-400 uppercase">
            Frequently Asked Questions
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Clinical Workflow & Architecture Q&A
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-extrabold text-sm sm:text-base text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <HelpCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{faq.q}</span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Bottom Ready-to-Start CTA */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-8 sm:p-12 text-center space-y-6 shadow-xl">
        <h2 className="text-2xl sm:text-4xl font-black">
          Ready to Explore the Full Platform?
        </h2>
        <p className="text-sm sm:text-base text-emerald-100 max-w-2xl mx-auto">
          Create a dedicated account or launch an instant demo session to test the end-to-end pharmacy and telehealth workflows.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onOpenAuthModal('register', 'patient')}
            className="px-6 py-3.5 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 font-black text-sm sm:text-base transition-all shadow-md cursor-pointer"
          >
            Sign Up as Patient
          </button>
          <button
            type="button"
            onClick={() => onOpenAuthModal('register', 'pharmacist')}
            className="px-6 py-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-black text-sm sm:text-base transition-all shadow-md cursor-pointer"
          >
            Sign Up as Pharmacist
          </button>
          <button
            type="button"
            onClick={() => onOpenAuthModal('login')}
            className="px-6 py-3.5 rounded-xl bg-emerald-800/80 text-white hover:bg-emerald-800 font-bold text-sm sm:text-base transition-all border border-emerald-400/40 cursor-pointer"
          >
            Sign In to Existing Account
          </button>
        </div>
      </section>
    </div>
  );
};
