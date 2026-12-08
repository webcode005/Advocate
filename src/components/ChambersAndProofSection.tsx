import { ADVOCATE_PROFILE, CHAMBER_WORKFLOW, CLIENT_PERSPECTIVES } from '../data/practiceData';
import { AdvocateMediaFrame } from './AdvocateMediaFrame';

export function ChambersAndProofSection() {
  return (
    <section id="chambers" className="py-16 sm:py-20 lg:py-24 border-t border-[#E4E1DA] bg-[#F8F7F4]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Row: Courtroom Presence & Representation Standard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left: Authentic Courtroom Visual Diptych */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4 items-stretch">
            <div className="bg-white border border-[#E4E1DA] rounded-lg overflow-hidden flex flex-col">
              <AdvocateMediaFrame preset="courtBriefing" className="w-full aspect-[4/5] flex-1" />
              <div className="px-3.5 py-3 text-xs text-[#4A5160] border-t border-[#E4E1DA]">
                Pre-hearing brief conference · Delhi Courts
              </div>
            </div>
            <div className="bg-white border border-[#E4E1DA] rounded-lg overflow-hidden flex flex-col">
              <AdvocateMediaFrame preset="chamberConference" className="w-full aspect-[4/5] flex-1" />
              <div className="px-3.5 py-3 text-xs text-[#4A5160] border-t border-[#E4E1DA]">
                Chamber consultation with associate counsel
              </div>
            </div>
          </div>

          {/* Right: Chamber Workflow */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#8F6B29]">
                Chambers &amp; Procedure <span aria-hidden="true">·</span> {ADVOCATE_PROFILE.chamberLocation}
              </p>
              <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#12151C] tracking-tight text-balance">
                Structured Case Preparation From First Inquiry to Final Order
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#4A5160]">
                Every matter accepted by the chamber undergoes disciplined chronology verification,
                conflict screening, and statutory research before a single pleading is placed on
                record.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {CHAMBER_WORKFLOW.map((stage) => (
                <div
                  key={stage.step}
                  className="bg-white border border-[#E4E1DA] rounded-lg p-5"
                >
                  <p className="font-mono text-xs font-medium text-[#8F6B29] tabular-nums">
                    {stage.step}
                  </p>
                  <h3 className="mt-2 font-editorial text-xl font-bold text-[#12151C]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A5160]">{stage.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Claim-to-Proof Adjacency: Attributable Client Perspectives */}
        <div className="mt-16 pt-12 border-t border-[#E4E1DA]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#8F6B29]">
                Representative Matter Outcomes <span aria-hidden="true">·</span> Client Perspectives
              </p>
              <h3 className="mt-2 font-editorial text-2xl sm:text-3xl font-bold text-[#12151C]">
                Measured Execution Under Courtroom Deadlines
              </h3>
            </div>
            <p className="text-xs text-[#687082] max-w-sm">
              Prior outcomes reflect specific case facts and do not guarantee similar results in
              subsequent proceedings.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {CLIENT_PERSPECTIVES.map((item) => (
              <figure
                key={item.id}
                className="bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-[#687082]">
                    {item.matterType} <span aria-hidden="true">·</span>{' '}
                    <span className="text-[#1A2E4C]">{item.outcome}</span>
                  </p>
                  <blockquote className="mt-4 text-sm sm:text-[15px] leading-[1.7] text-[#12151C]">
                    “{item.quote}”
                  </blockquote>
                </div>

                <figcaption className="mt-6 pt-4 border-t border-[#E4E1DA] text-xs sm:text-[13px] text-[#4A5160]">
                  <span className="font-semibold text-[#12151C]">{item.author}</span>{' '}
                  <span aria-hidden="true">·</span> {item.role}, {item.organization}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
