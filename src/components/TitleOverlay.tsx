import { motion } from 'motion/react';
import { Play, Sparkles } from 'lucide-react';
import { ALLU_PHOTO_SRC, LoreCorners, LoreDivider } from './LoreOrnaments';

interface TitleOverlayProps {
  hasProgress: boolean;
  onStart: () => void;
}

export function TitleOverlay({ hasProgress, onStart }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-40 h-[100dvh] flex items-center justify-center bg-[#fdf2f7]/80 sm:bg-[#fdf2f7]/65 sm:backdrop-blur-[5px] p-3 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-stripes lore-scroll relative w-full max-w-xl rounded-[28px] sm:rounded-[32px] border border-[#eed9e8] p-5 sm:p-10 max-h-[90dvh] overflow-y-auto text-center shadow-[0_24px_60px_rgba(128,94,116,0.18)]"
      >
        <LoreCorners />

        {/* Pastel Portrait Halo */}
        <div className="relative mx-auto w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center mb-4">
          {/* Outer celestial astrolabe ring */}
          <svg
            className="animate-lore-spin absolute inset-0 w-full h-full text-[#f4a3bf]/70"
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="56" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 6" />
            <circle cx="60" cy="4" r="2.4" fill="#ff6893" />
            <circle cx="116" cy="60" r="2" fill="#ffb84d" />
            <circle cx="60" cy="116" r="2.4" fill="#b8a4f5" />
            <circle cx="4" cy="60" r="2" fill="#85d6be" />
          </svg>

          {/* Inner counter-rotating ring */}
          <svg
            className="animate-lore-spin-reverse absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] text-[#c5b0f5]/65"
            viewBox="0 0 100 100"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1" />
          </svg>

          {/* Aalu Portrait Medallion */}
          <div className="animate-lore-float relative z-10 w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-gradient-to-br from-[#ff8bb0] via-[#ffe073] to-[#c5b0f5] shadow-[0_10px_28px_rgba(244,104,143,0.3)]">
            <img
              src={ALLU_PHOTO_SRC}
              alt="Aalu"
              className="w-full h-full rounded-full object-cover border-2 border-white"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        <p className="font-script text-2xl sm:text-[26px] font-bold text-[#f4688f] leading-none">
          a magical birthday story...
        </p>

        <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#372c3c] mt-1.5 leading-tight text-balance">
          Aalu&apos;s Birthday{' '}
          <span className="relative inline-block italic text-[#ff6893]">
            Adventure
            <span
              aria-hidden="true"
              className="block h-[5px] w-full rounded-full bg-[#ffe17d] -mt-1"
            />
          </span>
        </h1>

        <LoreDivider className="my-4 max-w-xs mx-auto" />

        <p className="text-sm sm:text-[15px] text-[#5c5061] leading-relaxed max-w-md mx-auto">
          Wander through sunlit pastel sanctuaries, gather glowing memories and glass crystals for
          Love Coins 💗, and make a birthday wish beneath the sky domes.
        </p>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onStart}
            className="surprise-btn-pink min-h-[48px] px-9 py-3 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasProgress ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Continue Adventure ✨</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Begin Adventure ✨</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
