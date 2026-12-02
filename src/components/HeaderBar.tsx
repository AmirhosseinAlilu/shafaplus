import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  FileText,
  FlaskConical,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Sun,
  UserCheck,
} from 'lucide-react';
import { ActiveTab, AuthUser, UserRole } from '../types/pharmacy';
import { formatDigits } from '../utils/pharmacyLogic';

interface HeaderBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userRole: UserRole;
  onToggleRole: (role: UserRole) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  pendingPharmacistCount: number;
  pendingPatientApprovalCount: number;
  cartCount: number;
  interactionCount: number;
  currentUser: AuthUser | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  darkMode,
  onToggleDarkMode,
  pendingPharmacistCount,
  pendingPatientApprovalCount,
  cartCount,
  interactionCount,
  currentUser,
  onOpenAuthModal,
  onLogout,
}) => {
  return (
    <div className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      {/* Top Bar Contract: 3 Zones */}
      <header className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Title */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (currentUser) {
              onSelectTab('prescription');
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="flex flex-col">
            <span className="leading-tight">ShafaPlus</span>
            <span className="hidden sm:block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Smart Pharmacy & Telehealth
            </span>
          </div>
        </a>

        {/* Zone 2: Navigation Links (Landing anchors when guest, Workspace tabs when authenticated) */}
        {!currentUser ? (
          <nav
            aria-label="Landing Page Navigation"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-semibold min-w-0"
          >
            <a
              href="#top"
              className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Architecture & Modules
            </a>
            <a
              href="#portals"
              className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Patient & Doctor Portals
            </a>
            <a
              href="#faq"
              className="text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              FAQ
            </a>
          </nav>
        ) : (
          <nav
            aria-label="Primary Workspace Navigation"
            className="hidden md:flex items-center gap-3 lg:gap-5 text-xs lg:text-sm font-semibold min-w-0"
          >
            <button
              type="button"
              onClick={() => onSelectTab('prescription')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'prescription'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>
                {userRole === 'pharmacist'
                  ? 'Pharmacist Review Queue'
                  : 'My Prescriptions'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('consultation')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'consultation'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>
                {userRole === 'pharmacist'
                  ? 'Consult Schedule'
                  : 'Telehealth Booking'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('store')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'store'
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {userRole === 'pharmacist' ? (
                <>
                  <FlaskConical className="w-4 h-4 shrink-0" />
                  <span>Clinical DDIE Checker</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>OTC Store & Interactions</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    ({formatDigits(cartCount)})
                  </span>
                </>
              )}
            </button>
          </nav>
        )}

        {/* Zone 3: User Auth / Profile Pill & Dark Mode */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          {currentUser ? (
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <div
                className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold max-w-[165px] lg:max-w-[215px] xl:max-w-[260px] min-w-0 ${
                  currentUser.role === 'pharmacist'
                    ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                    : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0 ${
                    currentUser.role === 'pharmacist' ? 'bg-indigo-600' : 'bg-emerald-600'
                  }`}
                >
                  {currentUser.role === 'pharmacist' ? (
                    <Stethoscope className="w-3.5 h-3.5" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5" />
                  )}
                </span>
                <div className="text-left min-w-0">
                  <div className="leading-tight font-extrabold truncate">{currentUser.name}</div>
                  <div className="text-[10px] opacity-80 font-normal truncate">
                    {currentUser.role === 'pharmacist'
                      ? `Pharmacist ${
                          currentUser.medicalCouncilCode
                            ? `(${currentUser.medicalCouncilCode})`
                            : ''
                        }`
                      : 'Verified Patient'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-200 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In / Register</span>
            </button>
          )}

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            data-testid="theme-toggle-btn"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar (Authenticated Only) */}
      {currentUser && (
        <nav
          aria-label="Mobile Workspace Navigation"
          className="md:hidden border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto bg-white dark:bg-slate-900"
        >
          <button
            type="button"
            onClick={() => onSelectTab('prescription')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'prescription'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{userRole === 'pharmacist' ? 'Rx Queue' : 'Prescriptions'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('consultation')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'consultation'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{userRole === 'pharmacist' ? 'Schedule' : 'Telehealth'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('store')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'store'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800'
            }`}
          >
            {userRole === 'pharmacist' ? (
              <>
                <FlaskConical className="w-3.5 h-3.5" />
                <span>DDIE Checker</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>OTC ({formatDigits(cartCount)})</span>
              </>
            )}
          </button>
        </nav>
      )}

      {/* Role-Specific Workspace Banner - Shown strictly when authenticated */}
      {currentUser && (
        <div
          className={`border-t transition-colors ${
            currentUser.role === 'pharmacist'
              ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/60'
              : 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/60'
          }`}
        >
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1.5 ${
                  currentUser.role === 'pharmacist'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {currentUser.role === 'pharmacist' ? (
                  <>
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Clinical Pharmacist Portal</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Patient Portal</span>
                  </>
                )}
              </span>

              <span className="text-xs text-slate-600 dark:text-slate-300">
                {currentUser.role === 'pharmacist'
                  ? 'Review incoming e-prescriptions, verify stock availability, and recommend bioequivalent alternatives.'
                  : 'Track your prescriptions, approve suggested substitutions, book telehealth consults, and screen drug safety.'}
              </span>
            </div>

            {/* Right status badges */}
            <div className="flex items-center gap-4 text-xs">
              {currentUser.role === 'pharmacist' && pendingPharmacistCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-bold">
                  {formatDigits(pendingPharmacistCount)} Rx awaiting pharmacist review
                </span>
              )}

              {currentUser.role === 'patient' && pendingPatientApprovalCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                  {formatDigits(pendingPatientApprovalCount)} generic substitution(s) awaiting approval
                </span>
              )}

              {currentUser.role === 'patient' && interactionCount > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectTab('store')}
                  className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>{formatDigits(interactionCount)} active drug interaction alert(s)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
