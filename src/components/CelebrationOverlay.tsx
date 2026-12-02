import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cake,
  Mail,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { SurpriseId } from '../types/game';
import { CelebrationParticleEmitter } from './CelebrationParticleEmitter';
import { CupidFinaleCanvas, CupidStageLabel } from './CupidFinaleCanvas';
import { ALLU_PHOTO_SRC, FINALE_MEMORY_PHOTOS } from './LoreOrnaments';
import { BirthdayLetterCard } from './surprises/BirthdayLetterCard';
import { InteractiveRealCake } from './surprises/InteractiveRealCake';

type FinaleViewMode = 'intro' | 'real-cake' | 'letter' | 'wishes';

interface CelebrationOverlayProps {
  musicEnabled: boolean;
  smoothMode: boolean;
  onToggleMusic: () => void;
  onCakeCut: () => void;
  onLetterOpened: () => void;
  onOpenSurprise: (id: SurpriseId) => void;
  onClose: () => void;
}

const STAGE_CAPTIONS: Record<CupidStageLabel, { eyebrow: string; title: string; subtitle: string }> = {
  appear: {
    eyebrow: 'a little magic...',
    title: 'A Celestial Cupid Arrives!',
    subtitle: 'Cupid hovers at center stage with your favorite memories...',
  },
  shooting: {
    eyebrow: 'favorite moments',
    title: 'Cupid Shoots Your Memories!',
    subtitle: 'Each photo blooms at center stage before floating into your memory gallery!',
  },
  gallery: {
    eyebrow: 'precious memories',
    title: 'A Floating Memory Gallery!',
    subtitle: 'All your favorite portraits shimmer together before weaving into the cake!',
  },
  combine: {
    eyebrow: 'sweet alchemy',
    title: 'Weaving Into Your Cake...',
    subtitle: 'Your memories glide into three golden tiers upon a glowing pedestal!',
  },
  cake: {
    eyebrow: 'just for you',
    title: 'The Photo Cake Is Born!',
    subtitle: `All ${FINALE_MEMORY_PHOTOS.length} memories shine together on a sweet pastel cake!`,
  },
  transform: {
    eyebrow: 'make a wish',
    title: 'Turning Into Your Real Cake!',
    subtitle: 'Starlight turns to sweet buttercream—get ready to make a wish!',
  },
};

export function CelebrationOverlay({
  musicEnabled,
  smoothMode,
  onToggleMusic,
  onCakeCut,
  onLetterOpened,
  onOpenSurprise,
  onClose,
}: CelebrationOverlayProps) {
  const [stage, setStage] = useState<CupidStageLabel>('appear');
  const [shotCount, setShotCount] = useState<{ current: number; total: number } | null>(null);
  const [viewMode, setViewMode] = useState<FinaleViewMode>('intro');
  const [cakeAlreadyCut, setCakeAlreadyCut] = useState(false);
  const [letterOpened, setLetterOpened] = useState(false);
  const letterTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.setCelebrationMode(true);
    return () => {
      soundEngine.setCelebrationMode(false);
      if (letterTimerRef.current !== null) {
        window.clearTimeout(letterTimerRef.current);
      }
    };
  }, []);

  const handleJumpToRealCake = () => {
    soundEngine.unlock();
    soundEngine.playMagic();
    setViewMode('real-cake');
  };

  const handleCakeCutComplete = () => {
    setCakeAlreadyCut(true);
    onCakeCut();
    if (letterTimerRef.current !== null) {
      window.clearTimeout(letterTimerRef.current);
    }
    letterTimerRef.current = window.setTimeout(() => {
      soundEngine.playMagic();
      setViewMode('letter');
      letterTimerRef.current = null;
    }, 1050);
  };

  const caption = STAGE_CAPTIONS[stage];

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] flex items-center justify-center surprise-bg px-3 py-2 sm:p-4 overflow-y-auto">
      {/* 60fps Pastel Cupid -> Layered Photo Gallery -> 3-Tier Photo Cake -> Starlight Morph Canvas */}
      <CupidFinaleCanvas
        photos={FINALE_MEMORY_PHOTOS}
        smoothMode={smoothMode}
        sequenceKey={0}
        active
        hideForeground={viewMode !== 'intro'}
        onStageChange={setStage}
        onPhotoShot={(current, total) => setShotCount({ current, total })}
        onComplete={() => setViewMode('real-cake')}
      />

      {/* Pastel Sparkling Stars & Confetti Emitter */}
      <CelebrationParticleEmitter
        active={stage === 'cake' || stage === 'transform' || viewMode !== 'intro'}
        smoothMode={smoothMode}
        burstKey={viewMode === 'letter' || viewMode === 'wishes' ? 1 : 0}
      />

      {/* Minimal Top Bar Matching Pastel Theme */}
      <div className="fixed top-[max(0.65rem,env(safe-area-inset-top))] inset-x-3 sm:inset-x-6 z-30 flex items-center justify-between gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            onToggleMusic();
          }}
          className="pointer-events-auto min-h-[40px] px-3.5 py-2 rounded-full bg-white/80 border border-[#f2cdd9] text-xs font-semibold text-[#5a4258] inline-flex items-center gap-1.5 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shadow-sm"
        >
          {musicEnabled ? <Volume2 className="w-4 h-4 text-[#f4688f]" /> : <VolumeX className="w-4 h-4 text-[#8c788a]" />}
          <span>{musicEnabled ? 'Music On' : 'Play Music'}</span>
        </button>

        <div className="flex items-center gap-2 pointer-events-auto">
          {viewMode === 'intro' && (
            <button
              type="button"
              onClick={handleJumpToRealCake}
              className="min-h-[40px] px-4 py-2 rounded-full bg-white/85 border border-[#f2cdd9] text-xs font-semibold text-[#f4688f] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              {stage === 'cake' || stage === 'transform' ? 'Transform Now ✨' : 'Skip to Cake ✨'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Surprise"
            className="min-h-[40px] min-w-[40px] p-2 rounded-full bg-white/80 border border-[#f2cdd9] text-[#6d596e] hover:bg-white transition-colors cursor-pointer flex items-center justify-center shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Live Pastel Caption During Cupid Showcase, Memory Gallery & Photo-Cake Assembly */}
      <AnimatePresence mode="wait">
        {viewMode === 'intro' && (
          <motion.div
            key={stage}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] sm:bottom-6 inset-x-3 z-20 flex justify-center pointer-events-none"
          >
            <div className="rounded-3xl bg-white/95 sm:bg-white/86 sm:backdrop-blur-md border border-[#f2cdd9] px-4 sm:px-7 py-3 sm:py-3.5 max-w-md w-full text-center pointer-events-auto shadow-[0_14px_34px_rgba(128,94,116,0.16)]">
              <div className="flex items-center justify-center gap-1.5 font-script text-lg font-bold text-[#f4688f] tabular-nums leading-none">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {caption.eyebrow}
                  {stage === 'shooting' && shotCount
                    ? ` · ${shotCount.current} / ${shotCount.total}`
                    : ''}
                </span>
              </div>
              <p className="font-editorial text-xl sm:text-2xl font-bold text-[#372c3c] mt-0.5 leading-tight">
                {caption.title}
              </p>
              <p className="text-xs text-[#6d6272] mt-1 leading-relaxed">{caption.subtitle}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real Cake -> Wax-Sealed Envelope & Parchment Letter -> Striped Birthday Celebration */}
      <AnimatePresence mode="wait">
        {viewMode === 'real-cake' && (
          <motion.div
            key="real-cake"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -10 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="lore-scroll relative z-20 w-full max-w-lg rounded-[28px] sm:rounded-[30px] bg-white/94 sm:bg-white/76 sm:backdrop-blur-md border border-[#f4d4df] p-4 sm:p-8 max-h-[86dvh] overflow-y-auto text-center mt-10 shadow-[0_20px_54px_rgba(116,84,104,0.16)]"
          >
            <InteractiveRealCake
              alreadyCut={cakeAlreadyCut}
              hideReplay
              onCakeCut={handleCakeCutComplete}
              extraActions={
                cakeAlreadyCut ? (
                  <button
                    type="button"
                    onClick={() => setViewMode('letter')}
                    className="surprise-btn-pink min-h-[48px] px-7 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Open your letter ✨</span>
                  </button>
                ) : null
              }
            />
          </motion.div>
        )}

        {viewMode === 'letter' && (
          <motion.div
            key="birthday-letter"
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -10 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="lore-scroll relative z-20 w-full max-w-lg rounded-[28px] sm:rounded-[30px] bg-white/94 sm:bg-white/74 sm:backdrop-blur-md border border-[#f4d4df] p-4 sm:p-8 max-h-[86dvh] overflow-y-auto mt-10 shadow-[0_20px_54px_rgba(116,84,104,0.16)]"
          >
            <BirthdayLetterCard
              alreadyOpened={letterOpened}
              onLetterOpened={() => {
                setLetterOpened(true);
                onLetterOpened();
              }}
              closeLabel="One last thing 🎂"
              onClose={() => setViewMode('wishes')}
            />
          </motion.div>
        )}

        {viewMode === 'wishes' && (
          <motion.div
            key="wishes-card"
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="surprise-stripes lore-scroll relative z-20 w-full max-w-md rounded-[28px] sm:rounded-[32px] border border-[#eed9e8] p-6 sm:p-10 max-h-[86dvh] overflow-y-auto text-center mt-10 shadow-[0_22px_56px_rgba(116,84,104,0.18)]"
          >
            <div className="relative z-10">
              {/* Aalu Portrait Medallion */}
              <div className="mx-auto w-24 h-24 rounded-full p-1 bg-gradient-to-br from-[#ff8bb0] via-[#ffe073] to-[#c5b0f5] shadow-[0_10px_24px_rgba(244,104,143,0.28)] mb-3">
                <img
                  src={ALLU_PHOTO_SRC}
                  alt="Aalu"
                  className="w-full h-full rounded-full object-cover border-2 border-white"
                  referrerPolicy="no-referrer"
                />
              </div>

              <p className="font-script text-2xl sm:text-[26px] font-bold text-[#f4688f] leading-none">
                Look who&apos;s having a birthday...
              </p>

              <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#372c3c] mt-1.5 leading-[1.1] text-balance">
                Happy Birthday,
                <br />
                <span className="relative inline-block italic text-[#ff6893] mt-0.5">
                  Aalu
                  <span
                    aria-hidden="true"
                    className="block h-[5px] w-full rounded-full bg-[#ffe17d] -mt-1"
                  />
                </span>{' '}
                <span aria-hidden="true">✨</span>
              </h1>

              {/* Crisp Cream Badge matching Screenshot 4 */}
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/95 border border-[#efe2ea] px-4 py-1.5 text-xs font-semibold text-[#57495c] shadow-[0_4px_14px_rgba(116,84,104,0.08)]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#85d6be] ring-4 ring-[#85d6be]/25" />
                <span>Made With All My Love</span>
              </div>

              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => onOpenSurprise('gift')}
                  className="surprise-btn-pink min-h-[48px] px-8 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>There&apos;s more 🎀</span>
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewMode('letter')}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-white/85 border border-[#f2cdd9] text-xs font-semibold text-[#5a4258] inline-flex items-center gap-1.5 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 text-[#f4688f]" />
                  <span>Read Letter</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('real-cake')}
                  className="min-h-[40px] px-4 py-2 rounded-full bg-white/85 border border-[#f2cdd9] text-xs font-semibold text-[#5a4258] inline-flex items-center gap-1.5 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Cake className="w-3.5 h-3.5 text-[#f4688f]" />
                  <span>View Cake</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
