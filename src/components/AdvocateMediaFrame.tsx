import { Scale } from 'lucide-react';
import { useState } from 'react';
import { ADVOCATE_ASSET_PATH } from '../data/practiceData';

const SOURCE_WIDTH = 1080;
const SOURCE_HEIGHT = 2400;

export type AssetCropPreset =
  | 'portrait'
  | 'courtroomStride'
  | 'courtBriefing'
  | 'chamberConference';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
  alt: string;
}

const CROP_PRESETS: Record<AssetCropPreset, CropRect> = {
  portrait: {
    x: 56,
    y: 289,
    w: 166,
    h: 166,
    alt: 'Portrait of Advocate Shivaam Sharma wearing black advocate coat and white Bar Council neckband',
  },
  courtroomStride: {
    x: 364,
    y: 1752,
    w: 350,
    h: 408,
    alt: 'Advocate Shivaam Sharma walking through the court complex corridor in formal advocate attire',
  },
  courtBriefing: {
    x: 364,
    y: 1274,
    w: 350,
    h: 404,
    alt: 'Advocate Shivaam Sharma conferring with associate counsel outside Delhi court premises',
  },
  chamberConference: {
    x: 2,
    y: 1274,
    w: 352,
    h: 404,
    alt: 'Advocates reviewing case briefs together during a chamber consultation session',
  },
};

interface AdvocateMediaFrameProps {
  preset: AssetCropPreset;
  className?: string;
}

export function AdvocateMediaFrame({ preset, className = '' }: AdvocateMediaFrameProps) {
  const [hasError, setHasError] = useState(false);
  const rect = CROP_PRESETS[preset];

  if (hasError) {
    return (
      <div
        className={`relative overflow-hidden bg-[#1A2E4C] text-white flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <Scale className="w-8 h-8 text-[#D6B87C] mb-3" aria-hidden="true" />
        <p className="font-editorial text-lg font-semibold">Adv. Shivaam Sharma</p>
        <p className="text-xs text-slate-300 mt-1">Chambers · Delhi NCR Courts</p>
      </div>
    );
  }

  const widthPct = (SOURCE_WIDTH / rect.w) * 100;
  const heightPct = (SOURCE_HEIGHT / rect.h) * 100;
  const leftPct = -(rect.x / rect.w) * 100;
  const topPct = -(rect.y / rect.h) * 100;

  return (
    <div className={`relative overflow-hidden bg-[#1A202C] ${className}`}>
      <img
        src={ADVOCATE_ASSET_PATH}
        alt={rect.alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        style={{
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          left: `${leftPct}%`,
          top: `${topPct}%`,
        }}
        className="absolute max-w-none select-none pointer-events-none"
      />
    </div>
  );
}
