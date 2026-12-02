import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building,
  CheckCircle2,
  FileCheck,
  Lock,
  Mail,
  Phone,
  Shield,
  Sparkles,
  Stethoscope,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { AuthUser, InsuranceType, UserRole } from '../types/pharmacy';
import { extractApiErrorMessage } from '../utils/pharmacyLogic';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser) => void;
  initialMode?: 'login' | 'register';
  initialRole?: UserRole;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialMode = 'login',
  initialRole = 'patient',
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  React.useEffect(() => {
    if (isOpen) {
      if (initialMode) setMode(initialMode);
      if (initialRole) setSelectedRole(initialRole);
      setErrorMessage(null);
      setSuccessMessage(null);
    } else {
      setPassword('');
      setPasswordConfirmation('');
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen, initialMode, initialRole]);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [name, setName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [medicalCouncilCode, setMedicalCouncilCode] = useState('');
  const [medicalCenterName, setMedicalCenterName] = useState('');
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('ppo');

  if (!isOpen) return null;

  const handleDemoSwitch = async (role: UserRole) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/v1/auth/demo-switch/${role}`);
      if (res.ok) {
        const json = await res.json();
        const userData: AuthUser = {
          id: json.data.user.id,
          name: json.data.user.name,
          email: json.data.user.email,
          role: json.data.user.role,
          panel: json.data.panel || role,
          nationalId: json.data.user.national_id,
          phoneNumber: json.data.user.phone_number,
          medicalCouncilCode: json.data.user.medical_council_code,
          token: json.data.token,
        };
        onLoginSuccess(userData);
        onClose();
        return;
      }
    } catch {
      // Fallback local demo user when backend is offline or running on a different origin
    }

    const fallbackUser: AuthUser =
      role === 'pharmacist'
        ? {
            id: 2,
            name: 'Dr. Sarah Mitchell, PharmD',
            email: 'pharmacist@shafaplus.ir',
            role: 'pharmacist',
            panel: 'pharmacist',
            nationalId: '0087654321',
            medicalCouncilCode: 'RPh-29481',
            medicalCenterName: 'ShafaPlus Central Clinical Pharmacy',
            token: 'demo-pharmacist-token',
          }
        : {
            id: 1,
            name: 'Alex Morgan',
            email: 'patient@shafaplus.ir',
            role: 'patient',
            panel: 'patient',
            nationalId: '0012345678',
            phoneNumber: '+1 (415) 555-0192',
            insuranceType: 'ppo',
            token: 'demo-patient-token',
          };

    onLoginSuccess(fallbackUser);
    onClose();
    setIsLoading(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email || !password) {
      setErrorMessage('Please enter both your email address and password.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('http://127.0.0.1:8000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(json, 'Invalid email or password.'));
      }

      const userData: AuthUser = {
        id: json.data.user.id,
        name: json.data.user.name,
        email: json.data.user.email,
        role: json.data.user.role,
        panel: json.data.panel,
        nationalId: json.data.user.national_id,
        phoneNumber: json.data.user.phone_number,
        medicalCouncilCode: json.data.user.medical_council_code,
        token: json.data.token,
      };

      setPassword('');
      onLoginSuccess(userData);
      onClose();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unable to reach authentication service.';
      setErrorMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!name || !email || !password || !nationalId || !phoneNumber) {
      setErrorMessage('Please complete all required registration fields.');
      setIsLoading(false);
      return;
    }

    if (password !== passwordConfirmation) {
      setErrorMessage('Password and confirmation do not match.');
      setIsLoading(false);
      return;
    }

    if (selectedRole === 'pharmacist' && !medicalCouncilCode) {
      setErrorMessage('Pharmacy License / NPI number is required for clinical practitioners.');
      setIsLoading(false);
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        name,
        email,
        role: selectedRole,
        password,
        password_confirmation: passwordConfirmation,
        national_id: nationalId,
        phone_number: phoneNumber,
      };

      if (selectedRole === 'pharmacist') {
        payload.medical_council_code = medicalCouncilCode;
        payload.medical_center_name = medicalCenterName;
      } else {
        payload.insurance_type = insuranceType === 'self_pay' ? 'none' : insuranceType;
      }

      const res = await fetch('http://127.0.0.1:8000/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(extractApiErrorMessage(json, 'Registration validation failed.'));
      }

      if (json.data.requires_verification || !json.data.token) {
        setSuccessMessage(
          json.message ||
            'Application received. Pharmacist accounts require license verification by an administrator before portal access is activated.'
        );
        setPassword('');
        setPasswordConfirmation('');
        setMode('login');
        return;
      }

      const userData: AuthUser = {
        id: json.data.user.id,
        name: json.data.user.name,
        email: json.data.user.email,
        role: json.data.user.role,
        panel: json.data.panel,
        nationalId: json.data.user.national_id,
        phoneNumber: json.data.user.phone_number,
        medicalCouncilCode: json.data.user.medical_council_code,
        token: json.data.token,
      };

      setPassword('');
      setPasswordConfirmation('');
      onLoginSuccess(userData);
      onClose();
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Registration error.';
      setErrorMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email) {
      setErrorMessage('Please enter your registered email address.');
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch('http://127.0.0.1:8000/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Unable to process password reset request.');
      }

      setSuccessMessage(
        json.message || 'If that email matches an account, reset instructions have been dispatched.'
      );
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unable to connect to authentication server.';
      setErrorMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800"
        dir="ltr"
      >
        {/* Header Strip */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                ShafaPlus Identity & Access
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Role-isolated Patient & Clinical Pharmacist authentication
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher (Login vs Register) */}
        <div className="px-6 pt-4">
          <div role="tablist" className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/60">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login' || mode === 'forgot'}
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
              }}
              className={`py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                mode === 'login' || mode === 'forgot'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`py-2 text-xs font-extrabold rounded-xl transition-all cursor-pointer ${
                mode === 'register'
                  ? selectedRole === 'pharmacist'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account (Patient / MD)
            </button>
          </div>
        </div>

        {/* Success Alert Box */}
        {successMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="p-6">
          {mode === 'forgot' ? (
            /* Forgot Password Form */
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Enter your registered account email address and we will issue a single-use cryptographic reset token.
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <span>{isLoading ? 'Sending...' : 'Send Reset Instructions'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-emerald-600 cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          ) : mode === 'login' ? (
            /* Login Form */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="text-[11px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <span>{isLoading ? 'Authenticating...' : 'Sign In to Workspace'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Fast 1-Click Demo Logins */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 text-center mb-2.5 flex items-center justify-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Instant 1-Click Portfolio Demo Access:</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDemoSwitch('patient')}
                    className="py-2.5 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Demo Patient</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoSwitch('pharmacist')}
                    className="py-2.5 px-3 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100/60 dark:hover:bg-indigo-900/40 text-indigo-800 dark:text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Demo Pharmacist</span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* Registration Form with Dynamic Role Selection */
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Select Account Role
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('patient')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      selectedRole === 'patient'
                        ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 shadow-xs ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="p-2 rounded-xl bg-white dark:bg-slate-900 text-emerald-600 shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold">Patient</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">E-Rx & Telehealth</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('pharmacist')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      selectedRole === 'pharmacist'
                        ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100 shadow-xs ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span className="p-2 rounded-xl bg-white dark:bg-slate-900 text-indigo-600 shrink-0">
                      <Stethoscope className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold">Pharmacist / MD</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Clinical Review</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Name Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {selectedRole === 'pharmacist' ? 'Full Name & Credentials (e.g., PharmD)' : 'Full Legal Name'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={selectedRole === 'pharmacist' ? 'Dr. Sarah Mitchell, PharmD' : 'Alex Morgan'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Doctor Specific: Medical License Code */}
              {selectedRole === 'pharmacist' && (
                <div className="p-3 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200 mb-1">
                      Pharmacy License / NPI Number (Required) *
                    </label>
                    <div className="relative">
                      <FileCheck className="w-4 h-4 text-indigo-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={medicalCouncilCode}
                        onChange={(e) => setMedicalCouncilCode(e.target.value)}
                        placeholder="e.g., RPh-29481"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-indigo-950 dark:text-indigo-200 mb-1">
                      Pharmacy or Medical Center Name
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-indigo-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={medicalCenterName}
                        onChange={(e) => setMedicalCenterName(e.target.value)}
                        placeholder="ShafaPlus Clinical Pharmacy"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Health ID & Phone */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    National / Health ID
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="0012345678"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+1 415 555 0192"
                      className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Patient Specific: Insurance */}
              {selectedRole === 'patient' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Primary Health Insurance Plan
                  </label>
                  <select
                    value={insuranceType}
                    onChange={(e) => setInsuranceType(e.target.value as InsuranceType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="ppo">BlueCross BlueShield PPO</option>
                    <option value="medicare">Medicare Advantage Part D</option>
                    <option value="aetna">Aetna Premier Health</option>
                    <option value="self_pay">Self-Pay (Uninsured)</option>
                  </select>
                </div>
              )}

              {/* Email & Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Password (8+ chars, A-Z, 0-9)
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-3 mt-2 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50 ${
                  selectedRole === 'pharmacist'
                    ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                }`}
              >
                <span>
                  {isLoading
                    ? 'Submitting...'
                    : selectedRole === 'pharmacist'
                    ? 'Submit Pharmacist Application'
                    : 'Create Account & Enter Portal'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
