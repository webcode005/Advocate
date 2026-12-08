import { ArrowRight, Calendar, ExternalLink } from 'lucide-react';
import { ADVOCATE_LOGO_PATH, ADVOCATE_PROFILE } from '../data/practiceData';
import { AdvocateMediaFrame } from './AdvocateMediaFrame';

interface HeroSectionProps {
  onBookConsultation: () => void;
  onStartIntake: () => void;
}

const PRACTICE_METRICS = [
  {
    label: 'Courts of Practice',
    value: 'Delhi High Court & NCR',
    detail: 'Trial, Appellate & Writ Jurisdiction',
  },
  {
    label: 'Intake Encryption',
    value: 'AES-256-GCM',
    detail: 'Web Crypto vault with SHA-256 receipts',
  },
  {
    label: 'Urgent Bail & Stay Review',
    value: 'Under 24 Hours',
    detail: 'Priority conflict check & hearing prep',
  },
  {
    label: 'Consultation Modes',
    value: 'Chamber · Video · Phone',
    detail: 'Scheduled IST slots with .ics invites',
  },
];

export function HeroSection({ onBookConsultation, onStartIntake }: HeroSectionProps) {
  return (
    <section id="top" className="pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Editorial Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs sm:text-[13px] font-medium text-[#687082] tracking-wide">
                Advocate <span aria-hidden="true">·</span> Delhi High Court &amp; District Courts{' '}
                <span aria-hidden="true">·</span> Bar Council Enrolled
              </p>

              <h1
                className="mt-5 font-editorial font-bold text-[#12151C] tracking-tight leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                Principled Litigation and Counsel Built on Courtroom Rigor.
              </h1>

              <p className="mt-6 text-base sm:text-[17px] leading-[1.65] text-[#4A5160] max-w-[62ch]">
                The Chambers of {ADVOCATE_PROFILE.displayName} represent individuals, families, and
                enterprises across criminal defense, property litigation, constitutional writs, and
                commercial disputes. Submit your brief through our encrypted intake system and
                reserve a confirmed consultation slot directly with the chamber.
              </p>

              {/* Hindi Motto — Clean Hairline Box (No thick left accent border) */}
              <div className="mt-7 bg-white border border-[#E4E1DA] rounded-md px-5 py-4 max-w-xl">
                <p className="font-editorial text-xl sm:text-[22px] font-semibold text-[#12151C] leading-snug">
                  “{ADVOCATE_PROFILE.hindiMotto}”
                </p>
                <p className="mt-1.5 text-[13px] text-[#687082]">
                  {ADVOCATE_PROFILE.mottoTranslation}
                </p>
              </div>
            </div>

            {/* Action Cluster: Single Primary CTA + Understated Secondary Link */}
            <div className="mt-8 pt-2 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onBookConsultation}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] text-sm sm:text-[15px] font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Book Consultation</span>
              </button>

              <button
                type="button"
                onClick={onStartIntake}
                className="inline-flex items-center gap-2 py-2.5 px-1 min-h-[44px] text-sm sm:text-[15px] font-medium text-[#1A2E4C] hover:text-[#8F6B29] transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <span>Start Confidential Intake</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right Column: Advocate Editorial Frame */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 bg-white border border-[#E4E1DA] rounded-lg overflow-hidden flex flex-col">
              {/* Main Courtroom Visual */}
              <div className="relative flex-1 min-h-[340px] sm:min-h-[390px] w-full">
                <AdvocateMediaFrame preset="courtroomStride" className="w-full h-full min-h-[340px] sm:min-h-[390px]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12151C]/88 via-[#12151C]/28 to-transparent pointer-events-none" />

                {/* Overlay Advocate Identity Anchor */}
                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 flex items-end gap-4">
                  <img
                    src={ADVOCATE_LOGO_PATH}
                    alt="Portrait of Advocate Shivaam Sharma"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-white object-cover shrink-0 bg-white"
                  />
                  <div className="min-w-0 text-white">
                    <p className="font-editorial text-2xl sm:text-[26px] font-bold leading-tight tracking-wide">
                      {ADVOCATE_PROFILE.fullName}
                    </p>
                    <p className="text-xs sm:text-[13px] text-slate-200 mt-0.5 tracking-wide">
                      Advocate · Lawyer &amp; Law Firm · New Delhi
                    </p>
                  </div>
                </div>
              </div>

              {/* Clean Chamber Verification Footer */}
              <div className="px-5 py-4 bg-white border-t border-[#E4E1DA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4A5160]">
                <span className="font-medium text-[#12151C]">
                  {ADVOCATE_PROFILE.instagramHandle} <span aria-hidden="true">·</span>{' '}
                  {ADVOCATE_PROFILE.facebookName}
                </span>
                <a
                  href={ADVOCATE_PROFILE.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1A2E4C] hover:text-[#8F6B29] transition-colors whitespace-nowrap"
                >
                  <span>Official Profile</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Practice Strip Below Hero Split */}
        <div className="mt-12 bg-white border border-[#E4E1DA] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E1DA]">
          {PRACTICE_METRICS.map((item) => (
            <div key={item.label} className="p-5 sm:p-6">
              <p className="text-xs font-medium text-[#687082]">{item.label}</p>
              <p className="mt-1.5 text-base sm:text-[17px] font-semibold text-[#12151C] tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#687082] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
