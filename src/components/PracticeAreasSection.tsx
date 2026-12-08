import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { PRACTICE_AREAS } from '../data/practiceData';
import { MatterCategory } from '../types/legal';

interface PracticeAreasSectionProps {
  onSelectMatterForIntake: (category: MatterCategory) => void;
}

type PracticeFilter = 'All' | 'Litigation' | 'Advisory';

const FILTERS: { value: PracticeFilter; label: string }[] = [
  { value: 'All', label: 'All Practice Areas' },
  { value: 'Litigation', label: 'Court Litigation' },
  { value: 'Advisory', label: 'Advisory & Corporate' },
];

export function PracticeAreasSection({ onSelectMatterForIntake }: PracticeAreasSectionProps) {
  const [activeFilter, setActiveFilter] = useState<PracticeFilter>('All');

  const visibleAreas =
    activeFilter === 'All'
      ? PRACTICE_AREAS
      : PRACTICE_AREAS.filter((area) => area.group === activeFilter);

  return (
    <section
      id="practice-areas"
      className="py-16 sm:py-20 lg:py-24 border-t border-[#E4E1DA] bg-[#F1EFEA]/55"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header & Segmented Filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#8F6B29]">
              Core Capabilities <span aria-hidden="true">·</span> Trial &amp; Appellate Representation
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl font-bold text-[#12151C] tracking-tight text-balance">
              Focused Representation Across Five Legal Disciplines
            </h2>
          </div>

          {/* Interactive Segmented Control */}
          <div
            role="tablist"
            aria-label="Filter practice areas"
            className="inline-flex items-center p-1 bg-white border border-[#E4E1DA] rounded-md self-start md:self-auto"
          >
            {FILTERS.map((filter) => {
              const isActive = activeFilter === filter.value;
              return (
                <button
                  key={filter.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1A2E4C] text-white'
                      : 'text-[#4A5160] hover:text-[#12151C]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {visibleAreas.map((area) => {
            const spanClass =
              activeFilter === 'All' && area.featured ? 'lg:col-span-2' : 'lg:col-span-1';

            return (
              <article
                key={area.id}
                className={`bg-white border border-[#E4E1DA] rounded-lg p-6 sm:p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#1A2E4C]/40 ${spanClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs text-[#687082]">
                    <span className="font-mono font-medium text-[#8F6B29] tabular-nums">
                      {area.index}
                    </span>
                    <span>
                      {area.group} <span aria-hidden="true">·</span> {area.forums}
                    </span>
                  </div>

                  <h3 className="mt-3 font-editorial text-2xl font-bold text-[#12151C] leading-snug">
                    {area.title}
                  </h3>

                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#4A5160]">
                    {area.summary}
                  </p>

                  <ul className="mt-5 pt-4 border-t border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[13px] text-[#12151C]">
                    {area.keyProceedings.map((proc) => (
                      <li key={proc} className="flex items-start gap-2">
                        <span className="text-[#8F6B29] font-semibold" aria-hidden="true">
                          —
                        </span>
                        <span>{proc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E4E1DA] flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectMatterForIntake(area.category)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#1A2E4C] hover:text-[#8F6B29] transition-colors duration-150 min-h-[40px] cursor-pointer whitespace-nowrap"
                  >
                    <span>Start Intake for This Matter</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
