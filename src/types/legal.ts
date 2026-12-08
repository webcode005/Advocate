export enum MatterCategory {
  CRIMINAL = 'Criminal Defense & Bail',
  CIVIL_PROPERTY = 'Civil, Property & Recovery',
  CONSTITUTIONAL = 'Constitutional Writs & Appeals',
  MATRIMONIAL = 'Matrimonial & Family Law',
  CORPORATE = 'Corporate & Commercial Disputes',
}

export enum UrgencyLevel {
  STANDARD = 'Standard Review (24-48 Hours)',
  PRIORITY = 'Priority — Hearing Within 7 Days',
  URGENT = 'Urgent — Bail, Arrest, or Interim Stay',
}

export enum ConsultationMode {
  CHAMBER = 'In-Chamber Consultation (New Delhi)',
  VIDEO = 'Encrypted Video Conference',
  PHONE = 'Direct Telephone Briefing',
}

export enum IntakeStatus {
  NEW = 'New Intake',
  CONFLICT_CLEARED = 'Conflict Cleared',
  RETAINED = 'Retained',
  ARCHIVED = 'Archived',
}

export enum AppointmentStatus {
  CONFIRMED = 'Confirmed',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
}

export interface PracticeAreaItem {
  id: string;
  index: string;
  category: MatterCategory;
  group: 'Litigation' | 'Advisory';
  title: string;
  summary: string;
  keyProceedings: string[];
  forums: string;
  featured?: boolean;
}

export interface DocumentAttachmentMeta {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  sha256: string;
}

export interface ClientIntakeFormInput {
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: 'English' | 'Hindi' | 'Bilingual (English / Hindi)';
  category: MatterCategory;
  jurisdiction: string;
  urgency: UrgencyLevel;
  opposingParty: string;
  caseNumber: string;
  summary: string;
  attachments: DocumentAttachmentMeta[];
  consentAccepted: boolean;
  honeypot: string;
}

export interface ClientIntakeRecord {
  id: string;
  referenceCode: string;
  submittedAt: string;
  status: IntakeStatus;
  integrityHash: string;
  nonce: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: 'English' | 'Hindi' | 'Bilingual (English / Hindi)';
  category: MatterCategory;
  jurisdiction: string;
  urgency: UrgencyLevel;
  opposingParty: string;
  caseNumber: string;
  summary: string;
  attachments: DocumentAttachmentMeta[];
  conflictFlag: boolean;
}

export interface ConsultationAppointment {
  id: string;
  bookingCode: string;
  createdAt: string;
  dateIso: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "05:30 PM"
  durationMinutes: number;
  mode: ConsultationMode;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  category: MatterCategory;
  intakeReferenceCode: string;
  notes: string;
  status: AppointmentStatus;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  organization: string;
  matterType: string;
  outcome: string;
}
