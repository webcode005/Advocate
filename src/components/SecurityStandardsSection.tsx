const SECURITY_CONTROLS = [
  {
    index: '01.',
    title: 'Web Crypto AES-256-GCM Storage Encryption',
    detail:
      'Sensitive client intake briefs and appointment records are encrypted on-device with 256-bit AES-GCM and unique 96-bit initialization vectors before persisting to browser storage.',
  },
  {
    index: '02.',
    title: 'SHA-256 Brief & Document Fingerprinting',
    detail:
      'Every submitted brief and optional document attachment generates a deterministic SHA-256 cryptographic digest so counsel and clients share a verifiable integrity receipt.',
  },
  {
    index: '03.',
    title: 'Strict XSS Sanitization & Replay Guards',
    detail:
      'All form fields enforce strict length limits, HTML/script stripping, regex schema validation, cryptographic submission nonces, honeypot traps, and sliding-window rate limits.',
  },
  {
    index: '04.',
    title: 'Conflict Screening & Passcode-Locked Portal',
    detail:
      'Opposing party names are screened automatically against chamber records, and counsel review tools remain locked behind a SHA-256 hashed chamber passcode.',
  },
];

export function SecurityStandardsSection() {
  return (
    <section
      id="security-standards"
      className="py-16 sm:py-20 lg:py-24 border-t border-[#E4E1DA] bg-[#F8F7F4]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#8F6B29]">
            Information Security <span aria-hidden="true">·</span> Confidentiality Engineering
          </p>
          <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#12151C] tracking-tight text-balance">
            Built Around Modern Security Standards for Legal Intake
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#4A5160] leading-relaxed">
            Client communications demand verifiable confidentiality from the first keystroke. These
            safeguards operate natively inside every intake and scheduling workflow on this portal.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {SECURITY_CONTROLS.map((item) => (
            <div
              key={item.index}
              className="bg-white border border-[#E4E1DA] rounded-lg p-6"
            >
              <p className="font-mono text-xs font-medium text-[#8F6B29] tabular-nums">
                {item.index}
              </p>
              <h3 className="mt-2 font-editorial text-2xl font-bold text-[#12151C]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4A5160]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
