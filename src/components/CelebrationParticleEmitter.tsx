import { useEffect, useRef } from 'react';

interface CelebrationParticleEmitterProps {
  active: boolean;
  smoothMode?: boolean;
  burstKey?: number;
}

interface EmitterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  twinklePhase: number;
  life: number;
  maxLife: number;
  kind: 'sparkle-star' | 'five-star' | 'confetti';
}

const CONFETTI_COLORS = [
  '#ff6b96',
  '#ffd166',
  '#b8a4f5',
  '#85d6be',
  '#ff9ebb',
  '#ffe599',
  '#f48fb1',
] as const;

export function CelebrationParticleEmitter({
  active,
  smoothMode = false,
  burstKey = 0,
}: CelebrationParticleEmitterProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const prevActiveRef = useRef(false);
  const spawnTriggerRef = useRef<(() => void) | null>(null);

  activeRef.current = active;

  // Trigger an immediate celebratory burst whenever `active` transitions from false -> true
  useEffect(() => {
    if (active && !prevActiveRef.current) {
      spawnTriggerRef.current?.();
    }
    prevActiveRef.current = active;
  }, [active, burstKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewW = Math.max(2, canvas.clientWidth || window.innerWidth || 390);
    let viewH = Math.max(2, canvas.clientHeight || window.innerHeight || 844);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width >= 2 && rect.height >= 2) {
          viewW = Math.round(rect.width);
          viewH = Math.round(rect.height);
        }
      });
      resizeObserver.observe(canvas);
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const particles: EmitterParticle[] = [];
    const maxParticles = smoothMode ? 70 : 140;

    const addBurst = (cx: number, cy: number, count: number, spreadSpeed: number) => {
      if (prefersReducedMotion) return;
      for (let i = 0; i < count; i++) {
        if (particles.length >= maxParticles) break;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.65;
        const speed = spreadSpeed * (0.45 + Math.random() * 0.85);
        const r = Math.random();
        const kind: EmitterParticle['kind'] =
          r < 0.36 ? 'sparkle-star' : r < 0.58 ? 'five-star' : 'confetti';

        particles.push({
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 28,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: kind === 'confetti' ? 6 + Math.random() * 5 : 5 + Math.random() * 6,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 5.2,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 3.5 + Math.random() * 4.5,
          twinklePhase: Math.random() * Math.PI * 2,
          life: 1.8 + Math.random() * 1.4,
          maxLife: 3.2,
          kind,
        });
      }
    };

    const addFallingConfetti = (w: number, count: number) => {
      if (prefersReducedMotion) return;
      for (let i = 0; i < count; i++) {
        if (particles.length >= maxParticles) break;
        const isStar = i % 3 === 0;
        particles.push({
          x: Math.random() * w,
          y: -14 - Math.random() * 24,
          vx: (Math.random() - 0.5) * 48,
          vy: 75 + Math.random() * 95,
          size: isStar ? 5 + Math.random() * 4.5 : 6 + Math.random() * 5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 4.2,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 4 + Math.random() * 4,
          twinklePhase: Math.random() * Math.PI * 2,
          life: 2.8 + Math.random() * 1.4,
          maxLife: 4.2,
          kind: isStar ? 'sparkle-star' : 'confetti',
        });
      }
    };

    // Pre-bake star & sparkle sprites per palette color once so rendering uses fast drawImage
    const spriteCache = new Map<string, { sparkle: HTMLCanvasElement; five: HTMLCanvasElement }>();
    const makeStarCanvas = (color: string, fivePoint: boolean) => {
      const s = 28;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      const g = c.getContext('2d');
      if (g) {
        const mid = s / 2;
        const r = mid * 0.85;
        g.fillStyle = color;
        g.beginPath();
        if (fivePoint) {
          const innerR = r * 0.45;
          for (let i = 0; i < 10; i++) {
            const rad = i % 2 === 0 ? r : innerR;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const x = mid + Math.cos(a) * rad;
            const y = mid + Math.sin(a) * rad;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
        } else {
          g.moveTo(mid, mid - r);
          g.lineTo(mid + r * 0.26, mid - r * 0.26);
          g.lineTo(mid + r, mid);
          g.lineTo(mid + r * 0.26, mid + r * 0.26);
          g.lineTo(mid, mid + r);
          g.lineTo(mid - r * 0.26, mid + r * 0.26);
          g.lineTo(mid - r, mid);
          g.lineTo(mid - r * 0.26, mid - r * 0.26);
        }
        g.closePath();
        g.fill();
      }
      return c;
    };
    for (const col of CONFETTI_COLORS) {
      spriteCache.set(col, {
        sparkle: makeStarCanvas(col, false),
        five: makeStarCanvas(col, true),
      });
    }

    const triggerCakeCelebrationBurst = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      addBurst(w * 0.5, h * 0.5, smoothMode ? 28 : 54, 240);
      addBurst(w * 0.28, h * 0.42, smoothMode ? 10 : 18, 180);
      addBurst(w * 0.72, h * 0.42, smoothMode ? 10 : 18, 180);
    };

    spawnTriggerRef.current = triggerCakeCelebrationBurst;
    if (activeRef.current) {
      triggerCakeCelebrationBurst();
    }

    let last = performance.now();
    let emitTimer = 0;
    let time = 0;
    let raf = 0;

    const handleVisibility = () => {
      if (!document.hidden) {
        last = performance.now();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const loop = (now: number) => {
      if (document.hidden) {
        raf = requestAnimationFrame(loop);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      time += dt;

      const w = viewW;
      const h = viewH;
      if (w < 2 || h < 2) {
        raf = requestAnimationFrame(loop);
        return;
      }

      if (!activeRef.current && particles.length === 0) {
        raf = requestAnimationFrame(loop);
        return;
      }

      const dpr = smoothMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (activeRef.current && !prefersReducedMotion) {
        emitTimer += dt;
        const interval = smoothMode ? 0.55 : 0.34;
        if (emitTimer >= interval) {
          emitTimer = 0;
          addFallingConfetti(w, smoothMode ? 3 : 6);
          // Occasional sparkling fountain near the cake crown
          if (Math.random() < 0.65) {
            addBurst(
              w * (0.34 + Math.random() * 0.32),
              h * (0.38 + Math.random() * 0.22),
              smoothMode ? 4 : 8,
              155
            );
          }
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);

      const damp = Math.exp(-0.55 * dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0 || p.y > h + 30) {
          const lastIdx = particles.length - 1;
          if (i !== lastIdx) particles[i] = particles[lastIdx];
          particles.pop();
          continue;
        }

        // Gentle gravity + air drag + fluttering sway
        p.vx *= damp;
        p.vy += (p.kind === 'confetti' ? 115 : 65) * dt;
        p.x += (p.vx + Math.sin(time * 3.2 + p.twinklePhase) * 18) * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.tilt += p.vTilt * dt;

        const fadeOut = Math.min(1, p.life / 0.55);
        const twinkle =
          p.kind === 'confetti'
            ? 0.92
            : 0.55 + 0.45 * Math.sin(time * 7.5 + p.twinklePhase);

        ctx.globalAlpha = Math.max(0, Math.min(1, fadeOut * twinkle));
        const cos = Math.cos(p.rotation) * dpr;
        const sin = Math.sin(p.rotation) * dpr;

        if (p.kind === 'confetti') {
          const scaleY = Math.max(0.22, Math.abs(Math.cos(p.tilt)));
          ctx.setTransform(cos, sin, -sin * scaleY, cos * scaleY, p.x * dpr, p.y * dpr);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.55, -p.size * 0.32, p.size * 1.1, p.size * 0.64);
        } else {
          ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
          const sprites = spriteCache.get(p.color);
          if (sprites) {
            const img = p.kind === 'five-star' ? sprites.five : sprites.sparkle;
            const drawSz = p.size * 1.85;
            ctx.drawImage(img, -drawSz * 0.5, -drawSz * 0.5, drawSz, drawSz);
          }
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (resizeObserver) resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      spawnTriggerRef.current = null;
    };
  }, [smoothMode, burstKey]);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-15 w-full h-full" />;
}
