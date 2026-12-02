import { useState } from 'react';

export const ALLU_PHOTO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-11-30_at_10.08.28_PM_0fe1f34b.jpeg';

export const FINALE_MEMORY_PHOTOS: string[] = [
  '/assets/aistudio/1_1c186a00.jpeg',
  '/assets/aistudio/2_1477cc41.jpeg',
  '/assets/aistudio/3_1477cc41.jpeg',
  '/assets/aistudio/4_22e40712.jpeg',
  '/assets/aistudio/5_ecc590f8.jpeg',
  '/assets/aistudio/6_e7f0a5c7.jpeg',
  '/assets/aistudio/7_caace3ff.jpeg',
  '/assets/aistudio/8_68a879c6.jpeg',
  '/assets/aistudio/9_e5b24a62.jpeg',
  '/assets/aistudio/10_55d725bb.jpeg',
  '/assets/aistudio/11_c09ceb9d.jpeg',
  '/assets/aistudio/12_8ead5852.jpeg',
  '/assets/aistudio/13_c8abc413.jpeg',
];

export function LoreCorners({ color = 'rgba(244, 104, 143, 0.38)' }: { color?: string }) {
  return (
    <div className="pointer-events-none absolute inset-2 z-0" aria-hidden="true">
      {/* Top Left */}
      <svg className="absolute top-0 left-0 w-5 h-5" viewBox="0 0 24 24" fill="none">
        <path d="M2 14V4C2 2.9 2.9 2 4 2H14" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="5.5" cy="5.5" r="1.5" fill={color} />
      </svg>
      {/* Top Right */}
      <svg className="absolute top-0 right-0 w-5 h-5" viewBox="0 0 24 24" fill="none">
        <path d="M22 14V4C22 2.9 21.1 2 20 2H10" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="18.5" cy="5.5" r="1.5" fill={color} />
      </svg>
      {/* Bottom Left */}
      <svg className="absolute bottom-0 left-0 w-5 h-5" viewBox="0 0 24 24" fill="none">
        <path d="M2 10V20C2 21.1 2.9 22 4 22H14" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="5.5" cy="18.5" r="1.5" fill={color} />
      </svg>
      {/* Bottom Right */}
      <svg className="absolute bottom-0 right-0 w-5 h-5" viewBox="0 0 24 24" fill="none">
        <path d="M22 10V20C22 21.1 21.1 22 20 22H10" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="18.5" cy="18.5" r="1.5" fill={color} />
      </svg>
    </div>
  );
}

export function LoreDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#f2cdd9] to-[#ff8bb0]/55" />
      <svg className="w-3.5 h-3.5 text-[#ffb84d] shrink-0" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2L8 0Z" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#f2cdd9] to-[#ff8bb0]/55" />
    </div>
  );
}

export function AlluTokenAvatar({
  sizeClass = 'w-4 h-4',
  ringClass = 'border-[#ff9ebb]',
}: {
  sizeClass?: string;
  ringClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden border ${ringClass} bg-gradient-to-br from-[#ff8bb0] to-[#ffe17d] shrink-0 ${sizeClass}`}
    >
      {!failed ? (
        <img
          src={ALLU_PHOTO_SRC}
          alt="Aalu token"
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-[9px] font-bold text-[#372c3c]">A</span>
      )}
    </span>
  );
}
