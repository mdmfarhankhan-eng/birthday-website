import { motion } from 'motion/react';
import { Compass, MapPin, Sparkles, X } from 'lucide-react';
import { AREA_ORDER, AREAS } from '../data/levels';
import { AreaId, GameProgressState } from '../types/game';
import { LoreCorners, LoreDivider } from './LoreOrnaments';

interface JourneyModalProps {
  progress: GameProgressState;
  onTravel: (areaId: AreaId) => void;
  onOpenCelebration: () => void;
  onClose: () => void;
}

const AREA_THEMES: Record<
  AreaId,
  { roman: string; dot: string; accentText: string; cardTint: string }
> = {
  'dewglass-atrium': {
    roman: 'I',
    dot: 'from-[#ff8bb0] to-[#ffe17d]',
    accentText: 'text-[#e85684]',
    cardTint: 'border-[#f4a3bf]',
  },
  'whispering-gardens': {
    roman: 'II',
    dot: 'from-[#85d6be] to-[#b8a4f5]',
    accentText: 'text-[#2b9078]',
    cardTint: 'border-[#85d6be]',
  },
  'starlight-conservatory': {
    roman: 'III',
    dot: 'from-[#c5b0f5] to-[#ff8bb0]',
    accentText: 'text-[#845ec2]',
    cardTint: 'border-[#c5b0f5]',
  },
};

export function JourneyModal({
  progress,
  onTravel,
  onOpenCelebration,
  onClose,
}: JourneyModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#372c3c]/30 backdrop-blur-sm p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-bg lore-scroll relative w-full max-w-2xl rounded-[28px] sm:rounded-[30px] border border-[#f2cdd9] p-4 sm:p-8 max-h-[88dvh] overflow-y-auto shadow-[0_24px_60px_rgba(128,94,116,0.22)]"
      >
        <LoreCorners />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 font-script text-xl font-bold text-[#f4688f]">
                <Compass className="w-4 h-4 text-[#f4688f]" aria-hidden="true" />
                <span>celestial sky atlas</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-0.5">
                Sky Kingdom Journey
              </h2>
              <p className="text-xs sm:text-sm text-[#6d6272] mt-1">
                Visit any of the three floating sanctuaries freely at your own pace.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Journey"
              className="p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Sky Constellation Path */}
          <div className="mt-5 lore-card rounded-2xl p-4 sm:p-5 relative overflow-hidden">
            <div className="relative flex items-center justify-between gap-2">
              {/* Connecting dashed pastel track */}
              <div
                className="pointer-events-none absolute top-5 left-10 right-10 h-[2px] border-t-2 border-dashed border-[#f4a3bf]/60"
                aria-hidden="true"
              />

              {AREA_ORDER.map((areaId) => {
                const area = AREAS[areaId];
                const theme = AREA_THEMES[areaId];
                const isCurrent = progress.currentAreaId === areaId;

                return (
                  <button
                    key={areaId}
                    type="button"
                    onClick={() => {
                      if (!isCurrent) {
                        onTravel(areaId);
                        onClose();
                      }
                    }}
                    className="relative z-10 flex flex-col items-center text-center flex-1 group cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-editorial text-base font-bold transition-transform ${
                        isCurrent
                          ? `bg-gradient-to-br ${theme.dot} text-[#372c3c] ring-4 ring-[#ffe17d]/70 scale-110 shadow-md`
                          : 'bg-white border border-[#ebd2df] text-[#5a4258] group-hover:scale-105'
                      }`}
                    >
                      {theme.roman}
                    </div>
                    <span className="mt-2 text-[11px] sm:text-xs font-semibold text-[#372c3c] truncate max-w-[100px] sm:max-w-[150px]">
                      {area.name}
                    </span>
                    <span className="text-[10px] font-medium text-[#8a7a8e]">
                      {isCurrent ? 'Here Now' : 'Tap to Visit'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <LoreDivider className="my-5" />

          {/* Detailed Sanctuary Chapter Cards */}
          <div className="space-y-3.5">
            {AREA_ORDER.map((areaId) => {
              const area = AREAS[areaId];
              const theme = AREA_THEMES[areaId];
              const isCurrent = progress.currentAreaId === areaId;

              const areaCols = area.collectibles;
              const collected = areaCols.filter((c) => progress.collectedIds.includes(c.id)).length;
              const pct = areaCols.length > 0 ? Math.round((collected / areaCols.length) * 100) : 0;

              return (
                <div
                  key={area.id}
                  className={`rounded-2xl p-4 sm:p-5 transition-colors ${
                    isCurrent
                      ? `lore-card-active ${theme.cardTint}`
                      : 'lore-card hover:bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6d6272]">
                        <span className={`font-bold ${theme.accentText}`}>
                          Chapter {theme.roman}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{area.subtitle}</span>
                      </div>

                      <h3 className="font-editorial text-2xl font-bold text-[#372c3c] mt-0.5">
                        {area.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5c5061] mt-1 leading-relaxed">
                        {area.description}
                      </p>

                      {/* Mini Treasure Meter */}
                      <div className="mt-3 flex items-center gap-3">
                        <div className="w-28 h-2 rounded-full bg-[#f4e4ec] overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${theme.dot}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-[#756278] tabular-nums">
                          {collected}/{areaCols.length} Treasures
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#f2cdd9] text-xs font-semibold text-[#5a4258] whitespace-nowrap shadow-xs">
                          <MapPin className="w-3.5 h-3.5 text-[#f4688f]" />
                          Current Area
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onTravel(area.id);
                            onClose();
                          }}
                          className="surprise-btn-pink w-full sm:w-auto px-5 py-2.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          Travel Here ✨
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#f2cdd9] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-medium text-[#6a576b]">
              Cupid&apos;s Birthday Finale is always open whenever you&apos;re ready to celebrate.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCelebration();
              }}
              className="surprise-btn-pink px-6 py-2.5 text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Open Birthday Finale ✨</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
