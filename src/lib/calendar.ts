import { ADVOCATE_PROFILE, CHAMBER_TIME_SLOTS } from '../data/practiceData';
import { ConsultationAppointment } from '../types/legal';

export interface SchedulableDay {
  dateIso: string; // YYYY-MM-DD
  weekdayShort: string;
  dayNumber: string;
  monthShort: string;
  fullLabel: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Generates the next N working chamber days (Mon–Sat, skipping Sundays).
 */
export function getUpcomingChamberDays(count = 14): SchedulableDay[] {
  const days: SchedulableDay[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  // Start from tomorrow to guarantee adequate chamber conflict-check preparation
  cursor.setDate(cursor.getDate() + 1);

  while (days.length < count) {
    if (cursor.getDay() !== 0) {
      const dateIso = formatIsoDate(cursor);
      days.push({
        dateIso,
        weekdayShort: cursor.toLocaleDateString('en-IN', { weekday: 'short' }),
        dayNumber: pad2(cursor.getDate()),
        monthShort: cursor.toLocaleDateString('en-IN', { month: 'short' }),
        fullLabel: cursor.toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function formatDisplayDate(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3) return dateIso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getSlotStartEndUtc(dateIso: string, timeSlot: string, durationMinutes: number): {
  startUtc: string;
  endUtc: string;
} {
  const slotInfo = CHAMBER_TIME_SLOTS.find((s) => s.label === timeSlot);
  const [year, month, day] = dateIso.split('-').map(Number);
  const hour = slotInfo?.hour24 ?? 17;
  const minute = slotInfo?.minute ?? 0;

  // IST is UTC+05:30 (330 minutes ahead of UTC)
  const utcStartMs = Date.UTC(year, month - 1, day, hour, minute) - 330 * 60 * 1000;
  const utcEndMs = utcStartMs + durationMinutes * 60 * 1000;

  const toIcsUtc = (ms: number) => {
    const dt = new Date(ms);
    return (
      `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}` +
      `T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}00Z`
    );
  };

  return {
    startUtc: toIcsUtc(utcStartMs),
    endUtc: toIcsUtc(utcEndMs),
  };
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Generates and downloads an RFC 5545 compliant .ics calendar invitation.
 */
export function downloadConsultationIcs(appointment: ConsultationAppointment): void {
  const { startUtc, endUtc } = getSlotStartEndUtc(
    appointment.dateIso,
    appointment.timeSlot,
    appointment.durationMinutes
  );
  const nowUtc = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const summary = `Legal Consultation — ${ADVOCATE_PROFILE.displayName}`;
  const descriptionLines = [
    `Booking Reference: ${appointment.bookingCode}`,
    `Matter Category: ${appointment.category}`,
    `Consultation Mode: ${appointment.mode}`,
    appointment.intakeReferenceCode
      ? `Linked Intake Ref: ${appointment.intakeReferenceCode}`
      : '',
    `Client: ${appointment.clientName}`,
    'Please carry relevant case orders, notices, or chronology notes.',
  ].filter(Boolean);

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chambers of Adv. Shivaam Sharma//Consultation Scheduler//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${appointment.bookingCode}@advshivaamsharma.in`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    `LOCATION:${escapeIcsText(
      appointment.mode.includes('In-Chamber')
        ? ADVOCATE_PROFILE.chamberLocation
        : appointment.mode
    )}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Consultation-${appointment.bookingCode}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Builds a Google Calendar Quick-Add link (safe for <a target="_blank" rel="noopener noreferrer">).
 */
export function buildGoogleCalendarUrl(appointment: ConsultationAppointment): string {
  const { startUtc, endUtc } = getSlotStartEndUtc(
    appointment.dateIso,
    appointment.timeSlot,
    appointment.durationMinutes
  );

  const details = [
    `Booking Reference: ${appointment.bookingCode}`,
    `Matter: ${appointment.category}`,
    `Mode: ${appointment.mode}`,
    appointment.intakeReferenceCode ? `Intake Ref: ${appointment.intakeReferenceCode}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Legal Consultation — ${ADVOCATE_PROFILE.displayName}`,
    dates: `${startUtc}/${endUtc}`,
    details,
    location: appointment.mode.includes('In-Chamber')
      ? ADVOCATE_PROFILE.chamberLocation
      : appointment.mode,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
