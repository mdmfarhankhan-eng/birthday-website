import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw, Sparkles, Wind } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

export type CakeCeremonyStage = 'candles' | 'cutting' | 'sliced';

interface InteractiveRealCakeProps {
  alreadyCut?: boolean;
  hideReplay?: boolean;
  onCakeCut?: () => void;
  primaryDoneLabel?: string;
  onDone?: () => void;
  extraActions?: ReactNode;
}

interface CakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  rotation: number;
  vRot: number;
  color: string;
  shape: 'heart' | 'star' | 'petal' | 'crumb' | 'smoke';
}

// 4 pastel candles matching the reference cake illustrations
const WISH_CANDLE_X = [225, 241, 257, 273] as const;
const CUT_CANDLE_X = [148, 169, 211, 232] as const;
const CANDLE_COLORS = ['#b59cf7', '#ff7ea7', '#7ed6be', '#ffd166'] as const;
const PARTICLE_PALETTE = ['#ff6b96', '#ffd166', '#b8a4f5', '#85d6be', '#ff9ebb', '#ffe599'] as const;

export function InteractiveRealCake({
  alreadyCut = false,
  hideReplay = false,
  onCakeCut,
  primaryDoneLabel,
  onDone,
  extraActions,
}: InteractiveRealCakeProps) {
  const [stage, setStage] = useState<CakeCeremonyStage>(alreadyCut ? 'sliced' : 'candles');
  const [litCandles, setLitCandles] = useState<boolean[]>(() =>
    alreadyCut ? [false, false, false, false] : [true, true, true, true]
  );
  const [smokeTriggers, setSmokeTriggers] = useState<number[]>([0, 0, 0, 0]);
  const [gustActive, setGustActive] = useState(false);
  const [cutProgress, setCutProgress] = useState(alreadyCut ? 1 : 0);
  const [isAutoSlicing, setIsAutoSlicing] = useState(false);
  const [splitOpened, setSplitOpened] = useState(alreadyCut);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CakeParticle[]>([]);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartProgressRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastCrumbTimeRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const spawnBurst = useCallback(
    (
      cx: number,
      cy: number,
      count: number,
      shapes: CakeParticle['shape'][] = ['heart', 'star', 'petal'],
      speedScale = 1
    ) => {
      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.1 + Math.random() * 3.2) * speedScale;
        list.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 14,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.4 * speedScale,
          size: 4 + Math.random() * 5.5,
          alpha: 1,
          decay: 0.014 + Math.random() * 0.012,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          color: PARTICLE_PALETTE[i % PARTICLE_PALETTE.length],
          shape: shapes[i % shapes.length],
        });
      }
    },
    []
  );

  const spawnSmoke = useCallback((cx: number, cy: number) => {
    const list = particlesRef.current;
    for (let i = 0; i < 6; i++) {
      list.push({
        x: cx + (Math.random() - 0.5) * 7,
        y: cy,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -0.85 - Math.random() * 0.9,
        size: 4.5 + Math.random() * 4,
        alpha: 0.65,
        decay: 0.016,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.04,
        color: i % 2 === 0 ? '#ffffff' : '#ffe5b8',
        shape: i % 3 === 0 ? 'star' : 'smoke',
      });
    }
  }, []);

  // 60fps Canvas Particle Layer (sparkles, pastel confetti, crumbs, smoke)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const renderLoop = () => {
      tick++;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (tick % 18 === 0 && particlesRef.current.length < 60) {
        particlesRef.current.push({
          x: 24 + Math.random() * (w - 48),
          y: h - 24 - Math.random() * (h * 0.6),
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.35 - Math.random() * 0.35,
          size: 2.6 + Math.random() * 3,
          alpha: 0.8,
          decay: 0.012,
          rotation: 0,
          vRot: 0.04,
          color: Math.random() > 0.5 ? '#ffd166' : '#ff8bb0',
          shape: 'star',
        });
      }

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.shape !== 'smoke') {
          p.vy += p.shape === 'crumb' ? 0.11 : 0.04;
        } else {
          p.vx += Math.sin(tick * 0.1 + i) * 0.025;
          p.size += 0.12;
        }
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02 || p.y > h + 20) {
          list.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'heart') {
          const s = p.size * 0.55;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.5);
          ctx.bezierCurveTo(-s, -s * 0.4, -s * 1.4, s * 0.9, 0, s * 1.6);
          ctx.bezierCurveTo(s * 1.4, s * 0.9, s, -s * 0.4, 0, s * 0.5);
          ctx.fill();
        } else if (p.shape === 'star') {
          const r = p.size * 0.65;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.28, -r * 0.28);
          ctx.lineTo(r, 0);
          ctx.lineTo(r * 0.28, r * 0.28);
          ctx.lineTo(0, r);
          ctx.lineTo(-r * 0.28, r * 0.28);
          ctx.lineTo(-r, 0);
          ctx.lineTo(-r * 0.28, -r * 0.28);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const finishSliceCelebration = useCallback(() => {
    setCutProgress(1);
    setIsAutoSlicing(false);
    setStage('sliced');
    soundEngine.playCakeSlice();

    const tSplit = window.setTimeout(() => {
      setSplitOpened(true);
      spawnBurst(190, 165, 36, ['heart', 'star', 'petal'], 1.2);
    }, 90);
    timersRef.current.push(tSplit);
    onCakeCut?.();
  }, [onCakeCut, spawnBurst]);

  const handleToggleCandle = (idx: number) => {
    if (stage !== 'candles' || !litCandles[idx]) return;
    soundEngine.playCandleBlow();
    spawnSmoke(WISH_CANDLE_X[idx], 58);
    setSmokeTriggers((prev) => prev.map((v, i) => (i === idx ? v + 1 : v)));

    const next = litCandles.map((v, i) => (i === idx ? false : v));
    setLitCandles(next);

    if (!next.some(Boolean)) {
      const t = window.setTimeout(() => {
        soundEngine.playMagic();
        spawnBurst(245, 115, 22, ['star', 'heart'], 0.9);
        setStage('cutting');
      }, 460);
      timersRef.current.push(t);
    }
  };

  const handleMakeWish = () => {
    if (stage !== 'candles' || gustActive) return;
    setGustActive(true);
    soundEngine.playCandleBlow();

    WISH_CANDLE_X.forEach((cx, idx) => {
      const t = window.setTimeout(() => {
        setLitCandles((prev) => prev.map((v, i) => (i === idx ? false : v)));
        setSmokeTriggers((prev) => prev.map((v, i) => (i === idx ? v + 1 : v)));
        spawnSmoke(cx, 58);
        if (idx === WISH_CANDLE_X.length - 1) {
          soundEngine.playMagic();
        }
      }, idx * 85);
      timersRef.current.push(t);
    });

    const tDone = window.setTimeout(() => {
      setGustActive(false);
      spawnBurst(190, 125, 24, ['star', 'petal', 'heart'], 0.95);
      setStage('cutting');
    }, 600);
    timersRef.current.push(tDone);
  };

  const handleAutoCut = () => {
    if (stage === 'sliced' || isAutoSlicing) return;
    setStage('cutting');
    setIsAutoSlicing(true);
    soundEngine.playMagic();

    const start = performance.now();
    const startProg = cutProgress;
    const duration = 680 * (1 - startProg);

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, duration <= 0 ? 1 : elapsed / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const nextProg = startProg + (1 - startProg) * eased;
      setCutProgress(nextProg);

      if (now - lastCrumbTimeRef.current > 60) {
        lastCrumbTimeRef.current = now;
        spawnBurst(190, 88 + nextProg * 150, 4, ['crumb', 'star'], 0.55);
      }

      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        finishSliceCelebration();
      }
    };
    window.requestAnimationFrame(step);
  };

  const handleReplay = () => {
    particlesRef.current = [];
    setLitCandles([true, true, true, true]);
    setCutProgress(0);
    setSplitOpened(false);
    setIsAutoSlicing(false);
    setGustActive(false);
    setStage('candles');
    soundEngine.playMagic();
  };

  // Smooth swipe/drag downward directly across the cake with the knife to slice it in half!
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'cutting' || isAutoSlicing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    dragStartYRef.current = e.clientY;
    dragStartProgressRef.current = cutProgress;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || dragStartYRef.current === null || stage !== 'cutting') return;
    const dy = e.clientY - dragStartYRef.current;
    const nextProg = Math.max(0, Math.min(1, dragStartProgressRef.current + dy / 105));
    setCutProgress(nextProg);

    const now = performance.now();
    if (dy > 4 && now - lastCrumbTimeRef.current > 45) {
      lastCrumbTimeRef.current = now;
      spawnBurst(190, 92 + nextProg * 145, 5, ['crumb', 'star', 'petal'], 0.6);
    }

    if (nextProg >= 0.94) {
      isDraggingRef.current = false;
      dragStartYRef.current = null;
      finishSliceCelebration();
    }
  };

  const handleStagePointerUp = () => {
    isDraggingRef.current = false;
    dragStartYRef.current = null;
  };

  const renderSplitCakeHalf = (side: 'left' | 'right') => {
    const offset = splitOpened ? (side === 'left' ? -13 : 13) : cutProgress > 0.85 ? (side === 'left' ? -4 : 4) : 0;
    const clipId = side === 'left' ? 'url(#cut-half-left)' : 'url(#cut-half-right)';

    return (
      <g
        clipPath={clipId}
        style={{
          transform: `translate3d(${offset}px, 0px, 0px)`,
          willChange: 'transform',
          transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Porcelain Plate */}
        <ellipse cx="190" cy="249" rx="134" ry="15" fill="rgba(130, 102, 118, 0.14)" />
        <ellipse cx="190" cy="244" rx="132" ry="13" fill="#fffaf4" stroke="#eadfd2" strokeWidth="1.5" />
        <ellipse cx="190" cy="241" rx="116" ry="9" fill="#ffffff" />

        {/* BOTTOM TIER: Cream Sponge + Bright Pink Icing Drips + Sprinkles */}
        <rect x="82" y="191" width="216" height="49" rx="11" fill="#fff7ee" stroke="#efe2d2" strokeWidth="1" />
        <path
          d="M82 204 Q94 218 106 205 Q118 220 130 206 Q144 218 158 205 Q172 220 186 205 Q202 220 216 206 Q230 219 244 205 Q258 219 272 205 Q285 217 298 204 L298 193 Q298 187 288 187 L92 187 Q82 187 82 193 Z"
          fill="#ff87ae"
        />
        {/* Confetti Sprinkles */}
        <circle cx="104" cy="227" r="2.3" fill="#ff87ae" />
        <circle cx="122" cy="233" r="2.1" fill="#b8a4f5" />
        <circle cx="144" cy="224" r="2.4" fill="#85d6be" />
        <circle cx="168" cy="232" r="2.2" fill="#ffd166" />
        <circle cx="208" cy="228" r="2.2" fill="#b8a4f5" />
        <circle cx="232" cy="232" r="2.3" fill="#ff87ae" />
        <circle cx="256" cy="225" r="2.2" fill="#85d6be" />
        <circle cx="276" cy="231" r="2.3" fill="#ffd166" />

        {/* MIDDLE TIER: Soft Lavender + Pure White Icing Drips + Pearl Dots */}
        <rect x="108" y="142" width="164" height="45" rx="10" fill="#dfd5ff" stroke="#d1c3f8" strokeWidth="1" />
        <path
          d="M108 156 Q120 169 132 157 Q144 170 156 157 Q168 171 182 157 Q196 171 210 157 Q224 170 238 157 Q252 169 272 156 L272 145 Q272 139 262 139 L118 139 Q108 139 108 145 Z"
          fill="#ffffff"
        />
        {[120, 134, 148, 162, 176, 190, 204, 218, 232, 246, 260].map((px) => (
          <circle key={px} cx={px} cy="182" r="2.4" fill="#ffffff" />
        ))}

        {/* TOP TIER: Butter-Yellow Sponge + Pink Icing Drips */}
        <rect x="132" y="102" width="116" height="38" rx="9" fill="#ffe79e" stroke="#f5d57a" strokeWidth="1" />
        <path
          d="M132 114 Q143 125 154 114 Q166 127 178 114 Q190 127 202 114 Q214 126 226 114 Q237 125 248 114 L248 104 Q248 99 240 99 L140 99 Q132 99 132 104 Z"
          fill="#ff87ae"
        />

        {/* 4 Glossy Berries on Top Tier */}
        {[142, 172, 208, 238].map((bx) => (
          <g key={bx} transform={`translate(${bx}, 96)`}>
            <circle cx="0" cy="0" r="7" fill="#ff4778" />
            <ellipse cx="-2" cy="-2.2" rx="1.8" ry="2.2" fill="#ffffff" opacity="0.45" />
            <circle cx="0" cy="-7" r="2.2" fill="#7ed6be" />
          </g>
        ))}

        {/* 4 Pastel Striped Candles (Extinguished once blown out!) */}
        {CUT_CANDLE_X.map((cx, i) => (
          <g key={cx}>
            <rect x={cx - 3.5} y="67" width="7" height="32" rx="3" fill={CANDLE_COLORS[i]} />
            <line x1={cx - 3.5} y1="76" x2={cx + 3.5} y2="80" stroke="#ffffff" strokeWidth="1.6" opacity="0.7" />
            <line x1={cx - 3.5} y1="85" x2={cx + 3.5} y2="89" stroke="#ffffff" strokeWidth="1.6" opacity="0.7" />
            <line x1={cx} y1="62" x2={cx} y2="67" stroke="#4a374f" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx={cx} cy="62" r="1.2" fill="#8b6b7a" />
          </g>
        ))}
      </g>
    );
  };

  const litCount = litCandles.filter(Boolean).length;
  // Knife vertical plunge along the cake center line
  const knifeTipY = 78 + cutProgress * 164;
  const knifeTilt =
    cutProgress <= 0.02
      ? 12
      : 8 + Math.sin(cutProgress * Math.PI * 3) * 4.5;

  return (
    <div className="relative z-10 text-center">
      {/* Step Progress Dots */}
      <div className="mb-2 flex items-center justify-center gap-2 text-[11px] font-semibold text-[#7d687f]">
        <span className={stage === 'candles' ? 'text-[#f4688f] font-bold' : 'text-[#8c788e]'}>
          1. Blow Candles
        </span>
        <span aria-hidden="true">·</span>
        <span className={stage === 'cutting' ? 'text-[#f4688f] font-bold' : stage === 'sliced' ? 'text-[#2b9078]' : 'text-[#9e8ca0]'}>
          2. Cut with Knife
        </span>
      </div>

      {/* Stage Title & Copy */}
      <AnimatePresence mode="wait">
        {stage === 'candles' ? (
          <motion.div
            key="wish-header"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
          >
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] tracking-tight">
              Make a wish &amp; blow!
            </h2>
            <p className="text-xs sm:text-sm text-[#6d6272] mt-1.5">
              {litCount === 4
                ? 'Tap each glowing candle flame or press below to blow them out.'
                : `${litCount} ${litCount === 1 ? 'candle' : 'candles'} left — blow them out!`}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="cut-header"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
          >
            <p className="font-script text-xl sm:text-2xl font-bold text-[#f4688f] leading-none">
              {stage === 'sliced' ? 'Wish made!' : 'Candles blown out!'}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#372c3c] mt-1 tracking-tight">
              {stage === 'sliced' ? 'Sweetest Birthday Wish ✨' : 'Cut the cake with the knife ✨'}
            </h2>
            <p className="text-xs sm:text-sm text-[#6d6272] mt-1.5">
              {stage === 'sliced'
                ? 'First slice cut with love—your birthday surprise awaits!'
                : 'Drag the knife straight down across the cake, or tap Slice Below.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cake Stage */}
      <div
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        className={`relative mx-auto mt-2 max-w-[320px] sm:max-w-[380px] select-none ${
          stage === 'cutting' ? 'touch-none cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {/* Warm Butter-Yellow Ambient Halo Behind Cake */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 54% 48%, rgba(255, 236, 166, 0.72) 0%, rgba(255, 224, 168, 0.24) 48%, transparent 72%)',
          }}
        />

        <AnimatePresence mode="wait">
          {stage === 'candles' ? (
            <motion.svg
              key="stage-wish-svg"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              viewBox="0 0 380 280"
              className="relative z-10 w-full h-auto block"
              role="img"
              aria-label="Cute wishing teddy bear beside Aalu's 3-tier strawberry birthday cake"
            >
              <defs>
                <radialGradient id="bear-fur" cx="45%" cy="38%">
                  <stop offset="0%" stopColor="#fde0a8" />
                  <stop offset="68%" stopColor="#f5c072" />
                  <stop offset="100%" stopColor="#dfa052" />
                </radialGradient>
                <radialGradient id="warm-flame-glow">
                  <stop offset="0%" stopColor="#ffe885" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#ffbe55" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#ff9ebb" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="straw-red" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff6589" />
                  <stop offset="70%" stopColor="#e8305b" />
                  <stop offset="100%" stopColor="#b81b44" />
                </linearGradient>
              </defs>

              {/* Soft Ground Shadow Under Bear & Stand */}
              <ellipse cx="96" cy="245" rx="64" ry="12" fill="rgba(168, 132, 108, 0.16)" />
              <ellipse cx="250" cy="252" rx="88" ry="12" fill="rgba(168, 132, 108, 0.16)" />

              {/* ========== KAWAII WISHING TEDDY BEAR (LEFT) ========== */}
              <g className="animate-lore-float">
                {/* Back & Side Legs */}
                <ellipse cx="64" cy="222" rx="22" ry="26" transform="rotate(-12 64 222)" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <ellipse cx="62" cy="223" rx="12" ry="16" transform="rotate(-12 62 223)" fill="#ffb7c8" />
                <ellipse cx="128" cy="222" rx="22" ry="26" transform="rotate(12 128 222)" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <ellipse cx="130" cy="223" rx="12" ry="16" transform="rotate(12 130 223)" fill="#ffb7c8" />

                {/* Plump Torso & Cream Belly */}
                <ellipse cx="96" cy="198" rx="40" ry="42" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <ellipse cx="96" cy="202" rx="25" ry="28" fill="#ffeec9" opacity="0.85" />

                {/* Ears */}
                <circle cx="52" cy="112" r="17" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <circle cx="52" cy="113" r="10" fill="#ffb7c8" />
                <circle cx="140" cy="112" r="17" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <circle cx="140" cy="113" r="10" fill="#ffb7c8" />

                {/* Fluffy Head */}
                <ellipse cx="96" cy="134" rx="48" ry="42" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />

                {/* Striped Pastel Party Hat with Pom-Pom & Daisy */}
                <g transform="translate(96, 88) rotate(-8)">
                  <polygon points="-24,14 0,-42 24,14" fill="#ff9ebb" stroke="#e282a2" strokeWidth="1.2" />
                  <path d="M-17 0 L17 0 L12 -12 L-12 -12 Z" fill="#fffaf4" />
                  <path d="M-11 -16 L11 -16 L6 -27 L-6 -27 Z" fill="#a8dced" />
                  {/* Fluffy Pom-Pom */}
                  <circle cx="0" cy="-45" r="9" fill="#ffb3c8" stroke="#f08eaa" strokeWidth="1" />
                  {/* Tiny White Daisy on Hat */}
                  <g transform="translate(13, 6)">
                    <circle cx="-4" cy="0" r="3" fill="#ffffff" />
                    <circle cx="4" cy="0" r="3" fill="#ffffff" />
                    <circle cx="0" cy="-4" r="3" fill="#ffffff" />
                    <circle cx="0" cy="4" r="3" fill="#ffffff" />
                    <circle cx="0" cy="0" r="2.4" fill="#ffd166" />
                  </g>
                </g>

                {/* Cute Muzzle, Rosy Cheeks & Happy Closed Wishing Eyes */}
                <ellipse cx="96" cy="144" rx="17" ry="13" fill="#fff3dc" />
                <ellipse cx="64" cy="142" rx="10" ry="6.5" fill="#ff94b2" opacity="0.62" />
                <ellipse cx="128" cy="142" rx="10" ry="6.5" fill="#ff94b2" opacity="0.62" />

                {/* Closed ^ ^ Wishing Eyes */}
                <path d="M68 128 Q76 120 84 128" fill="none" stroke="#452b20" strokeWidth="2.8" strokeLinecap="round" />
                <path d="M108 128 Q116 120 124 128" fill="none" stroke="#452b20" strokeWidth="2.8" strokeLinecap="round" />

                {/* Cocoa Nose & Sweet Smile */}
                <ellipse cx="96" cy="138" rx="5.5" ry="4" fill="#593524" />
                <ellipse cx="94.5" cy="136.8" rx="1.8" ry="1" fill="#ffffff" opacity="0.55" />
                <path d="M89 144 Q93 149 96 144 Q99 149 103 144" fill="none" stroke="#593524" strokeWidth="2" strokeLinecap="round" />

                {/* Wishing Paws Pressed Together */}
                <ellipse cx="86" cy="178" rx="11" ry="18" transform="rotate(-18 86 178)" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
                <ellipse cx="106" cy="178" rx="11" ry="18" transform="rotate(18 106 178)" fill="url(#bear-fur)" stroke="#d99748" strokeWidth="1.2" />
              </g>

              {/* ========== 3-TIER STRAWBERRY CAKE & BOW PEDESTAL STAND (RIGHT) ========== */}
              <g>
                {/* Ceramic Lace Pedestal Stand */}
                <path d="M236 226 Q240 238 228 248 L272 248 Q260 238 264 226 Z" fill="#fff8f0" stroke="#e4d6c8" strokeWidth="1.2" />
                <ellipse cx="250" cy="224" rx="92" ry="14" fill="#d9e7f7" stroke="#c8d8ec" strokeWidth="1.4" />
                <ellipse cx="250" cy="221" rx="86" ry="11" fill="#fffcf8" />

                {/* Pink Satin Ribbon Bow Tied on Stand */}
                <g transform="translate(250, 237)">
                  <path d="M0 0 Q-16 -9 -18 2 Q-14 10 0 3 Z" fill="#ff9cb8" stroke="#ea7d9e" strokeWidth="1" />
                  <path d="M0 0 Q16 -9 18 2 Q14 10 0 3 Z" fill="#ff9cb8" stroke="#ea7d9e" strokeWidth="1" />
                  <path d="M-2 3 L-10 14 L-3 12 Z" fill="#f789a8" />
                  <path d="M2 3 L10 14 L3 12 Z" fill="#f789a8" />
                  <circle cx="0" cy="1" r="4.5" fill="#ff7fa3" stroke="#ea7d9e" strokeWidth="1" />
                </g>

                {/* Bottom Tier (Cream Sponge + Pink Scalloped Drips + Strawberries) */}
                <rect x="176" y="172" width="148" height="47" rx="10" fill="#ffefd6" stroke="#f0d9b8" strokeWidth="1" />
                <path
                  d="M176 184 Q186 196 196 185 Q206 197 216 185 Q226 196 236 185 Q248 197 260 185 Q272 197 284 185 Q296 196 308 185 Q316 194 324 184 L324 174 Q324 168 314 168 L186 168 Q176 168 176 174 Z"
                  fill="#ff9ab8"
                />
                {/* Cute Rainbow Sprinkles on Bottom */}
                <circle cx="192" cy="207" r="2" fill="#ff7aa4" />
                <circle cx="212" cy="211" r="2" fill="#85d6be" />
                <circle cx="234" cy="206" r="2" fill="#b8a4f5" />
                <circle cx="268" cy="210" r="2" fill="#ffd166" />
                <circle cx="292" cy="206" r="2" fill="#ff7aa4" />

                {/* Middle Tier (Soft Blush Pink + Cream Drips + Daisies) */}
                <rect x="194" y="128" width="112" height="40" rx="9" fill="#ffc4d6" stroke="#f2a8be" strokeWidth="1" />
                <path
                  d="M194 139 Q204 150 214 139 Q224 151 234 139 Q246 151 258 139 Q270 151 282 139 Q294 150 306 139 L306 130 Q306 125 298 125 L202 125 Q194 125 194 130 Z"
                  fill="#fff7ee"
                />

                {/* Top Tier (Warm Cream + Glossy Icing + Strawberries) */}
                <rect x="212" y="92" width="76" height="33" rx="8" fill="#fff2da" stroke="#eed4b0" strokeWidth="1" />
                <path
                  d="M212 102 Q220 112 228 102 Q238 113 248 102 Q258 113 268 102 Q278 112 288 102 L288 94 Q288 89 280 89 L220 89 Q212 89 212 94 Z"
                  fill="#fffcf7"
                />

                {/* Strawberries & Cream Swirls Perched Across Tiers */}
                {[
                  [192, 166],
                  [306, 166],
                  [206, 123],
                  [294, 123],
                  [222, 87],
                  [250, 86],
                  [278, 87],
                ].map(([sx, sy], idx) => (
                  <g key={idx} transform={`translate(${sx}, ${sy})`}>
                    <path d="M0 -6 Q6 -5 5 3 Q2 8 0 9 Q-2 8 -5 3 Q-6 -5 0 -6 Z" fill="url(#straw-red)" />
                    <path d="M-3 -5 L0 -3 L3 -5 L1 -7 L-1 -7 Z" fill="#68c98a" />
                    <ellipse cx="-1.8" cy="-2" rx="1" ry="1.8" fill="#ffffff" opacity="0.45" />
                  </g>
                ))}

                {/* Cute Whipped Cream Dollops & Tiny Daisies */}
                {[
                  [228, 166],
                  [272, 166],
                  [248, 166],
                  [234, 124],
                  [266, 124],
                ].map(([wx, wy], idx) => (
                  <g key={idx} transform={`translate(${wx}, ${wy})`}>
                    <ellipse cx="0" cy="1" rx="7" ry="4.5" fill="#fff9f2" />
                    <path d="M-4 0 Q0 -7 4 0 Z" fill="#ffffff" />
                  </g>
                ))}

                {/* 4 Interactive Striped Candles */}
                {WISH_CANDLE_X.map((cx, i) => {
                  const isLit = litCandles[i];
                  const cyBottom = 87;
                  const cyTop = 62;
                  const hasSmoke = smokeTriggers[i] > 0 && !isLit;
                  return (
                    <g
                      key={cx}
                      onClick={() => handleToggleCandle(i)}
                      className={isLit ? 'cursor-pointer' : ''}
                    >
                      <rect x={cx - 14} y={cyTop - 24} width="28" height="58" fill="transparent" />
                      <rect x={cx - 3.2} y={cyTop} width="6.4" height={cyBottom - cyTop} rx="3" fill={CANDLE_COLORS[i]} />
                      <line x1={cx - 3} y1={cyTop + 8} x2={cx + 3} y2={cyTop + 12} stroke="#ffffff" strokeWidth="1.5" opacity="0.7" />
                      <line x1={cx - 3} y1={cyTop + 16} x2={cx + 3} y2={cyTop + 20} stroke="#ffffff" strokeWidth="1.5" opacity="0.7" />
                      <line x1={cx} y1={cyTop - 4} x2={cx} y2={cyTop} stroke="#5a475f" strokeWidth="1.3" />
                      {isLit && (
                        <g className="animate-candle-flicker">
                          <circle cx={cx} cy={cyTop - 10} r="11" fill="url(#warm-flame-glow)" />
                          <path
                            d={`M${cx} ${cyTop - 18} Q${cx + 4.5} ${cyTop - 10} ${cx} ${cyTop - 3} Q${cx - 4.5} ${cyTop - 10} ${cx} ${cyTop - 18} Z`}
                            fill="#ffad33"
                          />
                          <path
                            d={`M${cx} ${cyTop - 14} Q${cx + 2} ${cyTop - 8} ${cx} ${cyTop - 4} Q${cx - 2} ${cyTop - 8} ${cx} ${cyTop - 14} Z`}
                            fill="#fff9d6"
                          />
                        </g>
                      )}
                      {hasSmoke && (
                        <motion.path
                          key={`wish-smoke-${i}-${smokeTriggers[i]}`}
                          initial={{ opacity: 0.75, y: 0 }}
                          animate={{ opacity: 0, y: -14 }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          d={`M${cx} ${cyTop - 5} Q${cx - 3} ${cyTop - 12} ${cx + 2} ${cyTop - 19}`}
                          fill="none"
                          stroke="#c9b4d8"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  );
                })}

                {/* Gentle Animated Breath Gust Sweeping Across Candles When Blowing */}
                {gustActive && (
                  <motion.g
                    initial={{ opacity: 0, x: -34 }}
                    animate={{ opacity: [0, 0.9, 0], x: 26 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                  >
                    <path
                      d="M175 45 Q215 36 255 44 Q270 47 282 40"
                      fill="none"
                      stroke="#ffd4e5"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M168 56 Q210 49 252 55 Q272 58 286 52"
                      fill="none"
                      stroke="#fff4c4"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </motion.g>
                )}
              </g>
            </motion.svg>
          ) : (
            <motion.svg
              key="stage-cut-svg"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              viewBox="0 0 380 280"
              className="relative z-10 w-full h-auto block"
              role="img"
              aria-label="3-tier pastel cake ready to be cut with a cake knife"
            >
              <defs>
                <radialGradient id="warm-flame-glow">
                  <stop offset="0%" stopColor="#ffe885" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#ffbe55" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#ff9ebb" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="knife-blade" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="52%" stopColor="#e8eef7" />
                  <stop offset="100%" stopColor="#c9d5e6" />
                </linearGradient>
                <linearGradient id="knife-handle" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff9dc0" />
                  <stop offset="100%" stopColor="#f4688f" />
                </linearGradient>
                <clipPath id="cut-half-left">
                  <rect x="0" y="0" width="190" height="280" />
                </clipPath>
                <clipPath id="cut-half-right">
                  <rect x="190" y="0" width="190" height="280" />
                </clipPath>
              </defs>

              {/* Soft Sponge Cross-Section Revealed As Halves Part */}
              {cutProgress > 0.15 && (
                <g opacity={Math.min(1, cutProgress * 1.4)}>
                  <rect x="180" y="102" width="20" height="38" fill="#ffd98a" />
                  <rect x="180" y="142" width="20" height="45" fill="#d0c2f8" />
                  <rect x="180" y="191" width="20" height="49" fill="#ffccd9" />
                </g>
              )}

              {/* Left & Right Cake Halves */}
              {renderSplitCakeHalf('left')}
              {renderSplitCakeHalf('right')}

              {/* Vertical Dashed Center Cut Guide Line */}
              {stage === 'cutting' && (
                <g>
                  <line
                    x1="190"
                    y1="70"
                    x2="190"
                    y2="246"
                    stroke="#8f8296"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                    opacity="0.72"
                  />
                  {cutProgress > 0.02 && (
                    <line
                      x1="190"
                      y1="74"
                      x2="190"
                      y2={knifeTipY}
                      stroke="#ff6b96"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              )}

              {/* Animated Pastel & Silver Cake Knife */}
              {stage === 'cutting' && (
                <motion.g
                  animate={
                    cutProgress <= 0.02 && !isAutoSlicing
                      ? { y: [0, 7, 0] }
                      : { y: 0 }
                  }
                  transition={
                    cutProgress <= 0.02 && !isAutoSlicing
                      ? { repeat: Infinity, duration: 1.5, ease: 'easeInOut' }
                      : { duration: 0.1 }
                  }
                >
                  <g transform={`translate(190, ${knifeTipY}) rotate(${knifeTilt})`}>
                    {/* Subtle shadow beneath knife */}
                    <ellipse cx="14" cy="-12" rx="18" ry="5" fill="rgba(72, 42, 62, 0.12)" />
                    {/* Gleaming silver serrated blade pointing straight to the cut seam (0,0) */}
                    <path
                      d="M0 0 Q10 -14 38 -34 L44 -26 Q18 -6 3 2 Z"
                      fill="url(#knife-blade)"
                      stroke="#aebbd0"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                    {/* Specular edge shine on blade */}
                    <path
                      d="M7 -4 L37 -29"
                      stroke="#ffffff"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      opacity="0.85"
                    />
                    {/* Golden collar bolster */}
                    <rect
                      x="37"
                      y="-38"
                      width="7"
                      height="13"
                      rx="2.5"
                      transform="rotate(-38 40 -31)"
                      fill="#ffd166"
                      stroke="#e0aa3e"
                      strokeWidth="1"
                    />
                    {/* Strawberry-pink cake knife handle with tiny cream heart */}
                    <path
                      d="M42 -34 L72 -58 Q79 -63 83 -57 Q87 -51 80 -46 L49 -23 Z"
                      fill="url(#knife-handle)"
                      stroke="#d94f78"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                    <circle cx="66" cy="-46" r="2.2" fill="#fff7ee" opacity="0.9" />
                    {/* Cute downward drag indicator arrow when poised above cake */}
                    {cutProgress <= 0.02 && (
                      <path
                        d="M0 7 L0 19 M-4 15 L0 20 L4 15"
                        fill="none"
                        stroke="#ff6893"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                </motion.g>
              )}

              {/* Resting Knife beside plate once sliced */}
              {stage === 'sliced' && (
                <motion.g
                  initial={{ opacity: 0, x: -24, y: -30 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  transform="translate(274, 246) rotate(22)"
                >
                  <path
                    d="M0 0 Q12 -10 38 -20 L42 -12 Q18 -3 2 3 Z"
                    fill="url(#knife-blade)"
                    stroke="#aebbd0"
                    strokeWidth="1.1"
                  />
                  <rect
                    x="38"
                    y="-22"
                    width="6"
                    height="11"
                    rx="2"
                    transform="rotate(-22 41 -17)"
                    fill="#ffd166"
                    stroke="#e0aa3e"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M43 -18 L72 -31 Q78 -33 80 -27 Q82 -21 76 -19 L46 -8 Z"
                    fill="url(#knife-handle)"
                    stroke="#d94f78"
                    strokeWidth="1.1"
                  />
                </motion.g>
              )}
            </motion.svg>
          )}
        </AnimatePresence>

        {/* 60fps Overlay Sparkles, Smoke & Confetti Canvas */}
        <canvas
          ref={canvasRef}
          width={380}
          height={280}
          className="pointer-events-none absolute inset-0 z-20 w-full h-full"
        />
      </div>

      {/* Action Buttons matching Stitched Strawberry-Pink 3D Pill UI */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {stage === 'candles' && (
          <button
            type="button"
            onClick={handleMakeWish}
            disabled={gustActive}
            className="surprise-btn-pink min-h-[48px] px-8 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-65 whitespace-nowrap"
          >
            <Wind className="w-4 h-4" aria-hidden="true" />
            <span>{gustActive ? 'Blowing...' : 'Blow Candles ✨'}</span>
          </button>
        )}

        {stage === 'cutting' && (
          <button
            type="button"
            onClick={handleAutoCut}
            disabled={isAutoSlicing}
            className="surprise-btn-pink min-h-[48px] px-8 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-65 whitespace-nowrap"
          >
            <span>{isAutoSlicing ? 'Slicing...' : 'Slice with Knife 🔪'}</span>
          </button>
        )}

        {stage === 'sliced' && (
          <>
            {!hideReplay && (
              <button
                type="button"
                onClick={handleReplay}
                className="min-h-[44px] px-4 py-2.5 rounded-full bg-white/80 border border-[#f2cbd8] text-xs font-semibold text-[#5a4258] inline-flex items-center gap-1.5 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#f4688f]" />
                <span>Replay</span>
              </button>
            )}
            {primaryDoneLabel && onDone && (
              <button
                type="button"
                onClick={onDone}
                className="surprise-btn-pink min-h-[48px] px-7 py-3 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>{primaryDoneLabel}</span>
              </button>
            )}
          </>
        )}

        {extraActions}
      </div>
    </div>
  );
}
