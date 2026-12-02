import React, { useEffect, useMemo, useState } from 'react';
import {
  ActiveTab,
  AuthUser,
  BookedConsultation,
  CartItem,
  ConsultationSlot,
  InsuranceType,
  ItemStockStatus,
  Prescription,
  UserRole,
} from './types/pharmacy';
import {
  CLINICAL_PHARMACISTS,
  DRUG_INTERACTION_RULES,
  INITIAL_BOOKED_CONSULTATIONS,
  INITIAL_CART_ITEMS,
  INITIAL_CONSULTATION_SLOTS,
  INITIAL_PRESCRIPTIONS,
  OTC_PRODUCTS,
} from './data/mockPharmacyData';
import {
  detectDrugInteractions,
  filterConsultationsForUser,
  filterPrescriptionsForUser,
  formatDigits,
  getSubstitutionItems,
} from './utils/pharmacyLogic';
import { HeaderBar } from './components/HeaderBar';
import { PrescriptionWorkflowModule } from './components/PrescriptionWorkflowModule';
import { ConsultationBookingModule } from './components/ConsultationBookingModule';
import { OtcStoreModule } from './components/OtcStoreModule';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('prescription');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('shafaplus_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    initialMode: 'login' | 'register';
    initialRole: UserRole;
  }>({
    isOpen: false,
    initialMode: 'login',
    initialRole: 'patient',
  });

  const handleOpenAuthModal = (
    mode: 'login' | 'register' = 'login',
    role: UserRole = 'patient'
  ) => {
    setAuthModalState({
      isOpen: true,
      initialMode: mode,
      initialRole: role,
    });
  };

  // Active Role is strictly bound to currentUser role when logged in
  const [userRole, setUserRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem('shafaplus_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.role || 'patient';
      }
    } catch {
      // ignore
    }
    return 'patient';
  });

  // Module A: Prescriptions State
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(INITIAL_PRESCRIPTIONS);
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<string>(
    INITIAL_PRESCRIPTIONS[0].id
  );

  // Module B: Consultation Slots & 5-Minute Hold Timer
  const [slots, setSlots] = useState<ConsultationSlot[]>(INITIAL_CONSULTATION_SLOTS);
  const [heldSlotId, setHeldSlotId] = useState<string | null>(null);
  const [heldSlotRemainingSec, setHeldSlotRemainingSec] = useState<number>(0);
  const [bookedConsultations, setBookedConsultations] = useState<BookedConsultation[]>(
    INITIAL_BOOKED_CONSULTATIONS
  );

  // Module C: OTC Store Cart (default preset only for Alex Morgan demo patient)
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    currentUser?.email === 'patient@shafaplus.ir' ? INITIAL_CART_ITEMS : []
  );

  const resetPortalSessionData = (forUser?: AuthUser | null) => {
    setPrescriptions(INITIAL_PRESCRIPTIONS);
    setSelectedPrescriptionId(INITIAL_PRESCRIPTIONS[0].id);
    setSlots(INITIAL_CONSULTATION_SLOTS);
    setHeldSlotId(null);
    setHeldSlotRemainingSec(0);
    setBookedConsultations(INITIAL_BOOKED_CONSULTATIONS);
    setCartItems(
      forUser?.email === 'patient@shafaplus.ir' ? INITIAL_CART_ITEMS : []
    );
  };

  const clearLocalAuthStorage = () => {
    try {
      localStorage.removeItem('shafaplus_user');
      localStorage.removeItem('shafaplus_token');
    } catch {
      // ignore
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    if (currentUser) {
      setUserRole(currentUser.role);
    }
  }, [currentUser]);

  // Verify persisted session token & authoritative server role on initial mount
  useEffect(() => {
    const token = currentUser?.token;
    if (!currentUser || !token) return;

    if (token.startsWith('demo-')) {
      const forcedRole: UserRole = token === 'demo-pharmacist-token' ? 'pharmacist' : 'patient';
      if (currentUser.role !== forcedRole) {
        const sanitized: AuthUser = { ...currentUser, role: forcedRole, panel: forcedRole };
        setCurrentUser(sanitized);
        setUserRole(forcedRole);
      }
      return;
    }

    let cancelled = false;
    fetch('http://127.0.0.1:8000/api/v1/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401 || res.status === 403) {
          setCurrentUser(null);
          setUserRole('patient');
          clearLocalAuthStorage();
          resetPortalSessionData(null);
          return;
        }
        if (!res.ok) return;
        const json = await res.json();
        if (!json?.data || cancelled) return;
        const serverUser: AuthUser = {
          id: json.data.id,
          name: json.data.name,
          email: json.data.email,
          role: json.data.role,
          panel: json.data.role === 'pharmacist' ? 'pharmacist' : 'patient',
          nationalId: json.data.national_id,
          phoneNumber: json.data.phone_number,
          medicalCouncilCode: json.data.medical_council_code,
          medicalCenterName: json.data.medical_center_name,
          insuranceType: json.data.insurance_type,
          token,
        };
        setCurrentUser(serverUser);
        setUserRole(serverUser.role);
        try {
          localStorage.setItem('shafaplus_user', JSON.stringify(serverUser));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Keep current session silently if API server is temporarily unreachable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = (user: AuthUser) => {
    resetPortalSessionData(user);
    setCurrentUser(user);
    setUserRole(user.role);
    setActiveTab('prescription');
    try {
      localStorage.setItem('shafaplus_user', JSON.stringify(user));
      if (user.token) {
        localStorage.setItem('shafaplus_token', user.token);
      }
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleQuickDemo = async (role: UserRole) => {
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
        handleLoginSuccess(userData);
        return;
      }
    } catch {
      // Fallback when backend API is offline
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
    handleLoginSuccess(fallbackUser);
  };

  const handleLogout = () => {
    const token =
      currentUser?.token ||
      (() => {
        try {
          return localStorage.getItem('shafaplus_token');
        } catch {
          return null;
        }
      })();

    if (token && !token.startsWith('demo-')) {
      fetch('http://127.0.0.1:8000/api/v1/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }).catch(() => {});
    }

    setCurrentUser(null);
    setUserRole('patient');
    setActiveTab('prescription');
    clearLocalAuthStorage();
    resetPortalSessionData(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Sync Dark Mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // 1-Second Interval Timer for Consultation Slot Holds
  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeldSlotRemainingSec((prev) => {
        if (prev <= 1) {
          setHeldSlotId(null);
          return 0;
        }
        return prev - 1;
      });

      setSlots((prevSlots) =>
        prevSlots.map((slot) => {
          if (
            slot.status === 'locked_other' &&
            typeof slot.otherUserLockRemainingSec === 'number'
          ) {
            const nextSec = slot.otherUserLockRemainingSec - 1;
            if (nextSec <= 0) {
              return { ...slot, status: 'available', otherUserLockRemainingSec: undefined };
            }
            return { ...slot, otherUserLockRemainingSec: nextSec };
          }
          return slot;
        })
      );
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const visiblePrescriptions = useMemo(
    () => filterPrescriptionsForUser(prescriptions, currentUser),
    [prescriptions, currentUser]
  );

  const visibleConsultations = useMemo(
    () => filterConsultationsForUser(bookedConsultations, currentUser),
    [bookedConsultations, currentUser]
  );

  const activePrescription = useMemo(
    () =>
      visiblePrescriptions.find((p) => p.id === selectedPrescriptionId) ??
      visiblePrescriptions[0] ??
      null,
    [visiblePrescriptions, selectedPrescriptionId]
  );

  const pendingPharmacistCount = useMemo(
    () => visiblePrescriptions.filter((p) => !p.pharmacistReviewed && !p.isPaid).length,
    [visiblePrescriptions]
  );

  const pendingPatientApprovalCount = useMemo(
    () =>
      visiblePrescriptions.reduce((acc, rx) => {
        if (!rx.pharmacistReviewed || rx.isPaid) return acc;
        const unapproved = getSubstitutionItems(rx).filter(
          (i) => !i.patientApprovedAlternative
        ).length;
        return acc + unapproved;
      }, 0),
    [visiblePrescriptions]
  );

  const totalCartQuantity = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const detectedInteractions = useMemo(
    () =>
      detectDrugInteractions(
        cartItems,
        activePrescription?.items ?? [],
        OTC_PRODUCTS,
        DRUG_INTERACTION_RULES
      ),
    [cartItems, activePrescription]
  );

  // Module A Handlers
  const handleSubmitNewPrescription = (data: {
    patientName: string;
    nationalId: string;
    insuranceType: InsuranceType;
    trackingCode: string;
    uploadedImageName?: string;
  }) => {
    if (!currentUser || currentUser.role !== 'patient') return;
    const newId = `rx-${Date.now()}`;
    const tracking = formatDigits(data.trackingCode);
    const newPrescription: Prescription = {
      id: newId,
      prescriptionNumber: `RX-2026-${tracking}`,
      patientName: data.patientName || currentUser.name,
      patientEmail: currentUser.email,
      nationalId: formatDigits(data.nationalId),
      patientPhone: currentUser.phoneNumber || '+1 (415) 555-0192',
      insuranceType: data.insuranceType,
      trackingCode: tracking,
      prescribingDoctor: 'Dr. Nathan Hale, MD (Internal Medicine)',
      doctorSpecialty: 'Internal Medicine & Gastroenterology',
      createdAtLabel: 'Just now — E-Rx Intake',
      pharmacistReviewed: false,
      pharmacistReviewerName: 'In Clinical Pharmacist Queue',
      isPaid: false,
      uploadedImageName: data.uploadedImageName,
      items: [
        {
          id: `${newId}-item-1`,
          drugCode: 'NDC-0591-3204',
          prescribedName: 'Protonix 40mg Delayed-Release Tablets (Brand Pantoprazole)',
          genericCode: 'pantoprazole',
          manufacturer: 'Pfizer / Wyeth',
          dosageInstruction: 'Take 1 tablet every morning 30 minutes before breakfast',
          quantity: 30,
          originalPriceUsd: 98.00,
          insuranceSharePercent: 30,
          stockStatus: 'out_of_stock_alternative',
          availableAlternatives: [
            {
              id: 'alt-panto-teva',
              brandName: 'Pantoprazole Sodium 40mg DR (FDA Generic)',
              genericName: 'Pantoprazole 40mg Teva',
              manufacturer: 'Teva Pharmaceuticals',
              dosage: '40mg — 30 Tablets',
              unitPriceUsd: 0.65,
              totalPriceUsd: 19.50,
              clinicalEquivalenceNote: 'FDA AB-rated bioequivalent acid suppression with 70% PPO tier coverage.',
            },
            {
              id: 'alt-panto-camber',
              brandName: 'Pantoprazole 40mg Enteric-Coated (Camber)',
              genericName: 'Pantoprazole 40mg Camber',
              manufacturer: 'Camber Pharma',
              dosage: '40mg — 30 Tablets',
              unitPriceUsd: 0.55,
              totalPriceUsd: 16.50,
              clinicalEquivalenceNote: 'Standard USP enteric-coated pellets for uniform duodenal release.',
            },
          ],
          selectedAlternativeId: 'alt-panto-teva',
          pharmacistNote:
            'Brand Protonix 40mg is out of stock; bioequivalent generic Pantoprazole 40mg recommended with equivalent efficacy and $78.50 lower cost.',
          patientApprovedAlternative: false,
        },
        {
          id: `${newId}-item-2`,
          drugCode: 'NDC-0056-0172',
          prescribedName: 'Warfarin Sodium 5mg Tablets',
          genericCode: 'warfarin',
          manufacturer: 'Taro Pharmaceuticals',
          dosageInstruction: 'Take 1 tablet each evening per INR monitoring plan',
          quantity: 30,
          originalPriceUsd: 24.50,
          insuranceSharePercent: 70,
          stockStatus: 'available',
          availableAlternatives: [],
          selectedAlternativeId: null,
          pharmacistNote: 'In stock and verified ready for dispensing.',
          patientApprovedAlternative: true,
        },
      ],
    };

    setPrescriptions((prev) => [newPrescription, ...prev]);
    setSelectedPrescriptionId(newId);
  };

  const handlePharmacistUpdateItem = (
    prescriptionId: string,
    itemId: string,
    updates: {
      stockStatus?: ItemStockStatus;
      selectedAlternativeId?: string | null;
      pharmacistNote?: string;
    }
  ) => {
    if (currentUser?.role !== 'pharmacist') return;
    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;
        return {
          ...rx,
          items: rx.items.map((item) => {
            if (item.id !== itemId) return item;
            const nextStatus = updates.stockStatus ?? item.stockStatus;
            return {
              ...item,
              ...updates,
              stockStatus: nextStatus,
              patientApprovedAlternative: nextStatus === 'available' ? true : false,
            };
          }),
        };
      })
    );
  };

  const handlePharmacistSubmitReview = (prescriptionId: string) => {
    if (!currentUser || currentUser.role !== 'pharmacist') return;
    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;
        return {
          ...rx,
          pharmacistReviewed: true,
          pharmacistReviewerName: `${currentUser.name} (${currentUser.medicalCouncilCode || 'Clinical Pharmacist'})`,
        };
      })
    );
  };

  const handlePatientToggleApproveAlternative = (
    prescriptionId: string,
    itemId: string,
    approved: boolean
  ) => {
    if (currentUser?.role !== 'patient') return;
    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;
        return {
          ...rx,
          items: rx.items.map((item) =>
            item.id === itemId
              ? { ...item, patientApprovedAlternative: approved }
              : item
          ),
        };
      })
    );
  };

  const handleCompletePayment = (prescriptionId: string, refCode: string) => {
    if (currentUser?.role !== 'patient') return;
    setPrescriptions((prev) =>
      prev.map((rx) => {
        if (rx.id !== prescriptionId) return rx;
        return {
          ...rx,
          isPaid: true,
          paymentReferenceCode: refCode,
          deliveryCourierName: 'Marcus Vance (Cold-Chain Medical Courier)',
          deliveryEtaMinutes: 35,
        };
      })
    );
  };

  // Module B Handlers
  const handleSelectSlot = (slotId: string) => {
    if (currentUser?.role !== 'patient') return;
    setHeldSlotId(slotId);
    setHeldSlotRemainingSec(300);
  };

  const handleReleaseHeldSlot = () => {
    setHeldSlotId(null);
    setHeldSlotRemainingSec(0);
  };

  const handleConfirmConsultationBooking = (data: {
    slotId: string;
    consultationType: 'video' | 'voice';
    patientTopic: string;
    currentMedicationsNote: string;
  }) => {
    if (!currentUser || currentUser.role !== 'patient') return;
    const targetSlot = slots.find((s) => s.id === data.slotId);
    if (!targetSlot) return;

    const pharmacist =
      CLINICAL_PHARMACISTS.find((p) => p.id === targetSlot.pharmacistId) ??
      CLINICAL_PHARMACISTS[0];

    setSlots((prev) =>
      prev.map((s) => (s.id === data.slotId ? { ...s, status: 'booked' } : s))
    );

    const newBooking: BookedConsultation = {
      id: `book-${Date.now()}`,
      bookingCode: `CNS-${formatDigits(Math.floor(1000 + Math.random() * 9000))}`,
      pharmacistId: pharmacist.id,
      pharmacistName: pharmacist.fullName,
      patientName: currentUser.name,
      patientEmail: currentUser.email,
      dayLabel: targetSlot.dayLabel,
      dateLabel: targetSlot.dateLabel,
      startTime: targetSlot.startTime,
      endTime: targetSlot.endTime,
      consultationType: data.consultationType,
      patientTopic: data.patientTopic,
      currentMedicationsNote: data.currentMedicationsNote,
      createdAtLabel: 'Confirmed just now',
    };

    setBookedConsultations((prev) => [newBooking, ...prev]);
    setHeldSlotId(null);
    setHeldSlotRemainingSec(0);
  };

  // Module C Handlers
  const handleAddToCart = (productId: string) => {
    setCartItems((prev) => {
      const existing = prev.find((c) => c.productId === productId);
      if (existing) {
        return prev.map((c) =>
          c.productId === productId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((c) =>
          c.productId === productId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((c) => c.productId !== productId));
  };

  const handleLoadInteractionDemoPreset = () => {
    setCartItems(INITIAL_CART_ITEMS);
  };

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
    >
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        userRole={currentUser?.role ?? userRole}
        onToggleRole={setUserRole}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        pendingPharmacistCount={pendingPharmacistCount}
        pendingPatientApprovalCount={pendingPatientApprovalCount}
        cartCount={totalCartQuantity}
        interactionCount={detectedInteractions.length}
        currentUser={currentUser}
        onOpenAuthModal={() => handleOpenAuthModal('login')}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!currentUser ? (
          <LandingPage
            onOpenAuthModal={handleOpenAuthModal}
            onQuickDemo={handleQuickDemo}
          />
        ) : (
          <>
            {activeTab === 'prescription' && (
              <PrescriptionWorkflowModule
                prescriptions={visiblePrescriptions}
                selectedPrescriptionId={activePrescription?.id ?? ''}
                onSelectPrescription={setSelectedPrescriptionId}
                userRole={currentUser.role}
                onSwitchRole={setUserRole}
                currentUser={currentUser}
                onSubmitNewPrescription={handleSubmitNewPrescription}
                onPharmacistUpdateItem={handlePharmacistUpdateItem}
                onPharmacistSubmitReview={handlePharmacistSubmitReview}
                onPatientToggleApproveAlternative={handlePatientToggleApproveAlternative}
                onCompletePayment={handleCompletePayment}
              />
            )}

            {activeTab === 'consultation' && (
              <ConsultationBookingModule
                userRole={currentUser.role}
                currentUser={currentUser}
                pharmacists={CLINICAL_PHARMACISTS}
                slots={slots}
                heldSlotId={heldSlotId}
                heldSlotRemainingSec={heldSlotRemainingSec}
                bookedConsultations={visibleConsultations}
                onSelectSlot={handleSelectSlot}
                onReleaseHeldSlot={handleReleaseHeldSlot}
                onConfirmConsultationBooking={handleConfirmConsultationBooking}
              />
            )}

            {activeTab === 'store' && (
              <OtcStoreModule
                userRole={currentUser.role}
                prescriptions={visiblePrescriptions}
                products={OTC_PRODUCTS}
                cartItems={cartItems}
                activePrescriptionItems={activePrescription?.items ?? []}
                detectedInteractions={detectedInteractions}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveFromCart={handleRemoveFromCart}
                onLoadInteractionDemoPreset={handleLoadInteractionDemoPreset}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-5 mt-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div>
            ShafaPlus Smart Pharmacy & Telehealth Platform — Licensed Digital Health Fulfillment & Clinical Decision Support
          </div>
          <div className="flex items-center gap-4">
            {!currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenAuthModal('login')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  Sign In
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleOpenAuthModal('register', 'patient')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  Patient Sign Up
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleOpenAuthModal('register', 'pharmacist')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  Pharmacist Sign Up
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectTab('prescription')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  {currentUser.role === 'pharmacist' ? 'Pharmacist Queue' : 'My Prescriptions'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleSelectTab('consultation')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  {currentUser.role === 'pharmacist' ? 'Consult Schedule' : 'Telehealth Booking'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleSelectTab('store')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer"
                >
                  {currentUser.role === 'pharmacist' ? 'Clinical DDIE Checker' : 'OTC & Interaction Checker'}
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.initialMode}
        initialRole={authModalState.initialRole}
        onClose={() => setAuthModalState((prev) => ({ ...prev, isOpen: false }))}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
