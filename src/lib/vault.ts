import {
  AppointmentStatus,
  ClientIntakeRecord,
  ConsultationAppointment,
  IntakeStatus,
} from '../types/legal';
import { decryptVaultData, encryptVaultData, sha256Hex } from './security';

const INTAKES_STORAGE_KEY = 'shv_encrypted_intakes_v1';
const APPOINTMENTS_STORAGE_KEY = 'shv_encrypted_appointments_v1';
const PASSCODE_HASH_KEY = 'shv_chamber_passcode_hash_v1';
const PASSCODE_SALT = 'shv-chambers-delhi-2026-salt';

export const DEFAULT_CHAMBER_PASSCODE = '2026';

export async function loadIntakes(): Promise<ClientIntakeRecord[]> {
  try {
    const raw = localStorage.getItem(INTAKES_STORAGE_KEY);
    if (!raw) return [];
    const data = await decryptVaultData<ClientIntakeRecord[]>(raw, []);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveIntakes(records: ClientIntakeRecord[]): Promise<void> {
  const encrypted = await encryptVaultData(records);
  localStorage.setItem(INTAKES_STORAGE_KEY, encrypted);
}

export async function loadAppointments(): Promise<ConsultationAppointment[]> {
  try {
    const raw = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
    if (!raw) return [];
    const data = await decryptVaultData<ConsultationAppointment[]>(raw, []);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveAppointments(records: ConsultationAppointment[]): Promise<void> {
  const encrypted = await encryptVaultData(records);
  localStorage.setItem(APPOINTMENTS_STORAGE_KEY, encrypted);
}

export async function verifyChamberPasscode(pin: string): Promise<boolean> {
  const candidateHash = await sha256Hex(`${PASSCODE_SALT}:${pin.trim()}`);
  const storedHash = localStorage.getItem(PASSCODE_HASH_KEY);
  if (!storedHash) {
    const defaultHash = await sha256Hex(`${PASSCODE_SALT}:${DEFAULT_CHAMBER_PASSCODE}`);
    return candidateHash === defaultHash;
  }
  return candidateHash === storedHash;
}

export async function updateChamberPasscode(newPin: string): Promise<void> {
  const nextHash = await sha256Hex(`${PASSCODE_SALT}:${newPin.trim()}`);
  localStorage.setItem(PASSCODE_HASH_KEY, nextHash);
}

export function detectOpposingConflict(
  opposingParty: string,
  existingIntakes: ClientIntakeRecord[]
): boolean {
  const normalized = opposingParty.trim().toLowerCase();
  if (!normalized || normalized.includes('not applicable') || normalized === 'n/a') {
    return false;
  }
  return existingIntakes.some((record) => {
    const existingClient = record.fullName.trim().toLowerCase();
    return (
      existingClient.length >= 3 &&
      (existingClient.includes(normalized) || normalized.includes(existingClient))
    );
  });
}

export function downloadRedactedCsv(
  intakes: ClientIntakeRecord[],
  appointments: ConsultationAppointment[]
): void {
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows: string[] = [
    [
      'Record Type',
      'Reference',
      'Timestamp / Schedule',
      'Client Name',
      'Matter Category',
      'Status',
      'Integrity / Mode',
    ].join(','),
  ];

  for (const intake of intakes) {
    rows.push(
      [
        'Client Intake',
        intake.referenceCode,
        intake.submittedAt,
        intake.fullName,
        intake.category,
        intake.status,
        `SHA256:${intake.integrityHash.slice(0, 12)}`,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  for (const apt of appointments) {
    rows.push(
      [
        'Consultation',
        apt.bookingCode,
        `${apt.dateIso} ${apt.timeSlot} IST`,
        apt.clientName,
        apt.category,
        apt.status,
        apt.mode,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  const blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Chambers-Docket-Export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadIntakeReceiptJson(record: ClientIntakeRecord): void {
  const receipt = {
    chamber: 'Chambers of Adv. Shivaam Sharma',
    referenceCode: record.referenceCode,
    submittedAt: record.submittedAt,
    category: record.category,
    jurisdiction: record.jurisdiction,
    urgency: record.urgency,
    sha256IntegrityDigest: record.integrityHash,
    attachmentsCount: record.attachments.length,
    notice:
      'Retain this reference code for consultation scheduling. Submission does not establish an advocate-client relationship until conflict check clearance and formal engagement.',
  };

  const blob = new Blob([JSON.stringify(receipt, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Intake-Receipt-${record.referenceCode}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const INTAKE_STATUS_OPTIONS: IntakeStatus[] = [
  IntakeStatus.NEW,
  IntakeStatus.CONFLICT_CLEARED,
  IntakeStatus.RETAINED,
  IntakeStatus.ARCHIVED,
];

export const APPOINTMENT_STATUS_OPTIONS: AppointmentStatus[] = [
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.COMPLETED,
  AppointmentStatus.CANCELLED,
];
