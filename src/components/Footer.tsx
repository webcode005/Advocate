import { ExternalLink } from 'lucide-react';
import { ADVOCATE_LOGO_PATH, ADVOCATE_PROFILE } from '../data/practiceData';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenChamberPortal: () => void;
}

export function Footer({ onNavigateSection, onOpenChamberPortal }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#131822] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Chamber Identity */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={ADVOCATE_LOGO_PATH}
                alt="Chambers of Advocate Shivaam Sharma Logo"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-slate-700 bg-white shrink-0"
              />
              <p className="font-editorial text-2xl font-bold text-white tracking-wide">
                Chambers of {ADVOCATE_PROFILE.displayName}
              </p>
            </div>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {ADVOCATE_PROFILE.designation}
            </p>
            <p className="mt-4 font-editorial text-lg text-[#E3C88F]">
              “{ADVOCATE_PROFILE.hindiMotto}”
            </p>
            <p className="mt-3 text-xs text-slate-400 leading-relaxed">
              {ADVOCATE_PROFILE.chamberLocation}
              <br />
              {ADVOCATE_PROFILE.officeHours}
            </p>
          </div>

          {/* Site Navigation */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-white tracking-wide">Navigation</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                { id: 'practice-areas', label: 'Practice Areas' },
                { id: 'chambers', label: 'Chambers & Workflow' },
                { id: 'intake-hub', label: 'Client Intake & Scheduling' },
                { id: 'security-standards', label: 'Security Architecture' },
              ].map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(item.id);
                    }}
                    className="text-slate-300 hover:text-white transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenChamberPortal}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  Counsel Chamber Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Official Channels & Legal Notice */}
          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-white tracking-wide">Official Channels</p>
            <div className="mt-4 flex flex-col gap-2.5 text-sm">
              <a
                href={ADVOCATE_PROFILE.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
              >
                <span>Instagram · {ADVOCATE_PROFILE.instagramHandle}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href={ADVOCATE_PROFILE.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
              >
                <span>Facebook · {ADVOCATE_PROFILE.facebookName}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">
              <p className="font-medium text-slate-300 mb-1">Bar Council Informational Notice</p>
              <p>
                Pursuant to Bar Council of India rules, this portal provides general informational
                resources and appointment scheduling upon user request. It does not constitute
                advertisement, personal communication, or solicitation of legal work.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            © {year} Chambers of {ADVOCATE_PROFILE.displayName}. All rights reserved.
          </p>
          <p>New Delhi &amp; NCR · Strictly Confidential Client Portal</p>
        </div>
      </div>
    </footer>
  );
}
