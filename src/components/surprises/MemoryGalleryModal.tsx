import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Heart, RotateCw, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { FINALE_MEMORY_PHOTOS, LoreCorners, LoreDivider } from '../LoreOrnaments';

interface MemoryGalleryModalProps {
  onClose: () => void;
}

interface CardMeta {
  title: string;
  rarity: string;
  ability: string;
  hp: string;
  message: string;
}

const CARD_METADATA: CardMeta[] = [
  {
    title: 'Dreamy Gaze',
    rarity: '✨ ULTRA RARE',
    ability: 'Soft Glance',
    hp: '100 💗',
    message:
      'Every time you look away like that, the whole room gets quieter and prettier at the exact same time. You make effortless beauty look like magic, Aalu.',
  },
  {
    title: 'Sweet Daydream',
    rarity: '💖 HOLO',
    ability: 'Heart Stealer',
    hp: '110 💗',
    message:
      'There is something so gentle and warm in your eyes that makes even the busiest day slow down just to admire you.',
  },
  {
    title: 'Roselight Charm',
    rarity: '🌸 RARE',
    ability: 'Blush Aura',
    hp: '120 💗',
    message:
      'You do not even have to try—just being yourself brings the softest, happiest kind of peace into my life.',
  },
  {
    title: 'Fairy Light Glow',
    rarity: '✨ SECRET',
    ability: 'Starlit Smile',
    hp: '150 💗',
    message:
      'Even surrounded by glowing fairy lights, you are still the brightest thing in the entire frame. Happy Birthday, sunshine!',
  },
  {
    title: 'Playful Spark',
    rarity: '🎀 HOLO',
    ability: 'Cute Pout',
    hp: '130 💗',
    message:
      'Your little expressions and playful moods are my absolute favorite sight in the world. Never stop being this wonderfully you.',
  },
  {
    title: 'Blue Hour Magic',
    rarity: '💫 ULTRA RARE',
    ability: 'Midnight Bloom',
    hp: '140 💗',
    message:
      'Under soft blue lights and starry skies, every memory with you feels like a scene straight out of my favorite storybook.',
  },
  {
    title: 'Velvet Moment',
    rarity: '💖 HOLO',
    ability: 'Warm Whisper',
    hp: '125 💗',
    message:
      'Just seeing your face can turn an ordinary Tuesday into my favorite day of the whole week.',
  },
  {
    title: 'Moonbeam Princess',
    rarity: '👑 LEGENDARY',
    ability: 'Crescent Grace',
    hp: '200 💗',
    message:
      'That little crescent bindi and your radiant smile look unreal—pure grace, warmth, and timeless magic.',
  },
  {
    title: 'Polka Dot Joy',
    rarity: '🌸 RARE',
    ability: 'Sweetest Laugh',
    hp: '115 💗',
    message:
      'If happiness had a favorite photograph, it would look just like this—soft, cozy, and full of warmth.',
  },
  {
    title: 'Sunlit Angel',
    rarity: '✨ SECRET',
    ability: 'Golden Touch',
    hp: '160 💗',
    message:
      'Soft light, gentle eyes, and the kindest heart I have ever known. You are genuinely one of a kind, Arushi.',
  },
  {
    title: 'Plum Dusk',
    rarity: '💜 HOLO',
    ability: 'Enchanted Eyes',
    hp: '135 💗',
    message:
      'No matter how many pictures I see of you, every single one still gives me butterflies like the very first time.',
  },
  {
    title: 'Golden Hour Aalu',
    rarity: '☀️ ULTRA RARE',
    ability: 'Sunbeam Glow',
    hp: '180 💗',
    message:
      'The sunlight hitting your face here feels like the universe itself wanted to frame how breathtaking you are.',
  },
  {
    title: 'Forever Favorite',
    rarity: '💎 MYTHIC',
    ability: 'Endless Love',
    hp: '∞ 💗',
    message:
      'Happy Birthday, Aalu! Out of every card in this deck and every star in the sky, you will always be my forever favorite.',
  },
];

export function MemoryGalleryModal({ onClose }: MemoryGalleryModalProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [flippedSet, setFlippedSet] = useState<Set<number>>(() => new Set());
  const scrollRafRef = useRef<number | null>(null);

  const totalCards = FINALE_MEMORY_PHOTOS.length;

  const updateActiveFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth * 0.5;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < totalCards; i++) {
      const node = cardRefs.current[i];
      if (!node) continue;
      const nodeCenter = node.offsetLeft + node.offsetWidth * 0.5;
      const dist = Math.abs(nodeCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setActiveIndex(bestIdx);
  }, [totalCards]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const handleScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      updateActiveFromScroll();
    });
  };

  const scrollToCard = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(totalCards - 1, idx));
    const el = scrollerRef.current;
    const node = cardRefs.current[clamped];
    if (!el || !node) return;
    const targetLeft = node.offsetLeft + node.offsetWidth * 0.5 - el.clientWidth * 0.5;
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActiveIndex(clamped);
  }, [totalCards]);

  const toggleFlip = useCallback((idx: number) => {
    soundEngine.unlock();
    soundEngine.playHeart();
    setFlippedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  const handleCardClick = (idx: number) => {
    if (idx !== activeIndex) {
      scrollToCard(idx);
    } else {
      toggleFlip(idx);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        scrollToCard(activeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        scrollToCard(activeIndex - 1);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleFlip(activeIndex);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToCard, toggleFlip, onClose]);

  const currentFlipped = flippedSet.has(activeIndex);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#372c3c]/35 backdrop-blur-sm p-2.5 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="surprise-stripes relative w-full max-w-3xl rounded-[28px] sm:rounded-[32px] border border-[#eed9e8] py-5 px-3 sm:p-7 max-h-[92dvh] flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(128,94,116,0.24)]"
      >
        <LoreCorners />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-3 px-2 sm:px-1">
          <div>
            <div className="flex items-center gap-1.5 font-script text-xl font-bold text-[#f4688f] leading-none">
              <Sparkles className="w-4 h-4" />
              <span>aalu&apos;s collectible deck</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#372c3c] mt-0.5">
              Memory Card Gallery
            </h2>
            <p className="text-[11px] sm:text-xs text-[#6d6272] mt-0.5">
              Swipe or scroll through the cards and tap any card to flip its secret message.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Memory Gallery"
            className="p-2 rounded-full bg-white/80 border border-[#f2cdd9] text-[#7c6a7d] hover:bg-white transition-colors cursor-pointer shrink-0 shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <LoreDivider className="my-3 max-w-[220px] mx-auto w-full relative z-10" />

        {/* Pokemon-Style Horizontal Scrollable Card Deck */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center">
          {/* Desktop Left Arrow */}
          <button
            type="button"
            onClick={() => scrollToCard(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous Memory Card"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/90 border border-[#f2cdd9] text-[#f4688f] shadow-md hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && scrollerRef.current) {
                scrollerRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="no-scrollbar flex-1 flex items-center gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory py-3 px-[calc(50%-125px)] sm:px-[calc(50%-140px)] scroll-smooth"
          >
            {FINALE_MEMORY_PHOTOS.map((src, idx) => {
              const meta = CARD_METADATA[idx % CARD_METADATA.length];
              const isActive = idx === activeIndex;
              const isFlipped = flippedSet.has(idx);
              const cardNum = `#${String(idx + 1).padStart(3, '0')}`;

              return (
                <div
                  key={src}
                  ref={(node) => {
                    cardRefs.current[idx] = node;
                  }}
                  onClick={() => handleCardClick(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardClick(idx);
                    }
                  }}
                  aria-label={`${meta.title} card ${idx + 1} of ${totalCards}. ${
                    isFlipped ? 'Showing message, tap to show photo' : 'Tap to flip for cute message'
                  }`}
                  className={`card-perspective shrink-0 snap-center w-[248px] h-[min(360px,52dvh)] sm:w-[280px] sm:h-[min(404px,56dvh)] cursor-pointer select-none transition-all duration-300 ${
                    isActive
                      ? 'scale-100 opacity-100 z-10'
                      : 'scale-[0.88] opacity-75 hover:opacity-90'
                  }`}
                >
                  <div className={`card-3d-inner ${isFlipped ? 'is-flipped' : ''}`}>
                    {/* FRONT FACE — Collectible Pokemon-Style Photo Card */}
                    <div className="card-face holo-card-frame rounded-[24px] p-[7px] shadow-[0_18px_38px_rgba(118,74,102,0.24)] border border-white/80">
                      <div className="relative w-full h-full rounded-[18px] bg-gradient-to-b from-[#fffaf6] via-[#fff3f8] to-[#f8f0ff] p-2.5 sm:p-3 flex flex-col overflow-hidden border border-[#f5d5e1]">
                        {/* Holographic foil diagonal sheen */}
                        <div className="holo-foil-sheen absolute inset-0 z-10 rounded-[18px]" />

                        {/* Card Top Header */}
                        <div className="relative z-20 flex items-center justify-between gap-2 pb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded-md bg-[#ffe8f1] border border-[#ffc2d6] text-[9px] font-bold text-[#d94674] tracking-wide shrink-0">
                              {cardNum}
                            </span>
                            <h3 className="font-editorial text-[15px] sm:text-base font-bold text-[#372c3c] truncate">
                              {meta.title}
                            </h3>
                          </div>
                          <span className="text-[11px] font-extrabold text-[#f4688f] whitespace-nowrap shrink-0 tabular-nums">
                            {meta.hp}
                          </span>
                        </div>

                        {/* Framed Photo Portrait Window */}
                        <div className="relative z-20 flex-1 min-h-0 rounded-[14px] p-[3px] bg-gradient-to-br from-[#ffe29e] via-[#ffadc5] to-[#d4b8fa] shadow-inner">
                          <div className="relative w-full h-full rounded-[11px] overflow-hidden bg-[#fdf2f7]">
                            <img
                              src={src}
                              alt={`${meta.title} — Aalu`}
                              className="w-full h-full object-cover object-[50%_26%]"
                              loading="eager"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-white/85 border border-[#f5d5e1] text-[9px] font-bold text-[#a0486c] shadow-sm">
                              {meta.rarity}
                            </div>
                          </div>
                        </div>

                        {/* Card Bottom Ability / Lore Box */}
                        <div className="relative z-20 mt-2 rounded-xl bg-white/90 border border-[#f2dce5] px-2.5 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#5a3b69] inline-flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#f4688f]" />
                              {meta.ability}
                            </span>
                            <span className="text-[10px] font-semibold text-[#f4688f] inline-flex items-center gap-1">
                              <RotateCw className="w-2.5 h-2.5" />
                              Tap to flip
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* BACK FACE — Ornate Card Back with Cute Message */}
                    <div className="card-face card-face-back holo-card-frame rounded-[24px] p-[7px] shadow-[0_18px_38px_rgba(118,74,102,0.24)] border border-white/80">
                      <div className="relative w-full h-full rounded-[18px] parchment-paper p-4 sm:p-5 flex flex-col justify-between text-center overflow-hidden">
                        {/* Subtle Corner Flourish */}
                        <div className="flex items-center justify-between text-[10px] font-bold text-[#9c6b82]">
                          <span>{cardNum}</span>
                          <span>{meta.rarity}</span>
                        </div>

                        <div className="my-auto py-2">
                          <div className="mx-auto w-11 h-11 rounded-full bg-gradient-to-br from-[#ff8bb0] to-[#ff6590] flex items-center justify-center shadow-[0_6px_16px_rgba(244,104,143,0.32)] mb-3">
                            <Heart className="w-5 h-5 text-white fill-white" />
                          </div>

                          <p className="font-script text-xl font-bold text-[#f4688f] leading-none">
                            for you, aalu
                          </p>
                          <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#372c3c] mt-1">
                            {meta.title}
                          </h3>

                          <div className="my-3 h-px w-20 mx-auto bg-gradient-to-r from-transparent via-[#f4a3bf] to-transparent" />

                          <p className="font-editorial text-sm sm:text-[15px] text-[#4e3f44] leading-relaxed">
                            &ldquo;{meta.message}&rdquo;
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#e5d5c8] flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#8c6b78]">
                          <RotateCw className="w-3 h-3 text-[#f4688f]" />
                          <span>Tap card to see photo</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Right Arrow */}
          <button
            type="button"
            onClick={() => scrollToCard(activeIndex + 1)}
            disabled={activeIndex === totalCards - 1}
            aria-label="Next Memory Card"
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/90 border border-[#f2cdd9] text-[#f4688f] shadow-md hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Bottom Controls & Card Dots */}
        <div className="relative z-10 mt-2 flex flex-col items-center gap-2.5 px-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleFlip(activeIndex)}
              className="surprise-btn-pink min-h-[42px] px-6 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{currentFlipped ? 'Show Photo ✨' : 'Flip Card for Message 💌'}</span>
            </button>
          </div>

          {/* Quick Card Selector Dots */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {FINALE_MEMORY_PHOTOS.map((_, idx) => {
              const isCur = idx === activeIndex;
              const isRevealed = flippedSet.has(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToCard(idx)}
                  aria-label={`Jump to card ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    isCur
                      ? 'w-6 bg-[#ff6590]'
                      : isRevealed
                      ? 'w-2 bg-[#c5b0f5]'
                      : 'w-2 bg-[#f0cfd9] hover:bg-[#ffadc5]'
                  }`}
                />
              );
            })}
          </div>

          <p className="text-[11px] font-semibold text-[#756278] tabular-nums">
            Card {activeIndex + 1} of {totalCards} · {flippedSet.size}/{totalCards} messages read
          </p>
        </div>
      </motion.div>
    </div>
  );
}
