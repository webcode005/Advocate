import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Phone,
  Video,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CHAMBER_TIME_SLOTS } from '../data/practiceData';
import {
  buildGoogleCalendarUrl,
  downloadConsultationIcs,
  formatDisplayDate,
  getUpcomingChamberDays,
} from '../lib/calendar';
import {
  checkAndRecordRateLimit,
  FIELD_LIMITS,
  generateReferenceCode,
  sanitizeEmail,
  sanitizePhone,
  sanitizeText,
  validateBookingContact,
} from '../lib/security';
import {
  AppointmentStatus,
  ClientIntakeRecord,
  ConsultationAppointment,
  ConsultationMode,
  MatterCategory,
} from '../types/legal';

interface ConsultationSchedulerProps {
  existingAppointments: ConsultationAppointment[];
  linkedIntake: ClientIntakeRecord | null;
  defaultCategory: MatterCategory;
  onAppointmentBooked: (appointment: ConsultationAppointment) => Promise<void>;
}

const MODE_OPTIONS: {
  mode: ConsultationMode;
  shortLabel: string;
  subtitle: string;
  icon: typeof MapPin;
}[] = [
  {
    mode: ConsultationMode.CHAMBER,
    shortLabel: 'In-Chamber',
    subtitle: 'Tis Hazari / Delhi HC Enclave',
    icon: MapPin,
  },
  {
    mode: ConsultationMode.VIDEO,
    shortLabel: 'Video Conference',
    subtitle: 'Encrypted 45-min briefing',
    icon: Video,
  },
  {
    mode: ConsultationMode.PHONE,
    shortLabel: 'Phone Briefing',
    subtitle: 'Direct counsel call (IST)',
    icon: Phone,
  },
];

export function ConsultationScheduler({
  existingAppointments,
  linkedIntake,
  defaultCategory,
  onAppointmentBooked,
}: ConsultationSchedulerProps) {
  const days = useMemo(() => getUpcomingChamberDays(12), []);
  const [selectedDate, setSelectedDate] = useState<string>(days[0]?.dateIso ?? '');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [mode, setMode] = useState<ConsultationMode>(ConsultationMode.CHAMBER);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [category, setCategory] = useState<MatterCategory>(defaultCategory);
  const [intakeRef, setIntakeRef] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<{
    slot?: string;
    name?: string;
    email?: string;
    phone?: string;
    general?: string;
  }>({});
  const [isBooking, setIsBooking] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<ConsultationAppointment | null>(null);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  useEffect(() => {
    if (linkedIntake) {
      setClientName(linkedIntake.fullName);
      setClientEmail(linkedIntake.email);
      setClientPhone(linkedIntake.phone);
      setCategory(linkedIntake.category);
      setIntakeRef(linkedIntake.referenceCode);
      setConfirmedBooking(null);
    }
  }, [linkedIntake]);

  const bookedSlotsForSelectedDate = useMemo(() => {
    return new Set(
      existingAppointments
        .filter(
          (apt) =>
            apt.dateIso === selectedDate && apt.status !== AppointmentStatus.CANCELLED
        )
        .map((apt) => apt.timeSlot)
    );
  }, [existingAppointments, selectedDate]);

  useEffect(() => {
    if (selectedSlot && bookedSlotsForSelectedDate.has(selectedSlot)) {
      setSelectedSlot('');
    }
  }, [bookedSlotsForSelectedDate, selectedSlot]);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (honeypot.trim().length > 0) {
      setErrors({ general: 'Automated booking request blocked.' });
      return;
    }

    const contactErrors = validateBookingContact(clientName, clientEmail, clientPhone);
    const nextErrors: typeof errors = { ...contactErrors };

    if (!selectedDate || !selectedSlot) {
      nextErrors.slot = 'Select an available date and IST consultation time slot.';
    } else if (bookedSlotsForSelectedDate.has(selectedSlot)) {
      nextErrors.slot = 'That time slot has just been reserved. Choose another available slot.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const rate = checkAndRecordRateLimit();
    if (!rate.allowed) {
      setErrors({
        general: `Too many requests in a short window. Please retry in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    setIsBooking(true);
    try {
      const appointment: ConsultationAppointment = {
        id: `apt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        bookingCode: generateReferenceCode('APT'),
        createdAt: new Date().toISOString(),
        dateIso: selectedDate,
        timeSlot: selectedSlot,
        durationMinutes: 45,
        mode,
        clientName: sanitizeText(clientName, FIELD_LIMITS.fullName),
        clientEmail: sanitizeEmail(clientEmail),
        clientPhone: sanitizePhone(clientPhone),
        category,
        intakeReferenceCode: sanitizeText(intakeRef, 40),
        notes: sanitizeText(notes, FIELD_LIMITS.notesMax),
        status: AppointmentStatus.CONFIRMED,
      };

      await onAppointmentBooked(appointment);
      setConfirmedBooking(appointment);
      setErrors({});
    } catch {
      setErrors({ general: 'Unable to save consultation slot. Please try again.' });
    } finally {
      setIsBooking(false);
    }
  };

  if (confirmedBooking) {
    const googleCalUrl = buildGoogleCalendarUrl(confirmedBooking);

    return (
      <div className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="w-6 h-6 text-[#1A2E4C] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium text-[#8F6B29]">
              Chamber Slot Reserved <span aria-hidden="true">·</span> 45 Minutes (IST)
            </p>
            <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#12151C]">
              Consultation Appointment Confirmed
            </h3>
            <p className="mt-2 text-sm text-[#4A5160] leading-relaxed">
              Your consultation slot has been locked on the chamber docket. Download the standard
              calendar invite or add it directly to Google Calendar below.
            </p>
          </div>
        </div>

        <div className="mt-6 bg-[#F8F7F4] border border-[#E4E1DA] rounded-md p-5 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E1DA]">
            <span className="text-[#687082]">Booking Reference</span>
            <span className="font-mono font-semibold text-[#12151C] tabular-nums">
              {confirmedBooking.bookingCode}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E1DA]">
            <span className="text-[#687082]">Date &amp; Time</span>
            <span className="font-medium text-[#12151C] tabular-nums">
              {formatDisplayDate(confirmedBooking.dateIso)} · {confirmedBooking.timeSlot} IST
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E1DA]">
            <span className="text-[#687082]">Mode &amp; Matter</span>
            <span className="font-medium text-[#12151C] text-right">
              {confirmedBooking.mode} · {confirmedBooking.category}
            </span>
          </div>
          {confirmedBooking.intakeReferenceCode && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#687082]">Linked Case Intake</span>
              <span className="font-mono text-xs font-medium text-[#1A2E4C] tabular-nums">
                {confirmedBooking.intakeReferenceCode}
              </span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => downloadConsultationIcs(confirmedBooking)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download Calendar Invite (.ics)</span>
          </button>

          <a
            href={googleCalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-[#12151C] bg-white border border-[#E4E1DA] hover:bg-[#F1EFEA] rounded-md transition-colors whitespace-nowrap"
          >
            <span>Add to Google Calendar</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setSelectedSlot('');
              setNotes('');
            }}
            className="px-3 py-2 min-h-[44px] text-sm font-medium text-[#4A5160] hover:text-[#12151C] cursor-pointer whitespace-nowrap"
          >
            Schedule Another Slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleBook}
      noValidate
      className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-8 space-y-6"
    >
      {/* Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="schedule-company-url">Leave blank</label>
        <input
          id="schedule-company-url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {errors.general && (
        <div
          role="alert"
          className="p-4 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errors.general}</span>
        </div>
      )}

      {/* 1. Consultation Mode */}
      <div>
        <p className="text-sm font-medium text-[#12151C] mb-2.5">01. Select Consultation Mode</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = mode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                onClick={() => setMode(option.mode)}
                className={`text-left p-3.5 rounded-md border transition-colors duration-150 min-h-[68px] cursor-pointer ${
                  isSelected
                    ? 'border-[#1A2E4C] bg-[#1A2E4C] text-white'
                    : 'border-[#E4E1DA] bg-[#F8F7F4] text-[#12151C] hover:border-[#1A2E4C]/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#E3C88F]' : 'text-[#8F6B29]'}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium whitespace-nowrap">{option.shortLabel}</span>
                </div>
                <p
                  className={`mt-1 text-xs ${isSelected ? 'text-slate-200' : 'text-[#687082]'}`}
                >
                  {option.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Date Picker */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <p className="text-sm font-medium text-[#12151C]">
            02. Select Chamber Working Day (Mon–Sat)
          </p>
          <span className="text-xs text-[#687082]">All timings in IST</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {days.map((day) => {
            const isSelected = selectedDate === day.dateIso;
            return (
              <button
                key={day.dateIso}
                type="button"
                onClick={() => {
                  setSelectedDate(day.dateIso);
                  setErrors((prev) => ({ ...prev, slot: undefined }));
                }}
                className={`p-2.5 rounded-md border text-center transition-colors duration-150 min-h-[64px] cursor-pointer ${
                  isSelected
                    ? 'border-[#1A2E4C] bg-[#1A2E4C] text-white'
                    : 'border-[#E4E1DA] bg-[#F8F7F4] text-[#12151C] hover:border-[#1A2E4C]/50'
                }`}
              >
                <span
                  className={`block text-[11px] font-medium ${
                    isSelected ? 'text-slate-200' : 'text-[#687082]'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <span className="block text-base font-semibold tabular-nums mt-0.5">
                  {day.dayNumber}
                </span>
                <span
                  className={`block text-[11px] ${
                    isSelected ? 'text-slate-200' : 'text-[#687082]'
                  }`}
                >
                  {day.monthShort}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Time Slot Selector */}
      <div>
        <p className="text-sm font-medium text-[#12151C] mb-2.5">
          03. Choose Available Time Slot ({formatDisplayDate(selectedDate)})
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CHAMBER_TIME_SLOTS.map((slot) => {
            const isReserved = bookedSlotsForSelectedDate.has(slot.label);
            const isSelected = selectedSlot === slot.label;
            return (
              <button
                key={slot.label}
                type="button"
                disabled={isReserved}
                onClick={() => {
                  setSelectedSlot(slot.label);
                  setErrors((prev) => ({ ...prev, slot: undefined }));
                }}
                className={`px-3.5 py-3 min-h-[54px] rounded-md border text-left transition-colors duration-150 ${
                  isReserved
                    ? 'border-[#E4E1DA] bg-[#F1EFEA] text-[#687082] opacity-65 cursor-not-allowed'
                    : isSelected
                      ? 'border-[#1A2E4C] bg-[#1A2E4C] text-white cursor-pointer'
                      : 'border-[#E4E1DA] bg-[#F8F7F4] text-[#12151C] hover:border-[#1A2E4C]/50 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold tabular-nums whitespace-nowrap">
                    {slot.label}
                  </span>
                  <Clock
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-[#E3C88F]' : 'text-[#687082]'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <span
                  className={`block text-[11px] mt-0.5 ${
                    isSelected ? 'text-slate-200' : 'text-[#687082]'
                  }`}
                >
                  {isReserved ? 'Reserved' : slot.period}
                </span>
              </button>
            );
          })}
        </div>
        {errors.slot && (
          <p className="mt-2 text-xs text-red-700 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errors.slot}</span>
          </p>
        )}
      </div>

      {/* 4. Client Contact Details */}
      <div className="pt-5 border-t border-[#E4E1DA] space-y-4">
        <p className="text-sm font-medium text-[#12151C]">04. Attendee &amp; Matter Details</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sched-name" className="block text-xs font-medium text-[#4A5160] mb-1">
              Full Name <span className="text-red-700">*</span>
            </label>
            <input
              id="sched-name"
              type="text"
              autoComplete="name"
              maxLength={FIELD_LIMITS.fullName}
              value={clientName}
              onChange={(e) => {
                setClientName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Client full name"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
            />
            {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="sched-phone" className="block text-xs font-medium text-[#4A5160] mb-1">
              Mobile Number <span className="text-red-700">*</span>
            </label>
            <input
              id="sched-phone"
              type="tel"
              autoComplete="tel"
              maxLength={FIELD_LIMITS.phone}
              value={clientPhone}
              onChange={(e) => {
                setClientPhone(e.target.value);
                setErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              placeholder="+91 98XXX XXXXX"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] tabular-nums"
            />
            {errors.phone && <p className="mt-1 text-xs text-red-700">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="sched-email" className="block text-xs font-medium text-[#4A5160] mb-1">
              Email Address <span className="text-red-700">*</span>
            </label>
            <input
              id="sched-email"
              type="email"
              autoComplete="email"
              maxLength={FIELD_LIMITS.email}
              value={clientEmail}
              onChange={(e) => {
                setClientEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="name@example.com"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
            />
            {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="sched-category" className="block text-xs font-medium text-[#4A5160] mb-1">
              Matter Category
            </label>
            <select
              id="sched-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MatterCategory)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
            >
              {Object.values(MatterCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sched-ref" className="block text-xs font-medium text-[#4A5160] mb-1">
              Linked Intake Reference (Optional)
            </label>
            <input
              id="sched-ref"
              type="text"
              maxLength={40}
              value={intakeRef}
              onChange={(e) => setIntakeRef(e.target.value)}
              placeholder="e.g. SHV-2026-123456"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
            />
          </div>

          <div>
            <label htmlFor="sched-notes" className="block text-xs font-medium text-[#4A5160] mb-1">
              Hearing Date / Agenda Note (Optional)
            </label>
            <input
              id="sched-notes"
              type="text"
              maxLength={FIELD_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Next listing date or specific question"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-[#E4E1DA] flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[#687082]">
          Instant .ics calendar invite &amp; Google Calendar sync provided on confirmation.
        </p>
        <button
          type="submit"
          disabled={isBooking}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isBooking ? 'Confirming Slot…' : 'Confirm Consultation Slot'}</span>
        </button>
      </div>
    </form>
  );
}
