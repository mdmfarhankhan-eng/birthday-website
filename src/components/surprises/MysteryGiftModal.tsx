import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Gift, Sparkles, X } from 'lucide-react';
import { ALLU_PHOTO_SRC, LoreCorners, LoreDivider } from '../LoreOrnaments';

interface MysteryGiftModalProps {
  alreadyOpened: boolean;
  onGiftOpened: () => void;
  onOpenGallery: () => void;
  onClose: () => void;
}

export function MysteryGiftModal({
  alreadyOpened,
  onGiftOpened,
  onOpenGallery,
  onClose,
}: MysteryGiftModalProps) {
  const [opened, setOpened] = useState(alreadyOpened);

  const handleOpen = () => {
    setOpened(true);
    onGiftOpened();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#372c3c]/30 backdrop-blur-sm p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-stripes relative w-full max-w-lg rounded-[32px] border border-[#eed9e8] p-6 sm:p-8 text-center overflow-hidden shadow-[0_24px_60px_rgba(128,94,116,0.22)]"
      >
        <LoreCorners />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Mystery Gift"
          className="absolute top-4 right-4 z-20 p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="relative z-10">
          <p className="font-script text-2xl font-bold text-[#f4688f]">a little keepsake ✨</p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-0.5">
            The Mystery Gift
          </h2>

          <LoreDivider className="my-3.5 max-w-[180px] mx-auto" />

          <AnimatePresence mode="wait">
            {!opened ? (
              <motion.div
                key="wrapped"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.06 }}
                className="py-5"
              >
                <div className="relative mx-auto w-44 h-44 flex items-center justify-center">
                  <svg
                    className="animate-lore-spin absolute inset-0 w-full h-full text-[#f4a3bf]/70"
                    viewBox="0 0 140 140"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle cx="70" cy="70" r="66" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 6" />
                  </svg>

                  <motion.button
                    type="button"
                    onClick={handleOpen}
                    animate={{ rotate: [0, -2, 2, -2, 0] }}
                    transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
                    className="relative z-10 w-36 h-36 rounded-3xl bg-gradient-to-br from-[#ff9ebb] via-[#d7aefb] to-[#ffe17d] border-2 border-white shadow-[0_14px_30px_rgba(244,104,143,0.28)] flex items-center justify-center cursor-pointer hover:brightness-105 overflow-hidden"
                  >
                    <div className="absolute inset-y-0 w-6 bg-white/85" />
                    <div className="absolute inset-x-0 h-6 bg-white/85" />
                    <Gift className="w-11 h-11 text-[#ff6590] relative z-10" />
                  </motion.button>
                </div>

                <p className="text-sm text-[#5c5061] mt-5">
                  Tap the ribbon-bound box to unwrap your final birthday surprise.
                </p>

                <button
                  type="button"
                  onClick={handleOpen}
                  className="surprise-btn-pink min-h-[48px] mt-5 px-7 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Unwrap Mystery Gift ✨</span>
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="unwrapped"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="mt-3 parchment-paper rounded-2xl p-6"
              >
                <div className="mx-auto w-20 h-20 rounded-full p-[3px] bg-gradient-to-br from-[#ffe17d] via-[#ff8bb0] to-[#c5b0f5] shadow-[0_8px_24px_rgba(244,104,143,0.28)]">
                  <img
                    src={ALLU_PHOTO_SRC}
                    alt="Arushi Keepsake Portrait"
                    className="w-full h-full rounded-full object-cover border-2 border-white"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#372c3c] mt-4">
                  A Promise Under Starlight
                </h3>
                <p className="font-editorial text-sm sm:text-[15px] text-[#574a49] mt-3 leading-relaxed">
                  No treasure in the sky kingdom shines quite as brightly as you do, Arushi. Wherever
                  your dreams carry you next, remember you are endlessly loved, deeply appreciated,
                  and celebrated—not only on your birthday, but every single day.
                </p>
                <p className="font-script text-2xl font-bold text-[#ff6590] mt-4">
                  mappy birthday my favourite Arushi
                </p>

                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="surprise-btn-pink min-h-[46px] mt-6 px-7 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Keep This Forever 🎀
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
