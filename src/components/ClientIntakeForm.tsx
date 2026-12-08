import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Paperclip,
  Trash2,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { COURT_JURISDICTIONS } from '../data/practiceData';
import {
  checkAndRecordRateLimit,
  FIELD_LIMITS,
  generateReferenceCode,
  generateSubmissionNonce,
  IntakeValidationErrors,
  sanitizeEmail,
  sanitizePhone,
  sanitizeText,
  sha256Hex,
  validateIntakeForm,
} from '../lib/security';
import { detectOpposingConflict, downloadIntakeReceiptJson } from '../lib/vault';
import {
  ClientIntakeFormInput,
  ClientIntakeRecord,
  DocumentAttachmentMeta,
  IntakeStatus,
  MatterCategory,
  UrgencyLevel,
} from '../types/legal';

interface ClientIntakeFormProps {
  preselectedCategory: MatterCategory;
  existingIntakes: ClientIntakeRecord[];
  onIntakeSubmitted: (record: ClientIntakeRecord) => Promise<void>;
  onProceedToSchedule: (record: ClientIntakeRecord) => void;
}

const INITIAL_FORM = (category: MatterCategory): ClientIntakeFormInput => ({
  fullName: '',
  email: '',
  phone: '',
  preferredLanguage: 'Bilingual (English / Hindi)',
  category,
  jurisdiction: COURT_JURISDICTIONS[0],
  urgency: UrgencyLevel.STANDARD,
  opposingParty: '',
  caseNumber: '',
  summary: '',
  attachments: [],
  consentAccepted: false,
  honeypot: '',
});

const MAX_ATTACHMENTS = 4;
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function ClientIntakeForm({
  preselectedCategory,
  existingIntakes,
  onIntakeSubmitted,
  onProceedToSchedule,
}: ClientIntakeFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<ClientIntakeFormInput>(() => INITIAL_FORM(preselectedCategory));
  const [errors, setErrors] = useState<IntakeValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHashingFile, setIsHashingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<ClientIntakeRecord | null>(null);

  useEffect(() => {
    setForm((prev) => ({ ...prev, category: preselectedCategory }));
  }, [preselectedCategory]);

  const updateField = <K extends keyof ClientIntakeFormInput>(
    field: K,
    value: ClientIntakeFormInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }));
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (form.attachments.length + files.length > MAX_ATTACHMENTS) {
      setFileError(`You may register up to ${MAX_ATTACHMENTS} supporting documents per intake.`);
      e.target.value = '';
      return;
    }

    setIsHashingFile(true);
    try {
      const nextAttachments: DocumentAttachmentMeta[] = [];
      for (const file of Array.from(files)) {
        if (file.size > MAX_FILE_BYTES) {
          setFileError(`"${file.name}" exceeds the 10 MB document limit.`);
          continue;
        }
        const buffer = await file.arrayBuffer();
        const digest = await sha256Hex(buffer);
        nextAttachments.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fileName: sanitizeText(file.name, 120),
          fileSizeBytes: file.size,
          mimeType: file.type || 'application/octet-stream',
          sha256: digest,
        });
      }
      setForm((prev) => ({
        ...prev,
        attachments: [...prev.attachments, ...nextAttachments],
      }));
    } catch {
      setFileError('Unable to compute document fingerprint. Please try another file.');
    } finally {
      setIsHashingFile(false);
      e.target.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    setForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((item) => item.id !== id),
    }));
  };

  const validateStepAndAdvance = (nextStep: 2 | 3) => {
    const allErrors = validateIntakeForm(form);
    if (step === 1) {
      const step1Errors: IntakeValidationErrors = {};
      if (allErrors.jurisdiction) step1Errors.jurisdiction = allErrors.jurisdiction;
      if (allErrors.opposingParty) step1Errors.opposingParty = allErrors.opposingParty;
      if (Object.keys(step1Errors).length > 0) {
        setErrors(step1Errors);
        return;
      }
    }
    if (step === 2) {
      const step2Errors: IntakeValidationErrors = {};
      if (allErrors.fullName) step2Errors.fullName = allErrors.fullName;
      if (allErrors.email) step2Errors.email = allErrors.email;
      if (allErrors.phone) step2Errors.phone = allErrors.phone;
      if (allErrors.summary) step2Errors.summary = allErrors.summary;
      if (Object.keys(step2Errors).length > 0) {
        setErrors(step2Errors);
        return;
      }
    }
    setErrors({});
    setStep(nextStep);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateIntakeForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.opposingParty || validationErrors.jurisdiction) {
        setStep(1);
      } else if (
        validationErrors.fullName ||
        validationErrors.email ||
        validationErrors.phone ||
        validationErrors.summary
      ) {
        setStep(2);
      }
      return;
    }

    const rate = checkAndRecordRateLimit();
    if (!rate.allowed) {
      setErrors({
        general: `Submission limit reached for security protection. Please retry in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const nonce = generateSubmissionNonce();
      const referenceCode = generateReferenceCode('SHV');
      const submittedAt = new Date().toISOString();

      const sanitizedName = sanitizeText(form.fullName, FIELD_LIMITS.fullName);
      const sanitizedEmail = sanitizeEmail(form.email);
      const sanitizedPhone = sanitizePhone(form.phone);
      const sanitizedOpposing = sanitizeText(form.opposingParty, FIELD_LIMITS.opposingParty);
      const sanitizedCaseNum = sanitizeText(form.caseNumber, FIELD_LIMITS.caseNumber);
      const sanitizedSummary = sanitizeText(form.summary, FIELD_LIMITS.summaryMax);

      const canonicalPayload = JSON.stringify({
        referenceCode,
        submittedAt,
        nonce,
        fullName: sanitizedName,
        email: sanitizedEmail,
        category: form.category,
        jurisdiction: form.jurisdiction,
        opposingParty: sanitizedOpposing,
        summary: sanitizedSummary,
        attachmentHashes: form.attachments.map((a) => a.sha256),
      });

      const integrityHash = await sha256Hex(canonicalPayload);
      const conflictFlag = detectOpposingConflict(sanitizedOpposing, existingIntakes);

      const record: ClientIntakeRecord = {
        id: `intake_${Date.now()}_${nonce.slice(0, 8)}`,
        referenceCode,
        submittedAt,
        status: IntakeStatus.NEW,
        integrityHash,
        nonce,
        fullName: sanitizedName,
        email: sanitizedEmail,
        phone: sanitizedPhone,
        preferredLanguage: form.preferredLanguage,
        category: form.category,
        jurisdiction: form.jurisdiction,
        urgency: form.urgency,
        opposingParty: sanitizedOpposing,
        caseNumber: sanitizedCaseNum,
        summary: sanitizedSummary,
        attachments: form.attachments,
        conflictFlag,
      };

      await onIntakeSubmitted(record);
      setSubmittedRecord(record);
    } catch {
      setErrors({
        general: 'Unable to encrypt and record intake. Please verify browser storage is enabled.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="w-6 h-6 text-[#1A2E4C] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium text-[#8F6B29]">
              Encrypted Intake Recorded <span aria-hidden="true">·</span> AES-256-GCM Vault
            </p>
            <h3 className="mt-1 font-editorial text-2xl sm:text-3xl font-bold text-[#12151C]">
              Confidential Brief Logged Successfully
            </h3>
            <p className="mt-2 text-sm text-[#4A5160] leading-relaxed">
              Retain your Case Reference Code below. Our chamber will perform a conflict-of-interest
              check prior to reviewing privileged facts.
            </p>
          </div>
        </div>

        <div className="mt-6 bg-[#F8F7F4] border border-[#E4E1DA] rounded-md p-5 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E1DA]">
            <span className="text-[#687082]">Case Reference Code</span>
            <span className="font-mono font-semibold text-[#12151C] tabular-nums">
              {submittedRecord.referenceCode}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E1DA]">
            <span className="text-[#687082]">Matter &amp; Forum</span>
            <span className="font-medium text-[#12151C] text-right">
              {submittedRecord.category} · {submittedRecord.jurisdiction}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[#687082]">SHA-256 Integrity Digest</span>
            <span className="font-mono text-xs text-[#4A5160] break-all">
              {submittedRecord.integrityHash.slice(0, 32)}…
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onProceedToSchedule(submittedRecord)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Schedule Consultation for This Matter</span>
          </button>

          <button
            type="button"
            onClick={() => downloadIntakeReceiptJson(submittedRecord)}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-[#12151C] bg-white border border-[#E4E1DA] hover:bg-[#F1EFEA] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Download Receipt (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmittedRecord(null);
              setStep(1);
              setForm(INITIAL_FORM(preselectedCategory));
            }}
            className="px-3 py-2 min-h-[44px] text-sm font-medium text-[#4A5160] hover:text-[#12151C] transition-colors cursor-pointer whitespace-nowrap"
          >
            Submit Another Brief
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-8"
    >
      {/* Honeypot bot trap (hidden from assistive tech & human users) */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="intake-website-field">Leave this field empty</label>
        <input
          id="intake-website-field"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.honeypot}
          onChange={(e) => updateField('honeypot', e.target.value)}
        />
      </div>

      {/* Clean Step Indicator */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E4E1DA]">
        <div className="flex items-center gap-4 text-xs sm:text-[13px] font-medium overflow-x-auto">
          {[
            { num: 1 as const, label: '01. Matter & Conflict Check' },
            { num: 2 as const, label: '02. Client & Case Brief' },
            { num: 3 as const, label: '03. Privilege & Submit' },
          ].map((item) => (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num);
              }}
              className={`whitespace-nowrap pb-1 border-b-2 transition-colors cursor-pointer ${
                step === item.num
                  ? 'border-[#1A2E4C] text-[#12151C]'
                  : item.num < step
                    ? 'border-[#8F6B29]/50 text-[#4A5160] hover:text-[#12151C]'
                    : 'border-transparent text-[#687082]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#687082] whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-[#8F6B29]" aria-hidden="true" />
          <span>Encrypted Vault</span>
        </span>
      </div>

      {errors.general && (
        <div
          role="alert"
          className="mt-5 p-4 rounded-md bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errors.general}</span>
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="intake-category"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Legal Matter Category
              </label>
              <select
                id="intake-category"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value as MatterCategory)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
              >
                {Object.values(MatterCategory).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="intake-jurisdiction"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Court / Jurisdiction
              </label>
              <select
                id="intake-jurisdiction"
                value={form.jurisdiction}
                onChange={(e) => updateField('jurisdiction', e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
              >
                {COURT_JURISDICTIONS.map((court) => (
                  <option key={court} value={court}>
                    {court}
                  </option>
                ))}
              </select>
              {errors.jurisdiction && (
                <p className="mt-1.5 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.jurisdiction}</span>
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="intake-urgency"
              className="block text-sm font-medium text-[#12151C] mb-1.5"
            >
              Procedural Urgency
            </label>
            <select
              id="intake-urgency"
              value={form.urgency}
              onChange={(e) => updateField('urgency', e.target.value as UrgencyLevel)}
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
            >
              {Object.values(UrgencyLevel).map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="intake-opposing"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Opposing Party Name <span className="text-red-700">*</span>
              </label>
              <input
                id="intake-opposing"
                type="text"
                maxLength={FIELD_LIMITS.opposingParty}
                placeholder="Individual, entity, or 'Not Applicable'"
                value={form.opposingParty}
                onChange={(e) => updateField('opposingParty', e.target.value)}
                aria-invalid={Boolean(errors.opposingParty)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] placeholder:text-[#687082]/70 focus:border-[#1A2E4C]"
              />
              <p className="mt-1 text-xs text-[#687082]">
                Used strictly for mandatory Bar conflict-of-interest verification.
              </p>
              {errors.opposingParty && (
                <p className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.opposingParty}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="intake-case-number"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Existing Case / FIR Number (Optional)
              </label>
              <input
                id="intake-case-number"
                type="text"
                maxLength={FIELD_LIMITS.caseNumber}
                placeholder="e.g. CS(OS) 412/2026 or FIR No."
                value={form.caseNumber}
                onChange={(e) => updateField('caseNumber', e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] placeholder:text-[#687082]/70 focus:border-[#1A2E4C]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E4E1DA] flex justify-end">
            <button
              type="button"
              onClick={() => validateStepAndAdvance(2)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Continue to Client Details</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="intake-fullname"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Full Legal Name <span className="text-red-700">*</span>
              </label>
              <input
                id="intake-fullname"
                type="text"
                autoComplete="name"
                maxLength={FIELD_LIMITS.fullName}
                placeholder="Your full name"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                aria-invalid={Boolean(errors.fullName)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.fullName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="intake-phone"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Mobile Number <span className="text-red-700">*</span>
              </label>
              <input
                id="intake-phone"
                type="tel"
                autoComplete="tel"
                maxLength={FIELD_LIMITS.phone}
                placeholder="+91 98XXX XXXXX"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] tabular-nums focus:border-[#1A2E4C]"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="intake-email"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Email Address <span className="text-red-700">*</span>
              </label>
              <input
                id="intake-email"
                type="email"
                autoComplete="email"
                maxLength={FIELD_LIMITS.email}
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-700 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="intake-language"
                className="block text-sm font-medium text-[#12151C] mb-1.5"
              >
                Preferred Consultation Language
              </label>
              <select
                id="intake-language"
                value={form.preferredLanguage}
                onChange={(e) =>
                  updateField(
                    'preferredLanguage',
                    e.target.value as ClientIntakeFormInput['preferredLanguage']
                  )
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] focus:border-[#1A2E4C]"
              >
                <option value="Bilingual (English / Hindi)">Bilingual (English / Hindi)</option>
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="intake-summary" className="text-sm font-medium text-[#12151C]">
                Brief Chronology &amp; Relief Sought <span className="text-red-700">*</span>
              </label>
              <span className="font-mono text-xs text-[#687082] tabular-nums">
                {form.summary.length} / {FIELD_LIMITS.summaryMax}
              </span>
            </div>
            <textarea
              id="intake-summary"
              rows={5}
              maxLength={FIELD_LIMITS.summaryMax}
              placeholder="Summarize key dates, notices received, next court date (if any), and the legal outcome you require..."
              value={form.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              aria-invalid={Boolean(errors.summary)}
              className="w-full px-3.5 py-3 text-sm bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C] leading-relaxed focus:border-[#1A2E4C]"
            />
            {errors.summary && (
              <p className="mt-1 text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.summary}</span>
              </p>
            )}
          </div>

          {/* Local SHA-256 Document Fingerprinting */}
          <div className="p-4 bg-[#F8F7F4] border border-[#E4E1DA] rounded-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#12151C]">
                  Document Integrity Index (Optional)
                </p>
                <p className="text-xs text-[#687082] mt-0.5">
                  Attach notices or orders to compute on-device SHA-256 hashes. Files stay on your
                  device; only verified fingerprints are logged.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#1A2E4C] bg-white border border-[#E4E1DA] hover:bg-[#F1EFEA] rounded-md cursor-pointer whitespace-nowrap">
                <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHashingFile ? 'Hashing…' : 'Register Document'}</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  disabled={isHashingFile || form.attachments.length >= MAX_ATTACHMENTS}
                  className="sr-only"
                />
              </label>
            </div>

            {fileError && (
              <p className="mt-2 text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fileError}</span>
              </p>
            )}

            {form.attachments.length > 0 && (
              <ul className="mt-3 pt-3 border-t border-[#E4E1DA] space-y-2">
                {form.attachments.map((att) => (
                  <li
                    key={att.id}
                    className="flex items-center justify-between gap-3 text-xs bg-white border border-[#E4E1DA] rounded px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#8F6B29] shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="font-medium text-[#12151C] truncate">{att.fileName}</p>
                        <p className="font-mono text-[11px] text-[#687082] truncate">
                          {(att.fileSizeBytes / 1024).toFixed(1)} KB · SHA-256:{' '}
                          {att.sha256.slice(0, 16)}…
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      aria-label={`Remove ${att.fileName}`}
                      className="p-1.5 text-[#687082] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-4 border-t border-[#E4E1DA] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#4A5160] hover:text-[#12151C] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => validateStepAndAdvance(3)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Review &amp; Privilege Notice</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="mt-6 space-y-5">
          <div className="bg-[#F8F7F4] border border-[#E4E1DA] rounded-md p-5 space-y-2.5 text-sm">
            <p className="text-xs font-medium text-[#8F6B29]">Pre-Submission Brief Summary</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 pt-1 text-[13px]">
              <p>
                <span className="text-[#687082]">Client:</span>{' '}
                <span className="font-medium text-[#12151C]">{form.fullName}</span>
              </p>
              <p>
                <span className="text-[#687082]">Matter:</span>{' '}
                <span className="font-medium text-[#12151C]">{form.category}</span>
              </p>
              <p>
                <span className="text-[#687082]">Forum:</span>{' '}
                <span className="font-medium text-[#12151C]">{form.jurisdiction}</span>
              </p>
              <p>
                <span className="text-[#687082]">Opposing Party:</span>{' '}
                <span className="font-medium text-[#12151C]">{form.opposingParty}</span>
              </p>
              <p>
                <span className="text-[#687082]">Urgency:</span>{' '}
                <span className="font-medium text-[#12151C]">{form.urgency}</span>
              </p>
              <p>
                <span className="text-[#687082]">Indexed Documents:</span>{' '}
                <span className="font-mono font-medium text-[#12151C] tabular-nums">
                  {form.attachments.length}
                </span>
              </p>
            </div>
          </div>

          <div className="p-4 border border-[#E4E1DA] rounded-md bg-white text-xs sm:text-[13px] text-[#4A5160] leading-relaxed">
            <p className="font-semibold text-[#12151C] mb-1.5">
              Bar Council Compliance &amp; Privilege Notice
            </p>
            <p>
              Submitting this intake form initiates a preliminary conflict-of-interest review by the
              Chambers of Adv. Shivaam Sharma. Transmission of this brief does not by itself create
              an advocate-client relationship, nor constitute solicitation under Bar Council of India
              Rule 36. Your record is encrypted in-browser via AES-256-GCM prior to local vault
              storage.
            </p>
          </div>

          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.consentAccepted}
                onChange={(e) => updateField('consentAccepted', e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#1A2E4C] rounded border-[#E4E1DA]"
              />
              <span className="text-sm text-[#12151C] leading-relaxed">
                I confirm that the details submitted are accurate to the best of my knowledge and I
                acknowledge the conflict-check and confidentiality notice above.
              </span>
            </label>
            {errors.consentAccepted && (
              <p className="mt-2 text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.consentAccepted}</span>
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E4E1DA] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#4A5160] hover:text-[#12151C] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Edit Brief</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isSubmitting ? 'Encrypting Brief…' : 'Encrypt & Submit Intake'}</span>
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
