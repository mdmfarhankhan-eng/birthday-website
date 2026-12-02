import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Diamond } from 'lucide-react';
import { AREAS, TOTAL_CRYSTALS_COUNT, TOTAL_HEARTS_COUNT } from '../data/levels';
import { AreaId, EngineHudSnapshot, GameProgressState, ToastNotice } from '../types/game';
import { AlluTokenAvatar, LoreCorners, LoreDivider } from './LoreOrnaments';

interface HudOverlayProps {
  hud: EngineHudSnapshot;
  progress: GameProgressState;
  totalHearts: number;
  totalCrystals: number;
  toasts: ToastNotice[];
  shrineMessage: string | null;
  onDismissShrine: () => void;
  onTriggerInteract: () => void;
}

const ROMAN_CHAPTERS = ['I', 'II', 'III'];

export function HudOverlay({
  hud,
  progress,
  totalHearts,
  totalCrystals,
  toasts,
  shrineMessage,
  onDismissShrine,
  onTriggerInteract,
}: HudOverlayProps) {
  const area = AREAS[progress.currentAreaId];

  const progressPercent = Math.round(hud.areaProgress * 100);
  const chapterNumeral = ROMAN_CHAPTERS[area.order - 1] ?? String(area.order);
  const hpPercent = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));

  return (
    <>
      {/* Top In-Game Corner HUD */}
      <div className="pointer-events-none fixed top-[calc(3.4rem+env(safe-area-inset-top))] sm:top-[68px] inset-x-0 z-20 px-2 sm:px-6">
        <div className="mx-auto max-w-[1400px] flex items-center justify-between gap-2">
          {/* Left: Vitality & Treasure Satchel */}
          <div className="hud-panel rounded-2xl px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-4 pointer-events-auto min-w-0">
            {/* Vitality / Sky Grace */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#5e4d60] hidden sm:inline">Grace</span>
              <div className="w-14 sm:w-24 h-2.5 rounded-full bg-[#f4e4ec] border border-[#f2cdd9] overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ff8bb0] via-[#d7aefb] to-[#ffe073] transition-all duration-200"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-[#372c3c] tabular-nums">
                {hud.health}/{hud.maxHealth}
              </span>
            </div>

            <div className="h-3.5 w-px bg-[#e8d2df] shrink-0" />

            {/* Love Coins */}
            <div className="flex items-center gap-1 shrink-0" title="Love Coins">
              <span aria-hidden="true" className="text-xs leading-none">💗</span>
              <span className="text-xs sm:text-sm font-bold text-[#372c3c] tabular-nums">
                {progress.loveCoins}
              </span>
            </div>

            <div className="h-3.5 w-px bg-[#e8d2df] shrink-0" />

            {/* Aalu Photo Tokens */}
            <div className="flex items-center gap-1.5 shrink-0" title="Aalu Tokens Collected">
              <AlluTokenAvatar sizeClass="w-4 h-4 sm:w-[18px] sm:h-[18px]" ringClass="border-[#ff8bb0]" />
              <span className="text-xs font-bold text-[#372c3c] tabular-nums">
                {totalHearts}/{TOTAL_HEARTS_COUNT}
              </span>
            </div>

            {/* Rare Glass Crystals */}
            <div className="flex items-center gap-1 shrink-0" title="Glass Crystals">
              <Diamond className="w-3.5 h-3.5 text-[#75b8eb] fill-[#a5dcff]" aria-hidden="true" />
              <span className="text-xs font-bold text-[#372c3c] tabular-nums">
                {totalCrystals}/{TOTAL_CRYSTALS_COUNT}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Pastel Ribbon Toasts */}
      <div className="pointer-events-none fixed top-28 sm:top-28 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 w-full max-w-md px-4">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`hud-panel rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-center flex items-center gap-2 ${
                toast.tone === 'warning'
                  ? 'border-[#ff8bb0] text-[#b93860]'
                  : toast.tone === 'mission'
                  ? 'border-[#f4cf75] text-[#5e4422]'
                  : 'text-[#372c3c]'
              }`}
            >
              {toast.tone === 'mission' && <CheckCircle2 className="w-4 h-4 text-[#f59e0b] shrink-0" />}
              <span>{toast.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Illuminated Shrine Lore Scroll */}
      <AnimatePresence>
        {shrineMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg surprise-stripes border border-[#eed9e8] rounded-3xl p-5 sm:p-6 text-center overflow-hidden shadow-[0_20px_50px_rgba(128,94,116,0.2)]"
          >
            <LoreCorners />
            <div className="relative z-10">
              <p className="font-script text-xl font-bold text-[#f4688f]">Ancient Tablet</p>
              <p className="font-editorial text-2xl font-bold text-[#372c3c] mt-0.5">
                Whispers of the Sky
              </p>
              <LoreDivider className="my-2.5 max-w-[180px] mx-auto" />
              <p className="text-xs sm:text-sm text-[#57495c] leading-relaxed">{shrineMessage}</p>
              <button
                type="button"
                onClick={onDismissShrine}
                className="surprise-btn-pink mt-4 px-6 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Continue ✨
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contextual Interact Action Prompt (Tappable on both Mobile & Desktop!) */}
      {hud.nearbyPrompt && !shrineMessage && (
        <div className="fixed bottom-[calc(7.25rem+env(safe-area-inset-bottom))] md:bottom-20 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={onTriggerInteract}
            className="surprise-btn-pink min-h-[40px] px-5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shadow-md"
          >
            Tap USE · {hud.nearbyPrompt.label}
          </button>
        </div>
      )}

      {/* Bottom Pastel Storybook Bar */}
      <div className="pointer-events-none fixed bottom-2.5 sm:bottom-3 inset-x-0 z-20 px-3 sm:px-6 hidden md:block">
        <div className="hud-panel mx-auto max-w-[1400px] rounded-2xl px-5 py-2.5 flex items-center justify-between gap-6 pointer-events-auto">
          <div className="min-w-0 max-w-md">
            <div className="flex items-center gap-2 text-xs text-[#6a576b]">
              <span className="font-editorial text-base font-bold text-[#372c3c] leading-none">
                Ch. {chapterNumeral} · {area.name}
              </span>
              <span aria-hidden="true" className="text-[#f4688f]">·</span>
              <span className="truncate font-medium text-[#756278]">{area.subtitle}</span>
            </div>
            <p className="text-xs text-[#7d6c80] truncate mt-0.5">{area.description}</p>
          </div>

          {progress.settings.showControlsHint && (
            <div className="hidden lg:flex items-center gap-2.5 text-[11px] font-medium text-[#6f5d72] whitespace-nowrap">
              <span>Move: ◀ ▶</span>
              <span aria-hidden="true">·</span>
              <span>Double-Jump: JUMP ×2</span>
              <span aria-hidden="true">·</span>
              <span>Sprint: RUN</span>
              <span aria-hidden="true">·</span>
              <span>Interact: USE</span>
              <span aria-hidden="true">·</span>
              <span>Magic: MAGIC</span>
            </div>
          )}

          {/* Destination Trail Meter */}
          <div className="flex items-center gap-3 shrink-0 min-w-[175px]">
            <div className="flex-1">
              <div className="flex items-center justify-between text-[11px] text-[#5e4d60] mb-1 tabular-nums">
                <span className="font-medium">Sanctuary Trail</span>
                <span className="font-bold text-[#f4688f]">{progressPercent}%</span>
              </div>
              <div className="relative w-32 h-2.5 rounded-full bg-[#f4e4ec] border border-[#f2cdd9] overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#c5b0f5] via-[#ff8bb0] to-[#ffe073] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Mobile Location Ribbon */}
      <div className="pointer-events-none fixed top-[calc(6.15rem+env(safe-area-inset-top))] left-3 right-3 z-10 md:hidden flex justify-center">
        <div className="hud-panel-soft rounded-xl px-3 py-1 text-[11px] font-semibold text-[#372c3c] text-center max-w-xs truncate shadow-sm">
          Ch. {chapterNumeral} · {area.name} · <span className="tabular-nums text-[#f4688f]">{progressPercent}%</span>
        </div>
      </div>
    </>
  );
}

export function getAreaProgressLabel(areaId: AreaId): string {
  return AREAS[areaId].name;
}
