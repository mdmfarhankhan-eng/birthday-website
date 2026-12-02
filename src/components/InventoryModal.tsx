import { useState } from 'react';
import { motion } from 'motion/react';
import { Cake, Check, Diamond, Gift, Lock, Mail, Sparkles, X } from 'lucide-react';
import { SURPRISE_ITEMS, TOTAL_CRYSTALS_COUNT, TOTAL_HEARTS_COUNT } from '../data/levels';
import { GameProgressState, SurpriseId } from '../types/game';
import { AlluTokenAvatar, LoreCorners, LoreDivider } from './LoreOrnaments';

interface InventoryModalProps {
  progress: GameProgressState;
  totalHearts: number;
  totalCrystals: number;
  onPurchaseSurprise: (id: SurpriseId) => { ok: boolean; message: string };
  onOpenSurprise: (id: SurpriseId) => void;
  onClose: () => void;
}

export function InventoryModal({
  progress,
  totalHearts,
  totalCrystals,
  onPurchaseSurprise,
  onOpenSurprise,
  onClose,
}: InventoryModalProps) {
  const [feedback, setFeedback] = useState<{ text: string; isError: boolean } | null>(null);
  const [justUnlocked, setJustUnlocked] = useState<SurpriseId | null>(null);

  const handleBuy = (id: SurpriseId) => {
    const result = onPurchaseSurprise(id);
    setFeedback({ text: result.message, isError: !result.ok });
    if (result.ok) {
      setJustUnlocked(id);
      window.setTimeout(() => setJustUnlocked(null), 1500);
    }
  };

  const renderSurpriseIcon = (id: SurpriseId) => {
    if (id === 'cake') return <Cake className="w-6 h-6 text-[#ff6893]" />;
    if (id === 'letter') return <Mail className="w-6 h-6 text-[#9e7ce6]" />;
    return <Gift className="w-6 h-6 text-[#f59e0b]" />;
  };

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
                <Gift className="w-4 h-4 text-[#f4688f]" aria-hidden="true" />
                <span>royal keepsake atelier</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-0.5">
                Inventory &amp; Surprises
              </h2>
              <p className="text-xs sm:text-sm text-[#6d6272] mt-1">
                Trade earned Love Coins 💗 to awaken enchanted birthday keepsakes.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Inventory"
              className="p-2 rounded-full text-[#7c6a7d] hover:bg-[#ff8bb0]/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Treasure Satchel Summary */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <div className="lore-card rounded-2xl p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-medium text-[#7c6a7d]">Love Coins</div>
              <div className="mt-1 flex items-center gap-1.5 text-lg sm:text-2xl font-bold text-[#f4688f] tabular-nums">
                <span aria-hidden="true">💗</span>
                <span>{progress.loveCoins}</span>
              </div>
            </div>

            <div className="lore-card rounded-2xl p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-medium text-[#7c6a7d]">Aalu Memories</div>
              <div className="mt-1 flex items-center gap-2 text-lg sm:text-2xl font-bold text-[#372c3c] tabular-nums">
                <AlluTokenAvatar sizeClass="w-5 h-5 sm:w-6 sm:h-6" ringClass="border-[#ff8bb0]" />
                <span>
                  {totalHearts}/{TOTAL_HEARTS_COUNT}
                </span>
              </div>
            </div>

            <div className="lore-card rounded-2xl p-3 sm:p-4">
              <div className="text-[11px] sm:text-xs font-medium text-[#7c6a7d]">Glass Crystals</div>
              <div className="mt-1 flex items-center gap-1.5 text-lg sm:text-2xl font-bold text-[#372c3c] tabular-nums">
                <Diamond className="w-4 h-4 sm:w-5 sm:h-5 text-[#75b8eb] fill-[#a5dcff]" aria-hidden="true" />
                <span>
                  {totalCrystals}/{TOTAL_CRYSTALS_COUNT}
                </span>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`mt-4 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold border ${
                feedback.isError
                  ? 'bg-[#ffe8ef] border-[#ff8bb0] text-[#b93860]'
                  : 'bg-[#f4eeff] border-[#c5b0f5] text-[#5e3d9e]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <LoreDivider className="my-5" />

          {/* Unlockable Birthday Surprises */}
          <h3 className="font-editorial text-2xl font-bold text-[#372c3c] mb-3.5">
            Birthday Keepsakes
          </h3>

          <div className="space-y-3.5">
            {SURPRISE_ITEMS.map((item) => {
              const unlocked = progress.unlockedSurprises.includes(item.id);
              const canAfford = progress.loveCoins >= item.price;
              const isCelebrating = justUnlocked === item.id;

              return (
                <motion.div
                  key={item.id}
                  animate={isCelebrating ? { scale: [1, 1.025, 1] } : {}}
                  transition={{ duration: 0.45 }}
                  className={`rounded-2xl p-4 sm:p-5 transition-colors ${
                    unlocked ? 'lore-card-active' : 'lore-card hover:bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 border ${
                          unlocked
                            ? 'bg-white border-[#f4a3bf] shadow-[0_4px_14px_rgba(244,104,143,0.16)]'
                            : 'bg-[#fdf4f8] border-[#f2dce5]'
                        }`}
                      >
                        {renderSurpriseIcon(item.id)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#756278]">
                          <span>{item.recommendedArea}</span>
                          <span aria-hidden="true">·</span>
                          {unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[#2b9078] font-semibold">
                              <Check className="w-3.5 h-3.5" />
                              Unlocked
                            </span>
                          ) : (
                            <span className="tabular-nums font-bold text-[#f4688f]">
                              {item.price} Love Coins 💗
                            </span>
                          )}
                        </div>
                        <h4 className="font-editorial text-2xl font-bold text-[#372c3c] mt-0.5">
                          {item.name}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#5c5061] mt-0.5 leading-relaxed">
                          {item.shortDescription}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onOpenSurprise(item.id)}
                          className="surprise-btn-pink w-full sm:w-auto px-5 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Open Surprise ✨</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBuy(item.id)}
                          className={`w-full sm:w-auto px-5 py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                            canAfford
                              ? 'surprise-btn-pink'
                              : 'bg-white text-[#8a7a8e] border border-[#e6d6e2] hover:bg-[#fdf5f8]'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Unlock ({item.price} 💗)</span>
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
