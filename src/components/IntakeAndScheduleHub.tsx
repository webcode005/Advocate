import { Clock, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { ADVOCATE_PROFILE } from '../data/practiceData';
import {
  ClientIntakeRecord,
  ConsultationAppointment,
  MatterCategory,
} from '../types/legal';
import { ClientIntakeForm } from './ClientIntakeForm';
import { ConsultationScheduler } from './ConsultationScheduler';

export type HubTab = 'intake' | 'schedule';

interface IntakeAndScheduleHubProps {
  activeTab: HubTab;
  onChangeTab: (tab: HubTab) => void;
  preselectedCategory: MatterCategory;
  intakes: ClientIntakeRecord[];
  appointments: ConsultationAppointment[];
  linkedIntakeForSchedule: ClientIntakeRecord | null;
  onIntakeSubmitted: (record: ClientIntakeRecord) => Promise<void>;
  onProceedToSchedule: (record: ClientIntakeRecord) => void;
  onAppointmentBooked: (appointment: ConsultationAppointment) => Promise<void>;
}

export function IntakeAndScheduleHub({
  activeTab,
  onChangeTab,
  preselectedCategory,
  intakes,
  appointments,
  linkedIntakeForSchedule,
  onIntakeSubmitted,
  onProceedToSchedule,
  onAppointmentBooked,
}: IntakeAndScheduleHubProps) {
  return (
    <section
      id="intake-hub"
      className="py-16 sm:py-20 lg:py-24 border-t border-[#E4E1DA] bg-[#F1EFEA]/65"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Primary Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#8F6B29]">
              Direct Chamber Desk <span aria-hidden="true">·</span> Encrypted Client Onboarding
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#12151C] tracking-tight text-balance">
              Submit a Confidential Brief or Reserve a Consultation
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Client onboarding tools"
            className="inline-flex items-center p-1 bg-white border border-[#E4E1DA] rounded-md self-start md:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'intake'}
              onClick={() => onChangeTab('intake')}
              className={`px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'intake'
                  ? 'bg-[#1A2E4C] text-white'
                  : 'text-[#4A5160] hover:text-[#12151C]'
              }`}
            >
              Client Intake Form
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'schedule'}
              onClick={() => onChangeTab('schedule')}
              className={`px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'schedule'
                  ? 'bg-[#1A2E4C] text-white'
                  : 'text-[#4A5160] hover:text-[#12151C]'
              }`}
            >
              Schedule Consultation
            </button>
          </div>
        </div>

        {/* 2-Column Workspace Grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            {activeTab === 'intake' ? (
              <ClientIntakeForm
                preselectedCategory={preselectedCategory}
                existingIntakes={intakes}
                onIntakeSubmitted={onIntakeSubmitted}
                onProceedToSchedule={onProceedToSchedule}
              />
            ) : (
              <ConsultationScheduler
                existingAppointments={appointments}
                linkedIntake={linkedIntakeForSchedule}
                defaultCategory={preselectedCategory}
                onAppointmentBooked={onAppointmentBooked}
              />
            )}
          </div>

          {/* Right Column: Chamber Desk Information */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-[#E4E1DA] rounded-lg p-6">
              <h3 className="font-editorial text-2xl font-bold text-[#12151C]">
                Chamber Desk Details
              </h3>
              <div className="mt-5 space-y-4 text-sm text-[#4A5160]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#8F6B29] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#12151C]">Chamber Jurisdiction</p>
                    <p className="mt-0.5 leading-relaxed">{ADVOCATE_PROFILE.chamberLocation}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-4 border-t border-[#E4E1DA]">
                  <Clock className="w-4 h-4 text-[#8F6B29] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#12151C]">Consultation Hours</p>
                    <p className="mt-0.5">{ADVOCATE_PROFILE.officeHours}</p>
                    <p className="mt-1 text-xs text-[#687082]">{ADVOCATE_PROFILE.emergencyHours}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-4 border-t border-[#E4E1DA]">
                  <ShieldCheck
                    className="w-4 h-4 text-[#8F6B29] shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium text-[#12151C]">Preparation Checklist</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#4A5160]">
                      <li>— Copies of legal notices, FIR, or court orders</li>
                      <li>— Chronological list of key dates and parties</li>
                      <li>— Any prior correspondence or agreements</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#131822] text-white rounded-lg p-6">
              <div className="flex items-center gap-2 text-xs font-medium text-[#D6B87C]">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Client-Side Encryption Active</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-200 tracking-wide">
                All intake briefs and bookings submitted on this device are encrypted using the Web
                Crypto API (AES-256-GCM) with SHA-256 tamper-evident digests before storage.
              </p>
              <p className="mt-3 text-xs text-slate-400">
                Counsel can review and manage encrypted records inside the passcode-protected
                Chamber Portal.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
