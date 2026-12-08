import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { ADVOCATE_LOGO_PATH, ADVOCATE_PROFILE } from '../data/practiceData';

interface NavbarProps {
  onNavigateSection: (sectionId: string) => void;
  onOpenBookConsultation: () => void;
  onOpenChamberPortal: () => void;
}

const NAV_LINKS = [
  { id: 'practice-areas', label: 'Practice Areas' },
  { id: 'chambers', label: 'Chambers' },
  { id: 'intake-hub', label: 'Client Intake' },
  { id: 'security-standards', label: 'Security' },
];

export function Navbar({
  onNavigateSection,
  onOpenBookConsultation,
  onOpenChamberPortal,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  const handlePortalClick = () => {
    setMobileOpen(false);
    onOpenChamberPortal();
  };

  const handleCtaClick = () => {
    setMobileOpen(false);
    onOpenBookConsultation();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-[#E4E1DA]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo + Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('top');
          }}
          className="inline-flex items-center gap-2.5 font-editorial text-[21px] sm:text-2xl font-bold tracking-tight text-[#12151C] whitespace-nowrap shrink-0"
        >
          <img
            src={ADVOCATE_LOGO_PATH}
            alt="Advocate Shivaam Sharma Logo"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-[#E4E1DA] bg-white shrink-0"
          />
          <span>{ADVOCATE_PROFILE.displayName}</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5160]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.id);
              }}
              className="py-1 hover:text-[#12151C] transition-colors duration-150 whitespace-nowrap shrink-0 border-b border-transparent hover:border-[#8F6B29]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={handlePortalClick}
            className="py-1 hover:text-[#12151C] transition-colors duration-150 whitespace-nowrap shrink-0 border-b border-transparent hover:border-[#8F6B29] cursor-pointer"
          >
            Chamber Portal
          </button>
        </nav>

        {/* Zone 3: Single primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCtaClick}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Consultation
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#E4E1DA] bg-white text-[#12151C] hover:bg-[#F1EFEA] transition-colors duration-150 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-[#E4E1DA] px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.id);
                }}
                className="min-h-[44px] flex items-center px-3 text-base font-medium text-[#12151C] hover:bg-[#F1EFEA] rounded-md transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={handlePortalClick}
              className="min-h-[44px] flex items-center px-3 text-left text-base font-medium text-[#12151C] hover:bg-[#F1EFEA] rounded-md transition-colors cursor-pointer"
            >
              Chamber Portal
            </button>
            <div className="pt-3 mt-2 border-t border-[#E4E1DA]">
              <button
                type="button"
                onClick={handleCtaClick}
                className="w-full min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#1A2E4C] hover:bg-[#132238] rounded-md transition-colors cursor-pointer"
              >
                Book Consultation
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
