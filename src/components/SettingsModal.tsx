import { useState } from 'react';
import { motion } from 'motion/react';
import { Play, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { GameSettings } from '../types/game';
import { LoreCorners, LoreDivider } from './LoreOrnaments';

interface SettingsModalProps {
  settings: GameSettings;
  onPreviewFinale: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

function CelestialToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer border ${
        checked
          ? 'bg-gradient-to-r from-[#ff8bb0] to-[#ff6590] border-[#e65884]'
          : 'bg-[#eadbe6] border-[#decad9]'
      }`}
    >
      <span
        className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function SettingsModal({
  settings,
  onPreviewFinale,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#372c3c]/30 backdrop-blur-sm p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-bg lore-scroll relative w-full max-w-lg rounded-[28px] sm:rounded-[30px] border border-[#f2cdd9] p-4 sm:p-8 max-h-[88dvh] overflow-y-auto shadow-[0_24px_60px_rgba(128,94,116,0.22)]"
      >
        <LoreCorners />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5 font-script text-xl font-bold text-[#f4688f]">
                <SlidersHorizontal className="w-4 h-4 text-[#f4688f]" aria-hidden="true" />
                <span>sanctuary preferences</span>
              </div>
              <h2 className="font-editorial text-3xl font-bold text-[#372c3c] mt-0.5">
                Settings &amp; Controls
              </h2>
              <p className="text-xs sm:text-sm text-[#6d6272] mt-1">
                Customize music, visual smoothness, and touch controls.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Settings"
              className="p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {/* Audio Section */}
            <div className="lore-card rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#372c3c]">Sound Effects</div>
                  <div className="text-xs text-[#756278]">Chimes, jumps, and magical pulses</div>
                </div>
                <CelestialToggle
                  checked={settings.soundEnabled}
                  onChange={(v) => onUpdateSettings({ soundEnabled: v })}
                  label="Sound Effects"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#f2dce5]">
                <div>
                  <div className="text-sm font-semibold text-[#372c3c]">Ambient Music Box</div>
                  <div className="text-xs text-[#756278]">Gentle sky melody during exploration</div>
                </div>
                <CelestialToggle
                  checked={settings.musicEnabled}
                  onChange={(v) => onUpdateSettings({ musicEnabled: v })}
                  label="Ambient Music Box"
                />
              </div>
            </div>

            {/* Visuals & Touch Section */}
            <div className="lore-card rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#372c3c]">Show Control Hints</div>
                  <div className="text-xs text-[#756278]">Display touch button hints during exploration</div>
                </div>
                <CelestialToggle
                  checked={settings.showControlsHint}
                  onChange={(v) => onUpdateSettings({ showControlsHint: v })}
                  label="Show Control Hints"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#f2dce5]">
                <div>
                  <div className="text-sm font-semibold text-[#372c3c]">Reduced Particles</div>
                  <div className="text-xs text-[#756278]">Lighter sparkles for older devices</div>
                </div>
                <CelestialToggle
                  checked={settings.reducedParticles}
                  onChange={(v) => onUpdateSettings({ reducedParticles: v })}
                  label="Reduced Particles"
                />
              </div>

              <div className="pt-3 border-t border-[#f2dce5]">
                <div className="text-sm font-semibold text-[#372c3c]">Graphics Performance</div>
                <div className="text-xs text-[#756278] mt-0.5 mb-2.5">
                  Smooth mode optimizes resolution &amp; blur for low-end Android phones
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'smooth', label: 'Smooth' },
                      { id: 'high', label: 'High' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onUpdateSettings({ graphicsMode: mode.id })}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        settings.graphicsMode === mode.id
                          ? 'bg-[#ffedf3] border-[#f4688f] text-[#d94674]'
                          : 'bg-white border-[#eadbe6] text-[#6d6272] hover:bg-[#fdf5f8]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#f2dce5]">
                <div className="text-sm font-semibold text-[#372c3c] mb-2">On-Screen Touch Controls</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'always', 'hidden'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ touchControlsMode: mode })}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize border transition-colors cursor-pointer whitespace-nowrap ${
                        settings.touchControlsMode === mode
                          ? 'bg-[#ffedf3] border-[#f4688f] text-[#d94674]'
                          : 'bg-white border-[#eadbe6] text-[#6d6272] hover:bg-[#fdf5f8]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Mobile Touch Controls Guide */}
            <div className="lore-card rounded-2xl p-4">
              <div className="text-sm font-semibold text-[#372c3c] mb-2.5">Touch Controls Guide</div>
              <div className="grid grid-cols-2 gap-y-2 text-xs text-[#756278]">
                <span>◀ / ▶ Directional Pad</span>
                <span className="text-right text-[#372c3c] font-semibold">Move Left / Right</span>
                <span>JUMP (Tap Twice)</span>
                <span className="text-right text-[#372c3c] font-semibold">Jump / Sky Double-Jump</span>
                <span>Tap RUN</span>
                <span className="text-right text-[#372c3c] font-semibold">Toggle Sprint Speed</span>
                <span>USE (Pink Highlight)</span>
                <span className="text-right text-[#372c3c] font-semibold">Interact / Portals / Bells</span>
                <span>MAGIC</span>
                <span className="text-right text-[#372c3c] font-semibold">Starlight Magic Pulse</span>
                <span>Top Menu Icons</span>
                <span className="text-right text-[#372c3c] font-semibold">Atlas, Journal &amp; Gifts</span>
              </div>
            </div>

            {/* Cupid Finale Preview */}
            <div className="lore-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#372c3c]">Birthday Surprise Finale</div>
                <div className="text-xs text-[#756278]">
                  Watch Cupid swirl Aalu&apos;s memories into the Birthday Cake
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPreviewFinale();
                }}
                className="surprise-btn-pink px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Open Surprise ✨</span>
              </button>
            </div>

            <LoreDivider />

            {/* Reset Save */}
            <div className="lore-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#372c3c]">Reset Saved Progress</div>
                <div className="text-xs text-[#756278]">Start the adventure fresh from Area 1</div>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-4 py-2 rounded-full bg-[#ffe8ef] hover:bg-[#ffd6e4] text-xs font-semibold text-[#d94674] transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="px-4 py-2 rounded-full bg-[#ff6590] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 rounded-full bg-white border border-[#eadbe6] text-xs font-semibold text-[#6d6272] cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
