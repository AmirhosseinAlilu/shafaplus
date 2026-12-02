import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Timer,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import {
  AuthUser,
  BookedConsultation,
  ConsultationSlot,
  PharmacistDoctor,
  UserRole,
} from '../types/pharmacy';
import { CONSULTATION_DAYS } from '../data/mockPharmacyData';
import {
  canSelectTimeSlot,
  formatCountdown,
  formatCurrency,
  formatDigits,
} from '../utils/pharmacyLogic';

interface ConsultationBookingModuleProps {
  userRole: UserRole;
  currentUser?: AuthUser | null;
  pharmacists: PharmacistDoctor[];
  slots: ConsultationSlot[];
  heldSlotId: string | null;
  heldSlotRemainingSec: number;
  bookedConsultations: BookedConsultation[];
  onSelectSlot: (slotId: string) => void;
  onReleaseHeldSlot: () => void;
  onConfirmConsultationBooking: (data: {
    slotId: string;
    consultationType: 'video' | 'voice';
    patientTopic: string;
    currentMedicationsNote: string;
  }) => void;
}

export const ConsultationBookingModule: React.FC<ConsultationBookingModuleProps> = ({
  userRole,
  currentUser,
  pharmacists,
  slots,
  heldSlotId,
  heldSlotRemainingSec,
  bookedConsultations,
  onSelectSlot,
  onReleaseHeldSlot,
  onConfirmConsultationBooking,
}) => {
  const [selectedPharmacistId, setSelectedPharmacistId] = useState<string>(
    pharmacists[0]?.id ?? 'pharm-1'
  );
  const [selectedDayKey, setSelectedDayKey] = useState<string>('mon');
  const [consultationType, setConsultationType] = useState<'video' | 'voice'>('video');
  const [patientTopic, setPatientTopic] = useState<string>(
    'Review drug-supplement interactions & Warfarin timing'
  );
  const [currentMedicationsNote, setCurrentMedicationsNote] = useState<string>(
    'Warfarin 5mg, Atorvastatin 20mg, Omeprazole 20mg'
  );
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'warning';
    message: string;
  } | null>(null);
  const [completedConsultIds, setCompletedConsultIds] = useState<string[]>([]);

  const activePharmacist =
    pharmacists.find((p) => p.id === selectedPharmacistId) ?? pharmacists[0];

  if (userRole === 'pharmacist') {
    const doctorProfile =
      pharmacists.find((p) =>
        currentUser?.name
          ? p.fullName.toLowerCase().includes(currentUser.name.split(' ')[1]?.toLowerCase() || 'mitchell')
          : true
      ) ?? pharmacists[0];

    const doctorSlots = slots.filter(
      (s) => s.pharmacistId === doctorProfile.id && s.dayKey === selectedDayKey
    );

    return (
      <div className="space-y-6" data-testid="pharmacist-schedule-module">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 flex items-center gap-2 mb-1">
                <Stethoscope className="w-4 h-4" />
                <span>Clinical Pharmacist Telehealth Workbench · Pessimistic Slot Control</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                Pharmacist Consult Schedule & Patient Telehealth Queue
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                <span>Open Shift Slot</span>
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded bg-amber-500 inline-block" />
                <span>Patient Checkout Hold (5m Lock)</span>
              </span>
              <span className="flex items-center gap-1.5 font-semibold">
                <span className="w-3 h-3 rounded bg-indigo-600 inline-block" />
                <span>Confirmed Patient Consult</span>
              </span>
            </div>
          </div>
        </section>

        {feedbackBanner && (
          <div
            role="status"
            className="rounded-xl p-4 border bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-950 dark:text-indigo-100 flex items-center justify-between gap-4 text-xs sm:text-sm font-semibold"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />
              <span>{feedbackBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Doctor's Shift Matrix (8 cols) */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-indigo-600 shrink-0" />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    My Shift Availability — {currentUser?.name || doctorProfile.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {doctorProfile.specialtyTitle} · {currentUser?.medicalCouncilCode || doctorProfile.medicalCouncilCode}
                  </p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Pharmacist Schedule Days"
                className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl"
              >
                {CONSULTATION_DAYS.map((day) => (
                  <button
                    key={day.key}
                    type="button"
                    role="tab"
                    aria-selected={selectedDayKey === day.key}
                    onClick={() => setSelectedDayKey(day.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedDayKey === day.key
                        ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{day.label}</span>
                    <span className="ml-1 text-[11px] opacity-80 tabular-nums">
                      ({day.dateLabel.replace(', 2026', '')})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {doctorSlots.map((slot) => {
                const isBooked = slot.status === 'booked';
                const isHeld = slot.status === 'locked_other' || slot.id === heldSlotId;

                return (
                  <div
                    key={slot.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      isBooked
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-100'
                        : isHeld
                        ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-sm font-extrabold tabular-nums">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>
                          {slot.startTime} – {slot.endTime}
                        </span>
                      </div>
                      {isBooked && (
                        <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-extrabold">
                          Assigned
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold pt-2 border-t border-current/10">
                      {isBooked ? (
                        <span className="flex items-center gap-1 text-indigo-800 dark:text-indigo-300">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Booked Patient Telehealth</span>
                        </span>
                      ) : isHeld ? (
                        <span className="flex items-center gap-1 text-amber-800 dark:text-amber-300 tabular-nums">
                          <Timer className="w-3.5 h-3.5" />
                          <span>
                            Patient Hold ({formatCountdown(slot.otherUserLockRemainingSec ?? 120)})
                          </span>
                        </span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Open in Patient Booking Grid
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned Patient Appointments Queue (4 cols) */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400">
                  Upcoming Clinical Consultations
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                  Patient Queue ({formatDigits(bookedConsultations.length)})
                </h3>
              </div>

              {bookedConsultations.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No upcoming telehealth consultations assigned to your shift.
                </div>
              ) : (
                <div className="space-y-3">
                  {bookedConsultations.map((booking) => {
                    const isCompleted = completedConsultIds.includes(booking.id);
                    return (
                      <div
                        key={booking.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            Patient: {booking.patientName || 'Clinic Patient'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 font-bold tabular-nums">
                            {booking.bookingCode}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                          <span>
                            {booking.dayLabel}, {booking.dateLabel} · {booking.startTime}–{booking.endTime}
                          </span>
                          <span className="font-bold flex items-center gap-1">
                            {booking.consultationType === 'video' ? (
                              <>
                                <Video className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Video</span>
                              </>
                            ) : (
                              <>
                                <PhoneCall className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Audio</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
                          <div>
                            <strong>Clinical Topic:</strong> {booking.patientTopic}
                          </div>
                          <div className="mt-1 text-slate-500 dark:text-slate-400">
                            <strong>Current Regimen:</strong> {booking.currentMedicationsNote}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (!isCompleted) {
                              setCompletedConsultIds((prev) => [...prev, booking.id]);
                              setFeedbackBanner({
                                type: 'success',
                                message: `Telehealth consult ${booking.bookingCode} (${booking.patientName || 'Patient'}) marked as clinically reviewed & documented.`,
                              });
                            }
                          }}
                          disabled={isCompleted}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 ${
                            isCompleted
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 cursor-default'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {isCompleted ? 'Clinical Consult Documented' : 'Launch Session & Sign Off'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const filteredSlots = slots.filter(
    (s) => s.pharmacistId === activePharmacist.id && s.dayKey === selectedDayKey
  );

  const currentlyHeldSlot = slots.find((s) => s.id === heldSlotId) ?? null;

  const handleSlotClick = (slot: ConsultationSlot) => {
    const check = canSelectTimeSlot(slot, heldSlotId);
    if (!check.allowed) {
      setFeedbackBanner({
        type: 'warning',
        message: check.reason ?? 'This time slot cannot be selected.',
      });
      return;
    }

    onSelectSlot(slot.id);
    setFeedbackBanner({
      type: 'success',
      message:
        check.reason ??
        `Time slot ${slot.startTime}–${slot.endTime} is exclusively locked for you for 5 minutes to prevent concurrent double-booking.`,
    });
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentlyHeldSlot) {
      setFeedbackBanner({
        type: 'warning',
        message: 'Please select an available 15-minute slot from the schedule grid first.',
      });
      return;
    }

    onConfirmConsultationBooking({
      slotId: currentlyHeldSlot.id,
      consultationType,
      patientTopic:
        patientTopic.trim() || 'Clinical medication & interaction consultation',
      currentMedicationsNote: currentMedicationsNote.trim() || 'None listed',
    });

    setFeedbackBanner({
      type: 'success',
      message: `Your 15-minute consult with ${activePharmacist.fullName} at ${currentlyHeldSlot.startTime} has been confirmed.`,
    });
  };

  return (
    <div className="space-y-6" data-testid="consultation-booking-module">
      {/* Header Section */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-2 mb-1">
              <span>Conflict-Free Slot Engine (Pessimistic Concurrency Control)</span>
              <span aria-hidden="true">·</span>
              <span>15-Minute Video or Audio Consultations</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Book a Consultation with a Board-Certified Pharmacist
            </h1>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
              <span>Available</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="w-3 h-3 rounded bg-amber-500 inline-block" />
              <span>Held by Another Patient (5-min Lock)</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="w-3 h-3 rounded bg-slate-400 dark:bg-slate-600 inline-block" />
              <span>Booked</span>
            </span>
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          role="status"
          className={`rounded-xl p-4 border flex items-center justify-between gap-4 text-xs sm:text-sm font-semibold ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <span>{feedbackBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clinical Pharmacist Selection Cards */}
      <section
        aria-label="Select Clinical Pharmacist"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {pharmacists.map((doc) => {
          const isSelected = doc.id === activePharmacist.id;
          return (
            <div
              key={doc.id}
              onClick={() => setSelectedPharmacistId(doc.id)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white dark:bg-slate-900 border-2 border-emerald-600 dark:border-emerald-500 shadow-xs'
                  : 'bg-white/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-extrabold text-white shrink-0 shadow-xs ${
                    doc.avatarAccent === 'emerald'
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                      : 'bg-gradient-to-br from-teal-600 to-cyan-700'
                  }`}
                >
                  <span className="text-base">{doc.avatarInitials}</span>
                  <span className="text-[9px] opacity-85 font-normal">PharmD</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {doc.fullName}
                    </h2>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      15-Min Fee: {formatCurrency(doc.consultationFeeUsd)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span>{doc.specialtyTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.university}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{doc.medicalCouncilCode}</span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    {doc.bio}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                      Rating: {formatDigits(doc.rating)} / 5 ({formatDigits(doc.completedConsultations)} consults)
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPharmacistId(doc.id);
                      }}
                      className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Select Specialist'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Grid: Time-Slot Matrix (8 cols) + Hold Summary & Form (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 shrink-0">
              <Calendar className="w-5 h-5 text-emerald-600 shrink-0" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                Select Date & Time Slot ({activePharmacist.fullName})
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Available Consultation Days"
              className="flex flex-wrap items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl"
            >
              {CONSULTATION_DAYS.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  role="tab"
                  aria-selected={selectedDayKey === day.key}
                  onClick={() => setSelectedDayKey(day.key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedDayKey === day.key
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{day.label}</span>
                  <span className="ml-1 text-[11px] opacity-80 tabular-nums">
                    ({day.dateLabel.replace(', 2026', '')})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 15-Minute Interval Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {filteredSlots.map((slot) => {
              const isHeldByMe = slot.id === heldSlotId;
              const isBooked = slot.status === 'booked';
              const isLockedOther = slot.status === 'locked_other';

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={isBooked || isLockedOther}
                  data-testid={`time-slot-${slot.id}`}
                  onClick={() => handleSlotClick(slot)}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-2.5 ${
                    isHeldByMe
                      ? 'bg-emerald-600 text-white border-2 border-emerald-700 shadow-sm cursor-pointer'
                      : isBooked
                      ? 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      : isLockedOther
                      ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 cursor-not-allowed'
                      : 'bg-white dark:bg-slate-900 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-900 dark:text-white cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-1.5 text-sm font-extrabold tabular-nums">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>

                    {isHeldByMe && (
                      <span className="text-[11px] font-extrabold bg-emerald-800 px-2 py-0.5 rounded tabular-nums">
                        {formatCountdown(heldSlotRemainingSec)}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-bold flex items-center justify-between w-full pt-2 border-t border-current/10">
                    {isHeldByMe ? (
                      <span className="flex items-center gap-1 text-emerald-100">
                        <Timer className="w-3.5 h-3.5" />
                        <span>Locked Exclusively for You</span>
                      </span>
                    ) : isBooked ? (
                      <span className="flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Booked</span>
                      </span>
                    ) : isLockedOther ? (
                      <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300 tabular-nums">
                        <Timer className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Held by User ({formatCountdown(slot.otherUserLockRemainingSec ?? 120)})
                        </span>
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Available — Hold 15m Slot
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar (4 cols): 5-Minute Hold Timer & Final Confirmation */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Reservation Hold & Confirmation
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                Selected Appointment Details
              </h3>
            </div>

            {currentlyHeldSlot ? (
              <div
                data-testid="active-slot-hold-banner"
                className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                    <Timer className="w-4 h-4 text-emerald-600" />
                    <span>Conflict-Free Hold Active</span>
                  </span>
                  <span
                    data-testid="slot-hold-countdown"
                    className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-emerald-300 dark:border-emerald-700"
                  >
                    {formatCountdown(heldSlotRemainingSec)}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {currentlyHeldSlot.dayLabel} ({currentlyHeldSlot.dateLabel}) —{' '}
                  <strong className="tabular-nums">
                    {currentlyHeldSlot.startTime} to {currentlyHeldSlot.endTime}
                  </strong>
                </p>
                <button
                  type="button"
                  onClick={onReleaseHeldSlot}
                  className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Release Hold & Pick Another Time
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                No time slot held yet. Click any “Available” slot on the left to acquire a 5-minute exclusive reservation lock.
              </div>
            )}

            <form onSubmit={handleConfirmBooking} className="space-y-4">
              <div>
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Consultation Channel:
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConsultationType('video')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      consultationType === 'video'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    <span>Video Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConsultationType('voice')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      consultationType === 'voice'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span>Audio Call</span>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="consult-topic"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Primary Topic / Clinical Question
                </label>
                <input
                  id="consult-topic"
                  type="text"
                  value={patientTopic}
                  onChange={(e) => setPatientTopic(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="consult-meds"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Current Medications & Supplements
                </label>
                <textarea
                  id="consult-meds"
                  rows={2}
                  value={currentMedicationsNote}
                  onChange={(e) => setCurrentMedicationsNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={!currentlyHeldSlot}
                data-testid="confirm-consultation-btn"
                className={`w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 ${
                  currentlyHeldSlot
                    ? 'bg-emerald-700 hover:bg-emerald-800 !text-white cursor-pointer'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 cursor-not-allowed'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Confirm & Book Appointment</span>
              </button>
            </form>
          </div>

          {/* Confirmed Consultations List */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
              My Confirmed Consultations ({formatDigits(bookedConsultations.length)})
            </h4>
            {bookedConsultations.length === 0 ? (
              <div className="py-4 text-xs text-slate-500 dark:text-slate-400">
                No confirmed consultations yet. Hold a slot above to book your appointment.
              </div>
            ) : (
              <div className="space-y-2.5">
                {bookedConsultations.map((booking) => (
                  <div
                    key={booking.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                      <span>{booking.pharmacistName}</span>
                      <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                        Code: {booking.bookingCode}
                      </span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300 tabular-nums">
                      {booking.dayLabel}, {booking.dateLabel} · {booking.startTime} – {booking.endTime}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Topic: {booking.patientTopic}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
