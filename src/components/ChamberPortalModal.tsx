import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Lock,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { downloadConsultationIcs, formatDisplayDate } from '../lib/calendar';
import {
  APPOINTMENT_STATUS_OPTIONS,
  DEFAULT_CHAMBER_PASSCODE,
  downloadRedactedCsv,
  INTAKE_STATUS_OPTIONS,
  updateChamberPasscode,
  verifyChamberPasscode,
} from '../lib/vault';
import {
  AppointmentStatus,
  ClientIntakeRecord,
  ConsultationAppointment,
  IntakeStatus,
} from '../types/legal';

interface ChamberPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  intakes: ClientIntakeRecord[];
  appointments: ConsultationAppointment[];
  onUpdateIntakeStatus: (id: string, status: IntakeStatus) => Promise<void>;
  onDeleteIntake: (id: string) => Promise<void>;
  onUpdateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
}

type PortalTab = 'intakes' | 'appointments' | 'security';

export function ChamberPortalModal({
  isOpen,
  onClose,
  intakes,
  appointments,
  onUpdateIntakeStatus,
  onDeleteIntake,
  onUpdateAppointmentStatus,
  onDeleteAppointment,
}: ChamberPortalModalProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>('intakes');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Passcode rotation state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinUpdateMsg, setPinUpdateMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const filteredIntakes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return intakes;
    return intakes.filter(
      (i) =>
        i.fullName.toLowerCase().includes(q) ||
        i.referenceCode.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.opposingParty.toLowerCase().includes(q)
    );
  }, [intakes, searchQuery]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...appointments].sort((a, b) =>
      `${a.dateIso} ${a.timeSlot}`.localeCompare(`${b.dateIso} ${b.timeSlot}`)
    );
    if (!q) return sorted;
    return sorted.filter(
      (a) =>
        a.clientName.toLowerCase().includes(q) ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [appointments, searchQuery]);

  if (!isOpen) return null;

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const valid = await verifyChamberPasscode(pinInput);
    if (!valid) {
      setPinError('Invalid chamber passcode. Please try again.');
      return;
    }
    setIsUnlocked(true);
    setPinInput('');
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setPinInput('');
    setPendingDeleteId(null);
  };

  const handleChangePasscode = async (e: FormEvent) => {
    e.preventDefault();
    setPinUpdateMsg(null);
    if (newPin.trim().length < 4) {
      setPinUpdateMsg({ type: 'err', text: 'New passcode must be at least 4 characters.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinUpdateMsg({ type: 'err', text: 'Passcodes do not match.' });
      return;
    }
    await updateChamberPasscode(newPin);
    setNewPin('');
    setConfirmPin('');
    setPinUpdateMsg({
      type: 'ok',
      text: 'Chamber passcode updated and stored as a salted SHA-256 digest.',
    });
  };

  const pendingReviewCount = intakes.filter((i) => i.status === IntakeStatus.NEW).length;
  const confirmedAptsCount = appointments.filter(
    (a) => a.status === AppointmentStatus.CONFIRMED
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chamber-portal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#12151C]/70 backdrop-blur-xs"
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#F8F7F4] border border-[#E4E1DA] rounded-lg overflow-hidden flex flex-col">
        {/* Top Modal Bar */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E4E1DA] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="chamber-portal-title"
              className="font-editorial text-2xl font-bold text-[#12151C] truncate"
            >
              Counsel Chamber Portal
            </h2>
            <p className="text-xs text-[#687082]">
              AES-256-GCM Encrypted Client Intakes &amp; Consultation Docket
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isUnlocked && (
              <button
                type="button"
                onClick={handleLock}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#12151C] bg-[#F1EFEA] hover:bg-[#E4E1DA] rounded-md cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lock Vault</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chamber portal"
              className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-[#E4E1DA] bg-white text-[#4A5160] hover:text-[#12151C] hover:bg-[#F1EFEA] cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!isUnlocked ? (
            <form
              onSubmit={handleUnlock}
              className="max-w-md mx-auto my-8 bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-7"
            >
              <div className="flex items-center gap-2.5 text-[#1A2E4C]">
                <KeyRound className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h3 className="font-editorial text-2xl font-bold text-[#12151C]">
                  Unlock Encrypted Vault
                </h3>
              </div>
              <p className="mt-2 text-sm text-[#4A5160] leading-relaxed">
                Enter the chamber passcode to inspect decrypted client intake briefs, conflict
                screening flags, and confirmed consultations.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="chamber-pin"
                  className="block text-xs font-medium text-[#4A5160] mb-1.5"
                >
                  Chamber Passcode
                </label>
                <input
                  id="chamber-pin"
                  type="password"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Enter passcode"
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
                />
                {pinError && (
                  <p className="mt-2 text-xs text-red-700 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{pinError}</span>
                  </p>
                )}
                <p className="mt-2 text-xs text-[#687082]">
                  Default evaluation passcode:{' '}
                  <span className="font-mono font-semibold text-[#12151C]">
                    {DEFAULT_CHAMBER_PASSCODE}
                  </span>{' '}
                  (changeable inside Portal Security).
                </p>
              </div>

              <button
                type="submit"
                className="mt-5 w-full min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer"
              >
                Unlock Chamber Portal
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Metrics Row */}
              <div className="bg-white border border-[#E4E1DA] rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E1DA]">
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-[#687082]">Total Encrypted Intakes</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#12151C] tabular-nums">
                    {intakes.length}
                  </p>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-[#687082]">Pending Conflict Review</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#12151C] tabular-nums">
                    {pendingReviewCount}
                  </p>
                </div>
                <div className="p-4 sm:p-5">
                  <p className="text-xs text-[#687082]">Confirmed Consultations</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#12151C] tabular-nums">
                    {confirmedAptsCount}
                  </p>
                </div>
              </div>

              {/* Controls Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div
                  role="tablist"
                  aria-label="Chamber portal views"
                  className="inline-flex items-center p-1 bg-white border border-[#E4E1DA] rounded-md self-start"
                >
                  {(
                    [
                      { id: 'intakes', label: `Intakes (${intakes.length})` },
                      { id: 'appointments', label: `Schedule (${appointments.length})` },
                      { id: 'security', label: 'Portal Security' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-[#1A2E4C] text-white'
                          : 'text-[#4A5160] hover:text-[#12151C]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab !== 'security' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 sm:w-64">
                      <Search
                        className="w-4 h-4 text-[#687082] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search client, ref, matter…"
                        className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E1DA] rounded-md text-[#12151C]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadRedactedCsv(intakes, appointments)}
                      disabled={intakes.length === 0 && appointments.length === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-[#12151C] bg-white border border-[#E4E1DA] hover:bg-[#F1EFEA] disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Download CSV</span>
                    </button>
                  </div>
                )}
              </div>

              {/* TAB 1: INTAKES */}
              {activeTab === 'intakes' && (
                <div className="space-y-4">
                  {filteredIntakes.length === 0 ? (
                    <div className="bg-white border border-[#E4E1DA] rounded-lg p-10 text-center">
                      <FileText
                        className="w-7 h-7 text-[#687082] mx-auto mb-3"
                        aria-hidden="true"
                      />
                      <p className="font-editorial text-xl font-bold text-[#12151C]">
                        No Client Intake Records Found
                      </p>
                      <p className="mt-1 text-sm text-[#687082]">
                        Submitted client briefs are encrypted automatically and will appear here for
                        conflict review.
                      </p>
                    </div>
                  ) : (
                    filteredIntakes.map((intake) => (
                      <article
                        key={intake.id}
                        className="bg-white border border-[#E4E1DA] rounded-lg p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div>
                            <p className="text-xs text-[#687082] font-mono tabular-nums">
                              {intake.referenceCode} <span aria-hidden="true">·</span>{' '}
                              {new Date(intake.submittedAt).toLocaleString('en-IN')}
                            </p>
                            <h3 className="mt-1 font-editorial text-xl font-bold text-[#12151C]">
                              {intake.fullName} — {intake.category}
                            </h3>
                            <p className="mt-1 text-xs text-[#4A5160]">
                              {intake.email} <span aria-hidden="true">·</span> {intake.phone}{' '}
                              <span aria-hidden="true">·</span> {intake.jurisdiction}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Status for ${intake.referenceCode}`}
                              value={intake.status}
                              onChange={(e) =>
                                onUpdateIntakeStatus(intake.id, e.target.value as IntakeStatus)
                              }
                              className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
                            >
                              {INTAKE_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            {pendingDeleteId === intake.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteIntake(intake.id);
                                    setPendingDeleteId(null);
                                  }}
                                  className="px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer whitespace-nowrap"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(null)}
                                  className="px-2 py-1.5 min-h-[38px] text-xs text-[#4A5160] hover:text-[#12151C] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(intake.id)}
                                aria-label={`Delete intake ${intake.referenceCode}`}
                                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E1DA] text-[#687082] hover:text-red-700 hover:border-red-200 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>

                        {intake.conflictFlag && (
                          <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              Potential Conflict Alert: Opposing party “{intake.opposingParty}”
                              matches an existing client record. Verify manually before review.
                            </span>
                          </div>
                        )}

                        <div className="text-sm text-[#12151C] bg-[#F8F7F4] border border-[#E4E1DA] rounded-md p-3.5 leading-relaxed">
                          {intake.summary}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#687082] pt-2 border-t border-[#E4E1DA]">
                          <span>
                            Opposing Party:{' '}
                            <strong className="text-[#12151C]">{intake.opposingParty}</strong>
                            {intake.caseNumber ? ` · Case/FIR: ${intake.caseNumber}` : ''}
                          </span>
                          <span className="font-mono">
                            SHA-256: {intake.integrityHash.slice(0, 18)}… ·{' '}
                            {intake.attachments.length} file(s) indexed
                          </span>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}

              {/* TAB 2: APPOINTMENTS */}
              {activeTab === 'appointments' && (
                <div className="space-y-4">
                  {filteredAppointments.length === 0 ? (
                    <div className="bg-white border border-[#E4E1DA] rounded-lg p-10 text-center">
                      <Calendar
                        className="w-7 h-7 text-[#687082] mx-auto mb-3"
                        aria-hidden="true"
                      />
                      <p className="font-editorial text-xl font-bold text-[#12151C]">
                        No Consultations Scheduled
                      </p>
                      <p className="mt-1 text-sm text-[#687082]">
                        Booked IST consultation slots will appear here with .ics calendar export.
                      </p>
                    </div>
                  ) : (
                    filteredAppointments.map((apt) => (
                      <article
                        key={apt.id}
                        className="bg-white border border-[#E4E1DA] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs font-mono text-[#8F6B29] tabular-nums">
                            {apt.bookingCode} <span aria-hidden="true">·</span>{' '}
                            {formatDisplayDate(apt.dateIso)} at {apt.timeSlot} IST
                          </p>
                          <h3 className="mt-1 font-editorial text-xl font-bold text-[#12151C]">
                            {apt.clientName} — {apt.category}
                          </h3>
                          <p className="mt-1 text-xs text-[#4A5160]">
                            {apt.mode} <span aria-hidden="true">·</span> {apt.clientPhone}{' '}
                            <span aria-hidden="true">·</span> {apt.clientEmail}
                          </p>
                          {(apt.intakeReferenceCode || apt.notes) && (
                            <p className="mt-1.5 text-xs text-[#687082]">
                              {apt.intakeReferenceCode ? `Ref: ${apt.intakeReferenceCode}` : ''}
                              {apt.intakeReferenceCode && apt.notes ? ' · ' : ''}
                              {apt.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => downloadConsultationIcs(apt)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-[#1A2E4C] bg-[#F8F7F4] border border-[#E4E1DA] hover:bg-[#F1EFEA] rounded-md cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>.ics</span>
                          </button>

                          <select
                            aria-label={`Status for ${apt.bookingCode}`}
                            value={apt.status}
                            onChange={(e) =>
                              onUpdateAppointmentStatus(
                                apt.id,
                                e.target.value as AppointmentStatus
                              )
                            }
                            className="min-h-[38px] px-2.5 py-1.5 text-xs font-medium bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
                          >
                            {APPOINTMENT_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          {pendingDeleteId === apt.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteAppointment(apt.id);
                                  setPendingDeleteId(null);
                                }}
                                className="px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer whitespace-nowrap"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2 py-1.5 min-h-[38px] text-xs text-[#4A5160] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(apt.id)}
                              aria-label={`Delete appointment ${apt.bookingCode}`}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E1DA] text-[#687082] hover:text-red-700 hover:border-red-200 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: PORTAL SECURITY */}
              {activeTab === 'security' && (
                <form
                  onSubmit={handleChangePasscode}
                  className="max-w-lg bg-white border border-[#E4E1DA] rounded-lg p-6 space-y-4"
                >
                  <h3 className="font-editorial text-2xl font-bold text-[#12151C]">
                    Update Chamber Passcode
                  </h3>
                  <p className="text-sm text-[#4A5160]">
                    Replace the default evaluation passcode with a custom chamber PIN or passphrase.
                    Stored locally as a salted SHA-256 digest.
                  </p>

                  <div>
                    <label
                      htmlFor="new-pin"
                      className="block text-xs font-medium text-[#4A5160] mb-1"
                    >
                      New Passcode (Min. 4 characters)
                    </label>
                    <input
                      id="new-pin"
                      type="password"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-pin"
                      className="block text-xs font-medium text-[#4A5160] mb-1"
                    >
                      Confirm New Passcode
                    </label>
                    <input
                      id="confirm-pin"
                      type="password"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-[#F8F7F4] border border-[#E4E1DA] rounded-md text-[#12151C]"
                    />
                  </div>

                  {pinUpdateMsg && (
                    <p
                      className={`text-xs flex items-center gap-1.5 ${
                        pinUpdateMsg.type === 'ok' ? 'text-[#1A2E4C]' : 'text-red-700'
                      }`}
                    >
                      {pinUpdateMsg.type === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{pinUpdateMsg.text}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md cursor-pointer"
                  >
                    Save New Passcode
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
