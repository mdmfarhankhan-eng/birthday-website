import { useEffect, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { FINALE_MEMORY_PHOTOS } from './LoreOrnaments';

export type CupidStageLabel = 'appear' | 'shooting' | 'gallery' | 'combine' | 'cake' | 'transform';

interface CupidFinaleCanvasProps {
  photos: string[];
  smoothMode: boolean;
  sequenceKey: number;
  active: boolean;
  hideForeground?: boolean;
  onStageChange?: (stage: CupidStageLabel) => void;
  onPhotoShot?: (current: number, total: number) => void;
  onComplete?: () => void;
}

interface CachedPhotoSprites {
  card: HTMLCanvasElement;
  cardSm: HTMLCanvasElement;
  raw: HTMLCanvasElement;
}

interface CakeLayerCanvases {
  pedestal: HTMLCanvasElement;
  tierPhotos: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  tierFrosting: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  decorations: HTMLCanvasElement;
  plaque: HTMLCanvasElement;
}

interface GalleryAnchor {
  nx: number;
  ny: number;
  depth: number;
  tilt: number;
}

interface MemorySlot {
  photoIdx: number;
  tierIndex: 0 | 1 | 2;
  isPrimaryTile: boolean;
  launchTime: number;
  exitTime: number;
  cakeX: number;
  cakeY: number;
  cakeW: number;
  cakeH: number;
  floatPhaseX: number;
  floatPhaseY: number;
  floatFreqX: number;
  floatFreqY: number;
  rotPhase: number;
  heroTilt: number;
  curX: number;
  curY: number;
  curW: number;
  curH: number;
  curScaleY: number;
  curRot: number;
  curAlpha: number;
  curGlowAlpha: number;
  curShadowAlpha: number;
  rawMix: number;
  zOrder: number;
  shotFlashDone: boolean;
  settleBurstDone: boolean;
  trailLen: number;
  trailX: Float32Array;
  trailY: Float32Array;
}

interface SkyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'heart' | 'star' | 'petal' | 'spark';
}

const COLORS = ['#ff6b96', '#ffd166', '#b8a4f5', '#85d6be', '#ff9ebb', '#ffe8a3'];

// Exact 3-Tier Cylindrical Cake Dimensions (centered around cakeCx, cakeCy)
const TIER1 = { w: 276, h: 76, topY: 26, bottomY: 102, curveR: 15, cols: 6 };
const TIER2 = { w: 208, h: 66, topY: -40, bottomY: 26, curveR: 12, cols: 4 };
const TIER3 = { w: 136, h: 60, topY: -100, bottomY: -40, curveR: 10, cols: 3 };

const DESKTOP_GALLERY_ANCHORS: GalleryAnchor[] = [
  { nx: 0.24, ny: 0.50, depth: 0.86, tilt: -0.05 },
  { nx: 0.76, ny: 0.50, depth: 0.86, tilt: 0.05 },
  { nx: 0.21, ny: 0.29, depth: 0.76, tilt: -0.07 },
  { nx: 0.79, ny: 0.29, depth: 0.76, tilt: 0.07 },
  { nx: 0.24, ny: 0.70, depth: 0.80, tilt: 0.04 },
  { nx: 0.76, ny: 0.70, depth: 0.80, tilt: -0.04 },
  { nx: 0.10, ny: 0.41, depth: 0.62, tilt: -0.08 },
  { nx: 0.90, ny: 0.41, depth: 0.62, tilt: 0.08 },
  { nx: 0.11, ny: 0.62, depth: 0.60, tilt: 0.06 },
  { nx: 0.89, ny: 0.62, depth: 0.60, tilt: -0.06 },
  { nx: 0.12, ny: 0.21, depth: 0.50, tilt: -0.07 },
  { nx: 0.88, ny: 0.21, depth: 0.50, tilt: 0.07 },
  { nx: 0.50, ny: 0.52, depth: 0.90, tilt: 0.01 },
];

const MOBILE_GALLERY_ANCHORS: GalleryAnchor[] = [
  { nx: 0.16, ny: 0.34, depth: 0.84, tilt: -0.06 },
  { nx: 0.84, ny: 0.34, depth: 0.84, tilt: 0.06 },
  { nx: 0.18, ny: 0.73, depth: 0.82, tilt: -0.05 },
  { nx: 0.82, ny: 0.73, depth: 0.82, tilt: 0.05 },
  { nx: 0.10, ny: 0.51, depth: 0.68, tilt: -0.07 },
  { nx: 0.90, ny: 0.51, depth: 0.68, tilt: 0.07 },
  { nx: 0.38, ny: 0.77, depth: 0.76, tilt: -0.03 },
  { nx: 0.62, ny: 0.77, depth: 0.76, tilt: 0.03 },
  { nx: 0.13, ny: 0.21, depth: 0.54, tilt: -0.08 },
  { nx: 0.87, ny: 0.21, depth: 0.54, tilt: 0.08 },
  { nx: 0.11, ny: 0.64, depth: 0.58, tilt: -0.06 },
  { nx: 0.89, ny: 0.64, depth: 0.58, tilt: 0.06 },
  { nx: 0.50, ny: 0.53, depth: 0.88, tilt: 0.01 },
];

function getGalleryAnchor(index: number, isNarrow: boolean): GalleryAnchor {
  const list = isNarrow ? MOBILE_GALLERY_ANCHORS : DESKTOP_GALLERY_ANCHORS;
  if (index < list.length) return list[index];
  const extra = index - list.length;
  const side = extra % 2 === 0 ? -1 : 1;
  const row = Math.floor(extra / 2);
  return {
    nx: side < 0 ? 0.09 + (row % 2) * 0.04 : 0.91 - (row % 2) * 0.04,
    ny: 0.26 + ((row * 0.17) % 0.52),
    depth: 0.42,
    tilt: side * 0.06,
  };
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeInOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 16 * c * c * c * c * c : 1 - Math.pow(-2 * c + 2, 5) / 2;
}

function easeOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return Math.sin((c * Math.PI) / 2);
}

function easeInOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function makeGlowSprite(
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 2, r, r, r);
    for (const [offset, col] of stops) {
      grad.addColorStop(offset, col);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

function makeCardShadowSprite(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const pad = size * 0.11;
    const boxSize = size - pad * 2;
    for (let layer = 0; layer < 6; layer++) {
      const expand = (5 - layer) * (size * 0.016);
      g.fillStyle = `rgba(112, 62, 92, ${0.032 + layer * 0.012})`;
      g.beginPath();
      g.roundRect(
        pad - expand,
        pad - expand + size * 0.025,
        boxSize + expand * 2,
        boxSize + expand * 2,
        size * 0.08 + expand * 0.4
      );
      g.fill();
    }
  }
  return c;
}

function drawCroppedRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const targetRatio = dw / dh;
  const imgRatio = iw / ih;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = (iw - sw) * 0.5;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) * 0.25; // gentle upper bias keeps portrait faces centered nicely
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function buildPhotoSpriteSet(img: HTMLImageElement | null): CachedPhotoSprites {
  // 1. Crisp High-Res Pre-framed Pink-White Photo Card (320x320)
  const card = document.createElement('canvas');
  card.width = 320;
  card.height = 320;
  const cctx = card.getContext('2d');
  if (cctx) {
    cctx.fillStyle = '#fffaf5';
    cctx.strokeStyle = '#ffadc5';
    cctx.lineWidth = 8;
    cctx.beginPath();
    cctx.roundRect(8, 8, 304, 304, 28);
    cctx.fill();
    cctx.stroke();

    // Champagne-gold inner rim accent
    cctx.strokeStyle = 'rgba(255, 214, 148, 0.72)';
    cctx.lineWidth = 2.5;
    cctx.beginPath();
    cctx.roundRect(17, 17, 286, 286, 22);
    cctx.stroke();

    cctx.save();
    cctx.beginPath();
    cctx.roundRect(22, 22, 276, 276, 19);
    cctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      drawCroppedRect(cctx, img, 22, 22, 276, 276);
    } else {
      const grad = cctx.createLinearGradient(22, 22, 298, 298);
      grad.addColorStop(0, '#ff9ebb');
      grad.addColorStop(1, '#c9b1eb');
      cctx.fillStyle = grad;
      cctx.fillRect(22, 22, 276, 276);
    }
    cctx.restore();
  }

  // 2. Anti-shimmer 160x160 two-step mipmap card for floating background gallery
  const cardMid = document.createElement('canvas');
  cardMid.width = 224;
  cardMid.height = 224;
  const midCtx = cardMid.getContext('2d');
  if (midCtx) {
    midCtx.imageSmoothingEnabled = true;
    midCtx.imageSmoothingQuality = 'high';
    midCtx.drawImage(card, 0, 0, 224, 224);
  }

  const cardSm = document.createElement('canvas');
  cardSm.width = 160;
  cardSm.height = 160;
  const smCtx = cardSm.getContext('2d');
  if (smCtx) {
    smCtx.imageSmoothingEnabled = true;
    smCtx.imageSmoothingQuality = 'high';
    smCtx.drawImage(cardMid, 0, 0, 160, 160);
  }

  // 3. Borderless High-Res Tile (256x256) used to seamlessly wrap the 3-Tier Cake
  const raw = document.createElement('canvas');
  raw.width = 256;
  raw.height = 256;
  const rctx = raw.getContext('2d');
  if (rctx) {
    if (img && img.complete && img.naturalWidth > 0) {
      drawCroppedRect(rctx, img, 0, 0, 256, 256);
    } else {
      const grad = rctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#ff8ec6');
      grad.addColorStop(1, '#c77dff');
      rctx.fillStyle = grad;
      rctx.fillRect(0, 0, 256, 256);
    }
  }

  return { card, cardSm, raw };
}

function buildGalleryAndCakeSlots(
  photoCount: number,
  shootStart: number,
  shootStep: number,
  shootEnd: number
): MemorySlot[] {
  const slots: MemorySlot[] = [];
  const safeCount = Math.max(1, photoCount);

  // Exact 12 cylindrical cake panels across 3 tiers (6 Bottom + 4 Middle + 2 visible front cols on Top = 12 panels,
  // with TIER3.cols=3 in renderer; map 12 panels across TIER1(6), TIER2(4), TIER3(2..3))
  const cakePanels: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    tierIndex: 0 | 1 | 2;
  }> = [];

  const w1 = TIER1.w / TIER1.cols;
  for (let col = 0; col < TIER1.cols; col++) {
    cakePanels.push({
      x: -TIER1.w / 2 + w1 * (col + 0.5),
      y: (TIER1.topY + TIER1.bottomY) / 2,
      w: w1,
      h: TIER1.h,
      tierIndex: 0,
    });
  }

  const w2 = TIER2.w / TIER2.cols;
  for (let col = 0; col < TIER2.cols; col++) {
    cakePanels.push({
      x: -TIER2.w / 2 + w2 * (col + 0.5),
      y: (TIER2.topY + TIER2.bottomY) / 2,
      w: w2,
      h: TIER2.h,
      tierIndex: 1,
    });
  }

  const w3 = TIER3.w / TIER3.cols;
  for (let col = 0; col < TIER3.cols; col++) {
    cakePanels.push({
      x: -TIER3.w / 2 + w3 * (col + 0.5),
      y: (TIER3.topY + TIER3.bottomY) / 2,
      w: w3,
      h: TIER3.h,
      tierIndex: 2,
    });
  }

  const totalSlots = Math.max(safeCount, cakePanels.length);
  for (let i = 0; i < totalSlots; i++) {
    const panel = cakePanels[i % cakePanels.length];
    const isHero = i < safeCount;
    const launchTime = isHero ? shootStart + i * shootStep : shootStart + (i % safeCount) * shootStep;
    const isLastHero = i === safeCount - 1;
    const exitTime = isHero
      ? isLastHero
        ? shootEnd
        : launchTime + shootStep + 0.04
      : shootEnd;

    slots.push({
      photoIdx: i % safeCount,
      tierIndex: panel.tierIndex,
      isPrimaryTile: i < cakePanels.length,
      launchTime,
      exitTime,
      cakeX: panel.x,
      cakeY: panel.y,
      cakeW: panel.w,
      cakeH: panel.h,
      floatPhaseX: i * 1.37,
      floatPhaseY: i * 2.13 + 0.7,
      floatFreqX: 0.42 + (i % 4) * 0.08,
      floatFreqY: 0.48 + (i % 3) * 0.09,
      rotPhase: i * 1.7,
      heroTilt: (i % 2 === 0 ? -1 : 1) * (0.022 + (i % 3) * 0.008),
      curX: 0,
      curY: 0,
      curW: 40,
      curH: 40,
      curScaleY: 1,
      curRot: 0,
      curAlpha: 0,
      curGlowAlpha: 0,
      curShadowAlpha: 0,
      rawMix: 0,
      zOrder: 0,
      shotFlashDone: false,
      settleBurstDone: false,
      trailLen: 0,
      trailX: new Float32Array(18),
      trailY: new Float32Array(18),
    });
  }

  return slots;
}

export function CupidFinaleCanvas({
  photos,
  smoothMode,
  sequenceKey,
  active,
  hideForeground = false,
  onStageChange,
  onPhotoShot,
  onComplete,
}: CupidFinaleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageChangeRef = useRef(onStageChange);
  const photoShotRef = useRef(onPhotoShot);
  const completeRef = useRef(onComplete);
  const hideForegroundRef = useRef(hideForeground);
  stageChangeRef.current = onStageChange;
  photoShotRef.current = onPhotoShot;
  completeRef.current = onComplete;
  hideForegroundRef.current = hideForeground;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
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

    const effectivePhotos = photos.length > 0 ? photos : FINALE_MEMORY_PHOTOS;
    const photoCount = effectivePhotos.length;

    // Sequence Timing Constants (Fast & Smooth Showcase -> Layered Gallery -> Snappy Tiered Cake Assembly)
    const SHOOT_START = 0.9;
    const SHOOT_STEP = 1.25; // Brisk arrival, clear center showcase, and swift glide into the gallery
    const SHOOT_END = SHOOT_START + photoCount * SHOOT_STEP;
    const GALLERY_START = SHOOT_END;
    const COMBINE_START = GALLERY_START + 1.15; // Crisp pause to enjoy the full floating gallery
    const CAKE_START = COMBINE_START + 1.85; // Fast coordinated assembly of Bottom -> Middle -> Top tiers
    const TRANSFORM_START = CAKE_START + 1.75; // Frosting, pearls, berries, plaque & candles light briskly

    // Pre-bake sprites and rebuild layered 3-tier cake canvases whenever an image finishes loading
    const spriteCache: CachedPhotoSprites[] = effectivePhotos.map(() => buildPhotoSpriteSet(null));
    let cakeLayers: CakeLayerCanvases | null = null;
    let cakeBodyDirty = true;
    let loadedPhotoCount = 0;

    effectivePhotos.forEach((src, idx) => {
      const img = new Image();
      if (src.startsWith('http')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        spriteCache[idx] = buildPhotoSpriteSet(img);
        cakeBodyDirty = true;
        loadedPhotoCount++;
      };
      img.src = src;
    });

    const createCakeCanvas = (scale: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] => {
      const cw = 380 * scale;
      const ch = 380 * scale;
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d');
      if (g) {
        g.translate(cw * 0.5, ch * 0.5 + 20 * scale);
        g.scale(scale, scale);
      }
      return [c, g];
    };

    const getCakeAssemblyLayers = (): CakeLayerCanvases => {
      if (cakeLayers && !cakeBodyDirty) return cakeLayers;
      const scale = smoothMode ? 1.5 : 2;

      // 1. Pedestal Stand Layer
      const [pedestal, gp] = createCakeCanvas(scale);
      if (gp) {
        gp.fillStyle = 'rgba(130, 96, 122, 0.18)';
        gp.beginPath();
        gp.ellipse(0, 146, 162, 16, 0, 0, Math.PI * 2);
        gp.fill();

        const pedGrad = gp.createLinearGradient(-46, 0, 46, 0);
        pedGrad.addColorStop(0, '#dfd4f0');
        pedGrad.addColorStop(0.5, '#fffaf4');
        pedGrad.addColorStop(1, '#dfd4f0');
        gp.fillStyle = pedGrad;
        gp.beginPath();
        gp.moveTo(-34, 108);
        gp.lineTo(34, 108);
        gp.quadraticCurveTo(22, 126, 54, 140);
        gp.lineTo(-54, 140);
        gp.quadraticCurveTo(-22, 126, -34, 108);
        gp.closePath();
        gp.fill();

        gp.fillStyle = '#fff9f2';
        gp.strokeStyle = '#ffd69e';
        gp.lineWidth = 2.6;
        gp.beginPath();
        gp.ellipse(0, 105, 160, 20, 0, 0, Math.PI * 2);
        gp.fill();
        gp.stroke();
      }

      // Helper: Cylinder Photo Body + Shading for a single tier
      const bakeTierPhotoLayer = (
        tier: { w: number; h: number; topY: number; bottomY: number; curveR: number; cols: number },
        startIdx: number
      ): HTMLCanvasElement => {
        const [c, g] = createCakeCanvas(scale);
        if (!g) return c;
        const halfW = tier.w / 2;
        const colW = tier.w / tier.cols;

        g.fillStyle = 'rgba(20, 4, 34, 0.28)';
        g.beginPath();
        g.ellipse(0, tier.bottomY + 3, halfW + 4, tier.curveR * 0.72, 0, 0, Math.PI * 2);
        g.fill();

        g.save();
        g.beginPath();
        g.moveTo(-halfW, tier.topY);
        g.lineTo(halfW, tier.topY);
        g.lineTo(halfW, tier.bottomY - tier.curveR * 0.4);
        g.ellipse(0, tier.bottomY - tier.curveR * 0.4, halfW, tier.curveR * 0.65, 0, 0, Math.PI);
        g.closePath();
        g.clip();

        for (let col = 0; col < tier.cols; col++) {
          const sprite = spriteCache[(startIdx + col) % spriteCache.length];
          const px = -halfW + col * colW;
          g.drawImage(sprite.raw, px - 0.5, tier.topY, colW + 1, tier.h + tier.curveR * 0.5);

          if (col > 0) {
            g.strokeStyle = 'rgba(255, 240, 252, 0.55)';
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(px, tier.topY);
            g.lineTo(px, tier.bottomY + tier.curveR * 0.5);
            g.stroke();
          }
        }

        const cylGrad = g.createLinearGradient(-halfW, 0, halfW, 0);
        cylGrad.addColorStop(0, 'rgba(32, 8, 48, 0.44)');
        cylGrad.addColorStop(0.16, 'rgba(32, 8, 48, 0.12)');
        cylGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.14)');
        cylGrad.addColorStop(0.84, 'rgba(32, 8, 48, 0.12)');
        cylGrad.addColorStop(1, 'rgba(32, 8, 48, 0.44)');
        g.fillStyle = cylGrad;
        g.fillRect(-halfW, tier.topY, tier.w, tier.h + tier.curveR);
        g.restore();

        g.strokeStyle = 'rgba(255, 224, 185, 0.72)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-halfW, tier.topY);
        g.lineTo(-halfW, tier.bottomY - tier.curveR * 0.4);
        g.ellipse(0, tier.bottomY - tier.curveR * 0.4, halfW, tier.curveR * 0.65, 0, Math.PI, 0, true);
        g.lineTo(halfW, tier.topY);
        g.stroke();

        return c;
      };

      // Helper: Buttercream Drips, Top Cap & Whipped Cream Pearls for a single tier
      const bakeTierFrostingLayer = (
        tier: { w: number; h: number; topY: number; bottomY: number; curveR: number; cols: number },
        frostingColor: string,
        dripColor: string,
        beadColor: string
      ): HTMLCanvasElement => {
        const [c, g] = createCakeCanvas(scale);
        if (!g) return c;
        const halfW = tier.w / 2;

        const beadCount = Math.floor(tier.w / 14);
        for (let b = 0; b <= beadCount; b++) {
          const t = b / beadCount;
          const bx = -halfW + 3 + t * (tier.w - 6);
          const ang = t * Math.PI;
          const by = tier.bottomY - tier.curveR * 0.4 + Math.sin(ang) * (tier.curveR * 0.65);
          g.fillStyle = beadColor;
          g.beginPath();
          g.arc(bx, by, 5.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255, 255, 255, 0.75)';
          g.beginPath();
          g.arc(bx - 1.2, by - 1.4, 1.8, 0, Math.PI * 2);
          g.fill();
        }

        g.fillStyle = dripColor;
        g.beginPath();
        g.moveTo(-halfW - 2, tier.topY + 2);
        const drips = tier.cols * 2;
        const dripW = (tier.w + 4) / drips;
        for (let d = 0; d < drips; d++) {
          const sx = -halfW - 2 + d * dripW;
          const dripDepth = d % 2 === 0 ? 15 : 9;
          g.quadraticCurveTo(sx + dripW * 0.5, tier.topY + dripDepth + 7, sx + dripW, tier.topY + 4);
        }
        g.lineTo(halfW + 2, tier.topY - 2);
        g.lineTo(-halfW - 2, tier.topY - 2);
        g.closePath();
        g.fill();

        g.fillStyle = frostingColor;
        g.strokeStyle = 'rgba(255, 226, 178, 0.8)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(0, tier.topY, halfW + 2, tier.curveR * 0.65, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        return c;
      };

      const tierPhotos: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] = [
        bakeTierPhotoLayer(TIER1, 0),
        bakeTierPhotoLayer(TIER2, 6),
        bakeTierPhotoLayer(TIER3, 10),
      ];

      const tierFrosting: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] = [
        bakeTierFrostingLayer(TIER1, '#fff9f2', '#ff8bb0', '#fffaf5'),
        bakeTierFrostingLayer(TIER2, '#f6f0ff', '#ffffff', '#f5ecff'),
        bakeTierFrostingLayer(TIER3, '#fff4cf', '#ff8bb0', '#fff8ee'),
      ];

      // 4. Decorations (Glossy Berries, Sprinkles & Striped Candles)
      const [decorations, gd] = createCakeCanvas(scale);
      if (gd) {
        const drawBerry = (bx: number, by: number, scaleBerry = 1) => {
          gd.save();
          gd.translate(bx, by);
          gd.scale(scaleBerry, scaleBerry);
          gd.fillStyle = '#ff3878';
          gd.beginPath();
          gd.moveTo(-7, -3);
          gd.quadraticCurveTo(0, 11, 7, -3);
          gd.quadraticCurveTo(0, -10, -7, -3);
          gd.fill();
          gd.fillStyle = 'rgba(255,255,255,0.55)';
          gd.beginPath();
          gd.ellipse(-2.5, -3, 1.5, 2.5, -0.3, 0, Math.PI * 2);
          gd.fill();
          gd.fillStyle = '#5bd688';
          gd.beginPath();
          gd.ellipse(0, -7, 6, 2.4, 0, 0, Math.PI * 2);
          gd.fill();
          gd.restore();
        };

        for (const [bx, by] of [
          [-123, 21],
          [-106, 26],
          [106, 26],
          [123, 21],
          [-87, -43],
          [87, -43],
          [-58, -103],
          [58, -103],
        ]) {
          drawBerry(bx, by, 0.95);
        }

        const sprinkleCols = ['#ff6ba8', '#ffe29e', '#8ce9ff', '#c77dff'];
        for (let s = 0; s < 16; s++) {
          const ang = (s / 16) * Math.PI * 2;
          const sr = 24 + (s % 3) * 14;
          const sx = Math.cos(ang) * sr;
          const sy = TIER3.topY + Math.sin(ang) * (sr * 0.14);
          gd.save();
          gd.translate(sx, sy);
          gd.rotate(ang);
          gd.fillStyle = sprinkleCols[s % sprinkleCols.length];
          gd.fillRect(-3, -1.2, 6, 2.4);
          gd.restore();
        }

        const candleXs = [-42, -21, 0, 21, 42];
        const candleCols = ['#ff9ec8', '#d4a3ff', '#ffe29e', '#99f6e4', '#ffb899'];
        candleXs.forEach((kx, idx) => {
          const ch = idx === 2 ? 34 : 27;
          const baseY = TIER3.topY - 2;
          gd.fillStyle = candleCols[idx];
          gd.fillRect(kx - 4, baseY - ch, 8, ch);
          gd.strokeStyle = 'rgba(255,255,255,0.65)';
          gd.lineWidth = 1.2;
          gd.beginPath();
          gd.moveTo(kx - 4, baseY - ch * 0.65);
          gd.lineTo(kx + 4, baseY - ch * 0.45);
          gd.moveTo(kx - 4, baseY - ch * 0.3);
          gd.lineTo(kx + 4, baseY - ch * 0.1);
          gd.stroke();
          gd.strokeStyle = '#fff5fc';
          gd.strokeRect(kx - 4, baseY - ch, 8, ch);
        });
      }

      // 5. Golden Heart Banner Plaque ("Aalu ❤️")
      const [plaque, gpl] = createCakeCanvas(scale);
      if (gpl) {
        gpl.save();
        gpl.translate(0, 26);
        gpl.fillStyle = '#fff5fc';
        gpl.strokeStyle = '#ffe29e';
        gpl.lineWidth = 2.4;
        gpl.beginPath();
        gpl.roundRect(-42, -13, 84, 26, 13);
        gpl.fill();
        gpl.stroke();
        gpl.fillStyle = '#a0185a';
        gpl.font = 'bold 13px "Cormorant Garamond", Georgia, serif';
        gpl.textAlign = 'center';
        gpl.textBaseline = 'middle';
        gpl.fillText('Aalu ❤️', 0, 1);
        gpl.restore();
      }

      cakeLayers = {
        pedestal,
        tierPhotos,
        tierFrosting,
        decorations,
        plaque,
      };
      cakeBodyDirty = false;
      return cakeLayers;
    };

    // Pre-bake glowing halos & soft card shadow once (zero per-frame gradient allocations!)
    const cupidHaloSprite = makeGlowSprite(256, [
      [0, 'rgba(255, 234, 168, 0.72)'],
      [0.52, 'rgba(255, 174, 204, 0.32)'],
      [1, 'rgba(255, 174, 204, 0)'],
    ]);
    const bowChargeSprite = makeGlowSprite(84, [
      [0, 'rgba(255, 250, 224, 0.96)'],
      [0.42, 'rgba(255, 130, 170, 0.58)'],
      [1, 'rgba(255, 130, 170, 0)'],
    ]);
    const showcaseGlowSprite = makeGlowSprite(256, [
      [0, 'rgba(255, 236, 178, 0.62)'],
      [0.52, 'rgba(255, 170, 202, 0.32)'],
      [1, 'rgba(255, 170, 202, 0)'],
    ]);
    const cakeAuraSprite = makeGlowSprite(320, [
      [0, 'rgba(255, 236, 168, 0.68)'],
      [0.55, 'rgba(255, 178, 206, 0.28)'],
      [1, 'rgba(214, 194, 248, 0)'],
    ]);
    const playerAuraSprite = makeGlowSprite(96, [
      [0, 'rgba(255, 182, 214, 0.48)'],
      [0.6, 'rgba(205, 182, 245, 0.22)'],
      [1, 'rgba(205, 182, 245, 0)'],
    ]);
    const cardShadowSprite = makeCardShadowSprite(256);

    // Pre-cached pastel sky backdrop canvas rebuilt only when dimensions change
    let skyCanvas: HTMLCanvasElement | null = null;
    let skyW = 0;
    let skyH = 0;
    const getSkyBackdrop = (w: number, h: number): HTMLCanvasElement => {
      if (skyCanvas && skyW === w && skyH === h) return skyCanvas;
      const c = skyCanvas || document.createElement('canvas');
      c.width = w;
      c.height = h;
      const sctx = c.getContext('2d');
      if (sctx) {
        const sky = sctx.createLinearGradient(0, 0, w * 0.25, h);
        sky.addColorStop(0, '#fdf0f7');
        sky.addColorStop(0.36, '#f4ecfb');
        sky.addColorStop(0.7, '#fdf6ed');
        sky.addColorStop(1, '#fff3e6');
        sctx.fillStyle = sky;
        sctx.fillRect(0, 0, w, h);

        const neb = sctx.createRadialGradient(
          w * 0.5,
          h * 0.48,
          10,
          w * 0.5,
          h * 0.48,
          Math.max(40, Math.min(w, h) * 0.55)
        );
        neb.addColorStop(0, 'rgba(255, 236, 172, 0.52)');
        neb.addColorStop(0.55, 'rgba(255, 194, 218, 0.22)');
        neb.addColorStop(1, 'rgba(255, 255, 255, 0)');
        sctx.fillStyle = neb;
        sctx.fillRect(0, 0, w, h);
      }
      skyCanvas = c;
      skyW = w;
      skyH = h;
      return c;
    };

    const slots = buildGalleryAndCakeSlots(photoCount, SHOOT_START, SHOOT_STEP, SHOOT_END);
    const sortedIndices = slots.map((_, i) => i);
    const particles: SkyParticle[] = [];

    let last = performance.now();
    let lastBgDraw = 0;
    let smoothedDt = 1 / 60;
    let elapsed = 0;
    let lastStage: CupidStageLabel | null = null;
    let lastPhotoShotReported = -1;
    let firedAppearSound = false;
    let firedGallerySound = false;
    let firedCakeSound = false;
    let firedTransformSound = false;
    let litCandleCount = 0;
    let notifiedComplete = false;
    let fireworkTimer = 0;
    let raf = 0;

    const handleVisibility = () => {
      if (!document.hidden) {
        last = performance.now();
        smoothedDt = 1 / 60;
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Pre-warm cake layer canvases before COMBINE_START so there is zero frame hiccup during assembly
    let prewarmedCake = false;

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      kinds: SkyParticle['kind'][] = ['heart', 'star', 'petal'],
      spdMin = 50,
      spdMax = 190
    ) => {
      const cap = smoothMode ? 90 : 165;
      if (particles.length > cap) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = spdMin + Math.random() * (spdMax - spdMin);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: 5 + Math.random() * 5.2,
          color: COLORS[i % COLORS.length],
          alpha: 1,
          life: 0.9 + Math.random() * 0.65,
          maxLife: 1.55,
          kind: kinds[i % kinds.length],
        });
      }
    };

    const drawHeartShape = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.35);
      ctx.bezierCurveTo(x - r, y - r * 0.45, x - r * 1.25, y + r * 0.75, x, y + r * 1.35);
      ctx.bezierCurveTo(x + r * 1.25, y + r * 0.75, x + r, y - r * 0.45, x, y + r * 0.35);
      ctx.fill();
    };

    const drawStarShape = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.28, y - r * 0.28);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x + r * 0.28, y + r * 0.28);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.28, y + r * 0.28);
      ctx.lineTo(x - r, y);
      ctx.lineTo(x - r * 0.28, y - r * 0.28);
      ctx.closePath();
      ctx.fill();
    };

    const pushTrailPoint = (s: MemorySlot, x: number, y: number) => {
      const maxLen = s.trailX.length;
      const limit = Math.min(s.trailLen, maxLen - 1);
      for (let i = limit; i > 0; i--) {
        s.trailX[i] = s.trailX[i - 1];
        s.trailY[i] = s.trailY[i - 1];
      }
      s.trailX[0] = x;
      s.trailY[0] = y;
      if (s.trailLen < maxLen) s.trailLen++;
    };

    const drawLightTrail = (s: MemorySlot, intensity: number) => {
      if (s.trailLen < 3 || intensity <= 0.02) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < s.trailLen - 2; i++) {
        const frac = 1 - i / s.trailLen;
        const x0 = s.trailX[i];
        const y0 = s.trailY[i];
        const x1 = s.trailX[i + 1];
        const y1 = s.trailY[i + 1];
        const x2 = s.trailX[i + 2];
        const y2 = s.trailY[i + 2];
        const mid01x = (x0 + x1) * 0.5;
        const mid01y = (y0 + y1) * 0.5;
        const mid12x = (x1 + x2) * 0.5;
        const mid12y = (y1 + y2) * 0.5;

        ctx.globalAlpha = intensity * frac * frac * 0.52;
        ctx.strokeStyle = i % 2 === 0 ? '#ff9ec0' : '#ffe4a6';
        ctx.lineWidth = Math.max(1.2, frac * 7.2);
        ctx.beginPath();
        ctx.moveTo(i === 0 ? x0 : mid01x, i === 0 ? y0 : mid01y);
        ctx.quadraticCurveTo(x1, y1, mid12x, mid12y);
        ctx.stroke();
      }
      if (s.trailLen >= 4) {
        ctx.globalAlpha = intensity * 0.65;
        ctx.fillStyle = '#fff5cc';
        drawStarShape(s.trailX[3], s.trailY[3], 3.4);
      }
      ctx.restore();
    };

    const drawPlayerHeroine = (px: number, py: number, t: number, scale: number, excited: boolean) => {
      ctx.save();
      const hop = excited ? Math.abs(Math.sin(t * 7.5)) * 10 : Math.sin(t * 2.5) * 3;
      ctx.translate(px, py - hop);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(225, 165, 250, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 46, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.drawImage(playerAuraSprite, -38, -38, 76, 76);

      ctx.fillStyle = '#2d143d';
      ctx.beginPath();
      ctx.ellipse(-4, -4, 14, 22, 0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#eb84cb';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.lineTo(16, 25);
      ctx.lineTo(-16, 25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff3fc';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffe2d6';
      ctx.beginPath();
      ctx.arc(0, -14, 11.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2d143d';
      ctx.beginPath();
      ctx.arc(0, -16, 12, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe29e';
      ctx.beginPath();
      ctx.arc(0, -27, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2d143d';
      ctx.beginPath();
      ctx.arc(4, -13, 1.8, 0, Math.PI * 2);
      ctx.arc(-2.5, -13, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 120, 165, 0.58)';
      ctx.beginPath();
      ctx.arc(6.5, -10.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffe2d6';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.lineTo(-17, excited ? -8 : 8);
      ctx.moveTo(9, 3);
      ctx.lineTo(18, excited ? -9 : -2);
      ctx.stroke();

      ctx.restore();
    };

    // EXACT UNCHANGED CUPID DRAWING FUNCTION
    const drawHugeCupid = (
      cx: number,
      cy: number,
      scale: number,
      t: number,
      shootingMode: boolean,
      shotPhase: number,
      happyMode: boolean
    ) => {
      ctx.save();
      const floatY = Math.sin(t * 2.4) * 6;
      ctx.translate(cx, cy + floatY);
      ctx.scale(scale, scale);

      ctx.drawImage(cupidHaloSprite, -124, -124, 248, 248);

      const flap = Math.sin(t * 7.2) * 0.24;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 16, -6);
        ctx.rotate(side * (0.26 + flap));

        ctx.fillStyle = '#ffeaf6';
        ctx.strokeStyle = '#ffe3ad';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 54, -56, side * 96, -26);
        ctx.quadraticCurveTo(side * 86, 6, side * 66, 14);
        ctx.quadraticCurveTo(side * 50, 26, side * 28, 22);
        ctx.quadraticCurveTo(side * 12, 22, 0, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 212, 238, 0.78)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(side * 12, 4);
        ctx.quadraticCurveTo(side * 46, -22, side * 78, -14);
        ctx.moveTo(side * 14, 10);
        ctx.quadraticCurveTo(side * 40, -4, side * 62, 4);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(0, -64);
      ctx.strokeStyle = '#ffe49e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      drawStarShape(-18, -2, 4);
      drawStarShape(19, 1, 3.5);
      ctx.restore();

      ctx.fillStyle = '#ffd2eb';
      ctx.beginPath();
      ctx.ellipse(0, 18, 24, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe3ad';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = '#ffe29e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(0, 18, 18, 34);
      ctx.stroke();

      ctx.fillStyle = '#ff5992';
      drawHeartShape(0, 12, 7.5);

      ctx.fillStyle = '#ffe0d4';
      ctx.beginPath();
      ctx.ellipse(-11, 48 + Math.sin(t * 5.2) * 3, 7, 5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(11, 48 - Math.sin(t * 5.2) * 3, 7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff98b9';
      ctx.beginPath();
      ctx.arc(-20, -34, 11, 0, Math.PI * 2);
      ctx.arc(20, -34, 11, 0, Math.PI * 2);
      ctx.arc(-12, -48, 11, 0, Math.PI * 2);
      ctx.arc(12, -48, 11, 0, Math.PI * 2);
      ctx.arc(0, -52, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe2d6';
      ctx.beginPath();
      ctx.arc(0, -32, 23, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff9ec8';
      ctx.beginPath();
      ctx.arc(-8, -50, 9, 0, Math.PI * 2);
      ctx.arc(6, -51, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 118, 168, 0.58)';
      ctx.beginPath();
      ctx.ellipse(-13, -27, 5.2, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(13, -27, 5.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      if (happyMode) {
        ctx.strokeStyle = '#3b154d';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-9, -32, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(9, -32, 4.5, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.fillStyle = '#ff5992';
        ctx.beginPath();
        ctx.arc(0, -25, 5, 0, Math.PI);
        ctx.fill();
      } else {
        ctx.fillStyle = '#361347';
        ctx.beginPath();
        ctx.arc(-9, -33, 3.6, 0, Math.PI * 2);
        ctx.arc(9, -33, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10, -34.5, 1.4, 0, Math.PI * 2);
        ctx.arc(8, -34.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#361347';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -25, 4.5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }

      // Forward-Facing Golden Heart-Bow Held Centered
      ctx.save();
      ctx.translate(0, 26);
      const bowRecoil = shootingMode ? Math.sin(shotPhase * Math.PI * 2) * 0.08 : 0;
      ctx.scale(1 + Math.abs(bowRecoil) * 0.6, 1 - Math.abs(bowRecoil) * 0.3);

      ctx.strokeStyle = '#ffe29e';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, -6);
      ctx.bezierCurveTo(-20, 20, 20, 20, 40, -6);
      ctx.stroke();

      const pullOffset = shootingMode
        ? shotPhase > 0.72
          ? -14 * ((shotPhase - 0.72) / 0.28)
          : -14 * Math.max(0, 1 - shotPhase / 0.18)
        : -4;
      ctx.strokeStyle = '#fff5fe';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-40, -6);
      ctx.lineTo(0, 4 + pullOffset);
      ctx.lineTo(40, -6);
      ctx.stroke();

      if (shootingMode) {
        ctx.drawImage(bowChargeSprite, -34, -22, 68, 68);
        ctx.fillStyle = '#ff5992';
        drawHeartShape(0, 8 + pullOffset * 0.5, 6.5);
      }
      ctx.restore();

      ctx.restore();
    };

    const drawAssembledCakeLayers = (
      cakeCx: number,
      cakeCy: number,
      cakeScale: number,
      t: number,
      cakeFadeOut: number,
      pedestalAlpha: number,
      tierPhotoAlphas: [number, number, number],
      tierFrostingAlphas: [number, number, number],
      decorationsAlpha: number,
      plaqueAlpha: number,
      candleIgniteProg: number
    ) => {
      const anyVisible =
        pedestalAlpha > 0.01 ||
        tierPhotoAlphas[0] > 0.01 ||
        tierPhotoAlphas[1] > 0.01 ||
        tierPhotoAlphas[2] > 0.01;
      if (!anyVisible || cakeFadeOut <= 0.01) return;

      const layers = getCakeAssemblyLayers();

      ctx.save();
      ctx.translate(cakeCx, cakeCy);
      ctx.scale(cakeScale, cakeScale);

      // Soft warm aura behind the assembling cake
      const maxTier = Math.max(tierPhotoAlphas[0], tierPhotoAlphas[1], tierPhotoAlphas[2], pedestalAlpha);
      ctx.globalAlpha = maxTier * cakeFadeOut * 0.9;
      ctx.drawImage(cakeAuraSprite, -210, -180, 420, 380);

      if (pedestalAlpha > 0.01) {
        ctx.globalAlpha = pedestalAlpha * cakeFadeOut;
        ctx.drawImage(layers.pedestal, -190, -210, 380, 380);
      }

      // Draw Tier 1 (Bottom) -> Tier 2 (Middle) -> Tier 3 (Top)
      for (let tierIdx = 0; tierIdx < 3; tierIdx++) {
        const pAlpha = tierPhotoAlphas[tierIdx];
        if (pAlpha > 0.01) {
          ctx.globalAlpha = pAlpha * cakeFadeOut;
          ctx.drawImage(layers.tierPhotos[tierIdx], -190, -210, 380, 380);
        }
        const fAlpha = tierFrostingAlphas[tierIdx];
        if (fAlpha > 0.01) {
          ctx.globalAlpha = fAlpha * cakeFadeOut;
          ctx.drawImage(layers.tierFrosting[tierIdx], -190, -210, 380, 380);
        }
      }

      // Berries, sprinkles & striped candles
      if (decorationsAlpha > 0.01) {
        ctx.globalAlpha = decorationsAlpha * cakeFadeOut;
        ctx.drawImage(layers.decorations, -190, -210, 380, 380);
      }

      // Central Birthday Name Plaque ("Aalu ❤️")
      if (plaqueAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = plaqueAlpha * cakeFadeOut;
        const plaquePop = 0.86 + 0.14 * easeOutBack(plaqueAlpha);
        ctx.translate(0, 26);
        ctx.scale(plaquePop, plaquePop);
        ctx.translate(0, -26);
        ctx.drawImage(layers.plaque, -190, -210, 380, 380);
        ctx.restore();
      }

      // Animated Glowing Candle Flames igniting individually!
      if (candleIgniteProg > 0.01) {
        ctx.globalAlpha = cakeFadeOut;
        const candleXs = [-42, -21, 0, 21, 42];
        candleXs.forEach((kx, idx) => {
          const ch = idx === 2 ? 34 : 27;
          const baseY = TIER3.topY - 2;
          const litThreshold = idx * 0.18;
          if (candleIgniteProg > litThreshold) {
            const flameScale = Math.min(1, (candleIgniteProg - litThreshold) / 0.18);
            const flick = Math.sin(t * 14 + idx * 1.4) * 1.8;

            ctx.fillStyle = 'rgba(255, 224, 130, 0.42)';
            ctx.beginPath();
            ctx.arc(kx, baseY - ch - 10, Math.max(1, (13 + flick * 0.4) * flameScale), 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffb703';
            ctx.beginPath();
            ctx.moveTo(kx, baseY - ch - (22 + flick) * flameScale);
            ctx.quadraticCurveTo(kx + 6 * flameScale, baseY - ch - 9, kx, baseY - ch - 1);
            ctx.quadraticCurveTo(kx - 6 * flameScale, baseY - ch - 9, kx, baseY - ch - (22 + flick) * flameScale);
            ctx.fill();

            ctx.fillStyle = '#fffbe0';
            ctx.beginPath();
            ctx.arc(kx, baseY - ch - 8, Math.max(0.5, 2.7 * flameScale), 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      if (document.hidden) {
        raf = requestAnimationFrame(loop);
        return;
      }

      const hideFg = hideForegroundRef.current;
      if (hideFg && now - lastBgDraw < 48) {
        raf = requestAnimationFrame(loop);
        return;
      }
      lastBgDraw = now;

      const rawDt = Math.min(0.036, Math.max(0.001, (now - last) / 1000));
      last = now;
      smoothedDt = smoothedDt * 0.72 + rawDt * 0.28;
      const dt = smoothedDt;
      if (active) {
        elapsed += dt;
      }

      // Pre-bake cake layers smoothly during gallery/late-appear once photos finish loading
      if (!prewarmedCake && (loadedPhotoCount >= photoCount || elapsed >= GALLERY_START) && cakeBodyDirty) {
        prewarmedCake = true;
        getCakeAssemblyLayers();
      }

      const dpr = smoothMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = viewW;
      const h = viewH;
      if (w < 2 || h < 2) {
        raf = requestAnimationFrame(loop);
        return;
      }

      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const isNarrow = w < 640;

      let stage: CupidStageLabel = 'appear';
      if (elapsed >= TRANSFORM_START) stage = 'transform';
      else if (elapsed >= CAKE_START) stage = 'cake';
      else if (elapsed >= COMBINE_START) stage = 'combine';
      else if (elapsed >= GALLERY_START) stage = 'gallery';
      else if (elapsed >= SHOOT_START) stage = 'shooting';

      if (stage !== lastStage) {
        lastStage = stage;
        stageChangeRef.current?.(stage);
      }

      if (stage === 'shooting') {
        const currentShotIdx = Math.min(
          photoCount,
          Math.floor((elapsed - SHOOT_START) / SHOOT_STEP) + 1
        );
        if (currentShotIdx !== lastPhotoShotReported) {
          lastPhotoShotReported = currentShotIdx;
          photoShotRef.current?.(currentShotIdx, photoCount);
        }
      }

      if (active && !firedAppearSound && elapsed > 0.1) {
        firedAppearSound = true;
        soundEngine.playCupidAppear();
      }
      if (active && !firedGallerySound && elapsed >= GALLERY_START) {
        firedGallerySound = true;
        soundEngine.playTornadoSwirl();
      }
      if (active && !firedCakeSound && elapsed >= COMBINE_START + 1.9) {
        firedCakeSound = true;
        soundEngine.playCakeSlice();
        spawnParticles(w * 0.5, h * 0.54, smoothMode ? 20 : 34, ['heart', 'star', 'petal'], 80, 220);
      }
      if (active && !firedTransformSound && elapsed >= TRANSFORM_START) {
        firedTransformSound = true;
        soundEngine.playMagic();
        spawnParticles(w * 0.5, h * 0.54, smoothMode ? 28 : 48, ['star', 'heart', 'spark'], 85, 270);
      }
      if (active && !notifiedComplete && elapsed >= TRANSFORM_START + 0.6) {
        notifiedComplete = true;
        completeRef.current?.();
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = smoothMode ? 'medium' : 'high';

      // 1. Cached Pastel Morning-Blush Backdrop
      ctx.drawImage(getSkyBackdrop(w, h), 0, 0, w, h);

      // Subtle Twinkling Pastel Sparkles
      const starCount = smoothMode ? 20 : 34;
      for (let i = 0; i < starCount; i++) {
        const sx = ((i * 197) % 100) * 0.01 * w;
        const sy = ((i * 113) % 78) * 0.01 * h;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 2.2 + i));
        ctx.fillStyle = i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#ff8bb0' : '#c5b0f5';
        ctx.globalAlpha = tw * 0.65;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3) + 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Huge Cupid Centered at Top-Center of Screen (Exact position & behavior preserved)
      const cupidBaseScale = Math.min(w, h) * (isNarrow ? 0.00215 : 0.0023);
      const cupidCenterX = w * 0.5;
      const cupidRestY = isNarrow ? h * 0.23 : h * 0.24;
      let cupidY = cupidRestY;
      let cupidScale = cupidBaseScale;

      if (elapsed < 1.05) {
        const portalP = Math.sin((elapsed / 1.05) * Math.PI);
        const portalR = Math.max(4, (42 + elapsed * 72) * cupidBaseScale * 2.2);
        ctx.globalAlpha = Math.max(0, Math.min(1, portalP * 0.72));
        ctx.strokeStyle = '#ffe0ac';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cupidCenterX, cupidRestY, portalR, portalR * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (elapsed < SHOOT_START) {
        const p = easeOutQuint(elapsed / 0.85);
        cupidY = -120 + (cupidRestY + 120) * p;
        cupidScale = cupidBaseScale * (0.42 + 0.58 * p);
      } else if (elapsed >= GALLERY_START) {
        const moveP = easeInOutCubic((elapsed - GALLERY_START) / 0.9);
        const targetY = isNarrow ? h * 0.13 : h * 0.14;
        cupidY = cupidRestY + (targetY - cupidRestY) * moveP;
        cupidScale = cupidBaseScale * (1 - 0.3 * moveP);
      }

      const bowTipX = cupidCenterX;
      const bowTipY = cupidY + 36 * cupidScale;

      // Player Heroine cheering near bottom-left during showcase & gallery
      const playerX = isNarrow ? w * 0.12 : w * 0.15;
      const playerY = isNarrow ? h * 0.80 : h * 0.81;
      const playerAlpha =
        elapsed < COMBINE_START - 0.25
          ? 1
          : Math.max(0, 1 - (elapsed - (COMBINE_START - 0.25)) / 0.65);
      if (playerAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = playerAlpha;
        drawPlayerHeroine(
          playerX,
          playerY,
          elapsed,
          isNarrow ? 0.85 : 1.15,
          elapsed >= SHOOT_START && elapsed < COMBINE_START
        );
        ctx.restore();
      }

      // Draw Huge Centered Cupid (fades smoothly during Photo-Cake -> Real-Cake handoff)
      const transformProg =
        elapsed < TRANSFORM_START ? 0 : Math.min(1, (elapsed - TRANSFORM_START) / 0.58);
      const fgOpacity = hideFg ? 0 : Math.max(0, 1 - Math.max(0, (transformProg - 0.3) / 0.7));

      if (fgOpacity > 0.02) {
        const shotPhase =
          elapsed >= SHOOT_START && elapsed < SHOOT_END
            ? ((elapsed - SHOOT_START) % SHOOT_STEP) / SHOOT_STEP
            : 0;
        ctx.save();
        ctx.globalAlpha = fgOpacity;
        drawHugeCupid(
          cupidCenterX,
          cupidY,
          cupidScale,
          elapsed,
          elapsed >= SHOOT_START - 0.25 && elapsed < SHOOT_END,
          shotPhase,
          elapsed >= COMBINE_START
        );
        ctx.restore();
      }

      // Showcase Center & Cake Assembly Geometry
      const showCenterX = w * 0.5;
      const showCenterY = isNarrow ? h * 0.54 : h * 0.56;
      const showSize = Math.min(w * (isNarrow ? 0.58 : 0.41), h * 0.37);

      const cakeCx = w * 0.5;
      const cakeCy = isNarrow ? h * 0.56 : h * 0.57;
      const cakeScale = Math.min(w / 370, h / 460) * (isNarrow ? 0.95 : 1.06);

      const combineElapsed = Math.max(0, elapsed - COMBINE_START);
      const inCombine = elapsed >= COMBINE_START;

      // Phase 3: Slow down background gallery smoothly & gently draw photos closer together
      const galleryMotionDamp = inCombine
        ? 1 - easeInOutCubic(Math.min(1, combineElapsed / 0.45))
        : 1;
      const preGatherP = inCombine
        ? easeInOutCubic(Math.min(1, combineElapsed / 0.35))
        : 0;

      // Subtle continuous camera parallax for the floating gallery
      const camDriftX = Math.sin(elapsed * 0.45) * (isNarrow ? 5 : 10) * galleryMotionDamp;
      const camDriftY = Math.cos(elapsed * 0.36) * (isNarrow ? 4 : 7) * galleryMotionDamp;

      // Phase 3 & 4 Tiered Assembly Timings (Bottom Tier 0 -> Middle Tier 1 -> Top Tier 2)
      const tierMoveStarts = [0.18, 0.64, 1.1];
      const tierMoveDur = 0.7;
      const tierPhotoAlphas: [number, number, number] = [0, 0, 0];
      const tierFrostingAlphas: [number, number, number] = [0, 0, 0];
      for (let tIdx = 0; tIdx < 3; tIdx++) {
        const tLock = tierMoveStarts[tIdx] + tierMoveDur;
        tierPhotoAlphas[tIdx] = inCombine
          ? easeOutCubic(Math.min(1, (combineElapsed - (tLock - 0.12)) / 0.26))
          : 0;
        tierFrostingAlphas[tIdx] = inCombine
          ? easeOutCubic(Math.min(1, (combineElapsed - (tLock + 0.06)) / 0.36))
          : 0;
      }

      const platformAlpha = inCombine
        ? easeOutCubic(Math.min(1, combineElapsed / 0.42))
        : 0;
      const pedestalAlpha = inCombine
        ? easeOutCubic(Math.min(1, (combineElapsed - 0.14) / 0.42))
        : 0;
      const decorationsAlpha = inCombine
        ? easeOutCubic(Math.min(1, (combineElapsed - 2.18) / 0.42))
        : 0;
      const plaqueAlpha = inCombine
        ? easeOutCubic(Math.min(1, (combineElapsed - 2.42) / 0.38))
        : 0;
      const candleIgniteProg = inCombine
        ? Math.max(0, Math.min(1, (combineElapsed - 2.68) / 0.78))
        : 0;

      const cakeMorphFade =
        transformProg > 0 ? Math.max(0, 1 - easeInOutCubic(transformProg)) : 1;

      if (!hideFg) {
        // Phase 3: Glowing Golden-Rose Platform beneath the assembling photos
        if (platformAlpha > 0.02 && cakeMorphFade > 0.02) {
          ctx.save();
          const pAlpha = platformAlpha * cakeMorphFade;
          const platY = cakeCy + 114 * cakeScale;
          const platRx = (158 + 16 * Math.sin(elapsed * 2.2)) * cakeScale;
          const platRy = 28 * cakeScale;

          ctx.globalAlpha = pAlpha * 0.58;
          ctx.drawImage(
            showcaseGlowSprite,
            cakeCx - platRx * 1.15,
            platY - platRy * 2.2,
            platRx * 2.3,
            platRy * 4.4
          );

          ctx.globalAlpha = pAlpha * 0.72;
          ctx.strokeStyle = 'rgba(255, 224, 152, 0.92)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(cakeCx, platY, platRx, platRy, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = pAlpha * 0.45;
          ctx.strokeStyle = 'rgba(255, 146, 186, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(cakeCx, platY + 4 * cakeScale, platRx * 0.78, platRy * 0.74, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Update every photo slot across Phase 1 (Showcase) -> Phase 2 (Gallery) -> Phase 3/4 (Cake Assembly)
        for (let i = 0; i < slots.length; i++) {
          const s = slots[i];
          if (elapsed < s.launchTime) {
            s.curAlpha = 0;
            continue;
          }

          const localT = elapsed - s.launchTime;
          const anchor = getGalleryAnchor(i, isNarrow);
          const bgBaseSize =
            (isNarrow ? 54 : 74) + anchor.depth * (isNarrow ? 34 : 52);

          // Target layered background gallery state (dual-harmonic silky float)
          const floatX =
            (Math.sin(elapsed * s.floatFreqX + s.floatPhaseX) * 0.72 +
              Math.sin(elapsed * (s.floatFreqX * 0.53) + s.floatPhaseY) * 0.28) *
            (5 + anchor.depth * 3.5) *
            galleryMotionDamp;
          const floatY =
            (Math.cos(elapsed * s.floatFreqY + s.floatPhaseY) * 0.72 +
              Math.sin(elapsed * (s.floatFreqY * 0.57) + s.floatPhaseX) * 0.28) *
            (6 + anchor.depth * 3.5) *
            galleryMotionDamp;
          const parallaxX = camDriftX * (0.35 + anchor.depth * 0.65);
          const parallaxY = camDriftY * (0.35 + anchor.depth * 0.65);

          let galX = anchor.nx * w + floatX + parallaxX;
          let galY = anchor.ny * h + floatY + parallaxY;
          if (preGatherP > 0) {
            galX += (cakeCx - galX) * (preGatherP * 0.16);
            galY += (cakeCy - galY) * (preGatherP * 0.16);
          }

          const galRot =
            (anchor.tilt + Math.sin(elapsed * 0.55 + s.rotPhase) * 0.028) *
            (1 - preGatherP * 0.35);
          const galAlpha = (0.66 + anchor.depth * 0.3) * (i >= 14 ? 0.55 : 1);
          const galScaleY = 0.96 + 0.04 * anchor.depth;
          const galZ = anchor.depth * 10;

          // Sound & Sparkles when Cupid shoots each photo
          if (!s.shotFlashDone && i < photoCount) {
            s.shotFlashDone = true;
            soundEngine.playBowShoot(i);
            spawnParticles(bowTipX, bowTipY, smoothMode ? 6 : 10, ['heart', 'star'], 55, 165);
          }

          // Compute Phase 1 (Center Showcase) & Phase 2 (Gallery) pose with C1 continuity
          let posX = galX;
          let posY = galY;
          let posW = bgBaseSize;
          let posH = bgBaseSize;
          let posScaleY = galScaleY;
          let posRot = galRot;
          let posAlpha = galAlpha;
          let posGlow = 0.18 + anchor.depth * 0.16;
          let posShadow = 0.45 + anchor.depth * 0.25;
          let posZ = galZ;
          let shouldRecordTrail = false;

          if (i < photoCount) {
            const arriveDur = 0.36;
            const glideBackDur = 0.7;

            const evalHoldOffsets = (ht: number) => {
              const env = easeOutSine(Math.min(1, ht / 0.32));
              return {
                dx: Math.sin(ht * 1.25) * 2.4 * env,
                dy: Math.sin(ht * 1.55) * 2.8 * env,
                scaleMult: 1 + Math.sin(ht * 2.1) * 0.013 * env,
                rotOff: Math.sin(ht * 1.4) * 0.013 * env,
                glow: 0.86 + 0.14 * Math.sin(ht * 2.6) * env,
              };
            };

            if (localT < arriveDur) {
              // Phase 1a: Travel from Cupid's bow to center screen with ultra-smooth quintic easing & gentle mid-flight bloom
              const rawP = localT / arriveDur;
              const p = easeOutQuint(rawP);
              const bloom = 1 + Math.sin(p * Math.PI) * 0.032;
              posX = bowTipX + (showCenterX - bowTipX) * p;
              posY = bowTipY + (showCenterY - bowTipY) * p - Math.sin(p * Math.PI) * 20;
              const curSize = (34 + (showSize - 34) * p) * bloom;
              posW = curSize;
              posH = curSize;
              posScaleY = 1;
              posRot = (1 - p) * 0.2 + p * s.heroTilt;
              posAlpha = easeOutSine(Math.min(1, localT / 0.14));
              posGlow = easeOutSine(Math.min(1, localT / 0.26));
              posShadow = 0.92 * easeOutSine(Math.min(1, localT / 0.2));
              posZ = 100;
              shouldRecordTrail = true;
            } else if (elapsed < s.exitTime) {
              // Phase 1b: Main center showcase hold (starts smoothly from exact 0 offset/velocity!)
              if (!s.settleBurstDone) {
                s.settleBurstDone = true;
                spawnParticles(showCenterX, showCenterY, smoothMode ? 5 : 9, ['star', 'heart'], 45, 130);
              }
              const holdT = localT - arriveDur;
              const hOff = evalHoldOffsets(holdT);
              posX = showCenterX + hOff.dx;
              posY = showCenterY + hOff.dy;
              posW = showSize * hOff.scaleMult;
              posH = showSize * hOff.scaleMult;
              posScaleY = 1;
              posRot = s.heroTilt + hOff.rotOff;
              posAlpha = 1;
              posGlow = hOff.glow;
              posShadow = 0.95;
              posZ = 100;
            } else {
              // Phase 2: Smoothly glide backward from exact live hold pose into layered floating background gallery
              const backRaw = Math.min(1, (elapsed - s.exitTime) / glideBackDur);
              const backP = easeInOutQuint(backRaw);
              const exitHoldT = Math.max(0, s.exitTime - s.launchTime - arriveDur);
              const exitOff = evalHoldOffsets(exitHoldT);
              const startX = showCenterX + exitOff.dx;
              const startY = showCenterY + exitOff.dy;
              const startSize = showSize * exitOff.scaleMult;
              const startRot = s.heroTilt + exitOff.rotOff;

              const arcY = -Math.sin(backP * Math.PI) * 16;
              posX = startX + (galX - startX) * backP;
              posY = startY + (galY - startY) * backP + arcY;
              const curSize = startSize + (bgBaseSize - startSize) * backP;
              posW = curSize;
              posH = curSize;
              posScaleY = 1 + (galScaleY - 1) * backP;
              posRot = startRot + (galRot - startRot) * backP;
              posAlpha = 1 + (galAlpha - 1) * backP;
              posGlow = exitOff.glow + (0.18 + anchor.depth * 0.16 - exitOff.glow) * backP;
              posShadow = 0.95 + (0.45 + anchor.depth * 0.25 - 0.95) * backP;
              posZ = 90 * (1 - backP) + galZ * backP;
            }
          }

          // Phase 3 & 4: Coordinated Tiered Transition Into 3-Tier Cake
          if (inCombine) {
            const tStart = tierMoveStarts[s.tierIndex];
            const rawMove = Math.max(0, Math.min(1, (combineElapsed - tStart) / tierMoveDur));
            const moveP = easeInOutQuint(rawMove);

            if (rawMove > 0.005) {
              const targetX = cakeCx + s.cakeX * cakeScale;
              const targetY = cakeCy + s.cakeY * cakeScale;
              const targetW = s.cakeW * cakeScale;
              const targetH = s.cakeH * cakeScale;
              const arcLift = -Math.sin(moveP * Math.PI) * (24 + s.tierIndex * 8);

              s.curX = posX + (targetX - posX) * moveP;
              s.curY = posY + (targetY - posY) * moveP + arcLift;
              s.curW = posW + (targetW - posW) * moveP;
              s.curH = posH + (targetH - posH) * moveP;
              s.curScaleY = posScaleY + (1 - posScaleY) * moveP;
              s.curRot = posRot * (1 - moveP);
              s.rawMix = easeInOutSine(Math.max(0, Math.min(1, (moveP - 0.4) / 0.5)));
              s.curGlowAlpha = posGlow * (1 - moveP * 0.7) + 0.35 * Math.sin(moveP * Math.PI);
              s.curShadowAlpha = posShadow * (1 - moveP);

              // Fade flat tiles out seamlessly as their tier's 3D cylindrical photo body fades in
              const tierFadeOut = 1 - tierPhotoAlphas[s.tierIndex];
              s.curAlpha =
                (posAlpha + (1 - posAlpha) * Math.min(1, moveP * 1.4)) *
                tierFadeOut *
                cakeMorphFade;
              s.zOrder = posZ + (20 + s.tierIndex * 5 - posZ) * moveP;

              if (rawMove < 0.96) {
                shouldRecordTrail = true;
              }
            } else {
              s.curX = posX;
              s.curY = posY;
              s.curW = posW;
              s.curH = posH;
              s.curScaleY = posScaleY;
              s.curRot = posRot;
              s.curAlpha = posAlpha;
              s.curGlowAlpha = posGlow;
              s.curShadowAlpha = posShadow;
              s.rawMix = 0;
              s.zOrder = posZ;
            }
          } else {
            s.curX = posX;
            s.curY = posY;
            s.curW = posW;
            s.curH = posH;
            s.curScaleY = posScaleY;
            s.curRot = posRot;
            s.curAlpha = posAlpha;
            s.curGlowAlpha = posGlow;
            s.curShadowAlpha = posShadow;
            s.rawMix = 0;
            s.zOrder = posZ;
          }

          if (shouldRecordTrail) {
            pushTrailPoint(s, s.curX, s.curY);
          } else if (s.trailLen > 0) {
            s.trailLen = Math.max(0, s.trailLen - 1);
          }
        }

        // Depth-sort back-to-front so deeper gallery cards sit behind closer cards and main showcase stays on top
        sortedIndices.sort((a, b) => slots[a].zOrder - slots[b].zOrder);

        // Draw light trails for flying/assembling photos first
        for (let k = 0; k < sortedIndices.length; k++) {
          const s = slots[sortedIndices[k]];
          if (s.curAlpha <= 0.02 || s.trailLen < 3) continue;
          drawLightTrail(s, Math.min(1, s.curAlpha));
        }

        // Draw background gallery photos behind the cake, then assembling cake layers, then foreground showcase photos
        let cakeDrawn = false;
        const drawCakeNow = () => {
          if (cakeDrawn) return;
          cakeDrawn = true;
          drawAssembledCakeLayers(
            cakeCx,
            cakeCy,
            cakeScale,
            elapsed,
            cakeMorphFade,
            pedestalAlpha,
            tierPhotoAlphas,
            tierFrostingAlphas,
            decorationsAlpha,
            plaqueAlpha,
            candleIgniteProg
          );
        };

        for (let k = 0; k < sortedIndices.length; k++) {
          const s = slots[sortedIndices[k]];
          if (!cakeDrawn && s.zOrder >= 18) {
            drawCakeNow();
          }
          if (s.curAlpha <= 0.02) continue;

          const sprites = spriteCache[s.photoIdx];
          const cardSprite = s.curW <= 120 ? sprites.cardSm : sprites.card;

          ctx.save();
          ctx.globalAlpha = s.curAlpha;
          ctx.translate(s.curX, s.curY);
          if (Math.abs(s.curRot) > 0.002) {
            ctx.rotate(s.curRot);
          }
          if (Math.abs(1 - s.curScaleY) > 0.002) {
            ctx.scale(1, s.curScaleY);
          }

          // Subtle pink & golden glow behind photo card
          if (s.curGlowAlpha > 0.03) {
            ctx.save();
            ctx.globalAlpha = s.curAlpha * s.curGlowAlpha * 0.75;
            ctx.drawImage(
              showcaseGlowSprite,
              -s.curW * 0.72,
              -s.curH * 0.72,
              s.curW * 1.44,
              s.curH * 1.44
            );
            ctx.restore();
          }

          // Realistic soft shadow beneath photo card
          if (s.curShadowAlpha > 0.03 && s.rawMix < 0.9) {
            ctx.save();
            ctx.globalAlpha = s.curAlpha * s.curShadowAlpha * (1 - s.rawMix);
            ctx.drawImage(
              cardShadowSprite,
              -s.curW * 0.62,
              -s.curH * 0.58,
              s.curW * 1.24,
              s.curH * 1.24
            );
            ctx.restore();
          }

          if (s.rawMix > 0.02) {
            ctx.globalAlpha = s.curAlpha * (1 - s.rawMix);
            ctx.drawImage(cardSprite, -s.curW * 0.5, -s.curH * 0.5, s.curW, s.curH);
            ctx.globalAlpha = s.curAlpha * s.rawMix;
            ctx.drawImage(sprites.raw, -s.curW * 0.5, -s.curH * 0.5, s.curW, s.curH);
          } else {
            ctx.drawImage(cardSprite, -s.curW * 0.5, -s.curH * 0.5, s.curW, s.curH);
          }

          ctx.restore();
        }
        drawCakeNow();

        // Sparkle pops as each candle lights individually
        if (candleIgniteProg > 0.02 && litCandleCount < 5) {
          const newlyLit = Math.min(5, Math.floor(candleIgniteProg / 0.18) + 1);
          if (newlyLit > litCandleCount) {
            const candleXs = [-42, -21, 0, 21, 42];
            for (let cIdx = litCandleCount; cIdx < newlyLit; cIdx++) {
              const ch = cIdx === 2 ? 34 : 27;
              const fx = cakeCx + candleXs[cIdx] * cakeScale;
              const fy = cakeCy + (TIER3.topY - 2 - ch - 12) * cakeScale;
              spawnParticles(fx, fy, smoothMode ? 4 : 7, ['spark', 'star'], 35, 95);
            }
            litCandleCount = newlyLit;
          }
        }

        // Radiant Golden-Pink Transformation Aura when Photo Cake morphs into Real Cake
        if (transformProg > 0 && transformProg < 1) {
          const pulseAlpha = Math.sin(transformProg * Math.PI);
          ctx.save();
          ctx.globalAlpha = pulseAlpha * 0.92;
          const auraR = Math.max(20, (125 + transformProg * 145) * cakeScale);
          ctx.drawImage(
            showcaseGlowSprite,
            cakeCx - auraR,
            cakeCy - auraR,
            auraR * 2,
            auraR * 2
          );

          for (let r = 0; r < 2; r++) {
            const rp = (transformProg + r * 0.25) % 1;
            const ringRx = Math.max(8, (148 - rp * 44) * cakeScale);
            const ringRy = Math.max(4, 24 * cakeScale);
            const ringY = cakeCy + (110 - rp * 225) * cakeScale;
            ctx.strokeStyle = r === 0 ? 'rgba(255, 226, 158, 0.9)' : 'rgba(255, 142, 198, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(cakeCx, ringY, ringRx, ringRy, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Celebratory Sparkles & Floating Hearts after Cake forms
      if (!hideFg && elapsed >= CAKE_START + 0.8) {
        fireworkTimer += dt;
        if (fireworkTimer > (smoothMode ? 1.2 : 0.85)) {
          fireworkTimer = 0;
          spawnParticles(
            w * (0.16 + Math.random() * 0.68),
            h * (0.16 + Math.random() * 0.32),
            smoothMode ? 10 : 18,
            ['heart', 'star', 'petal'],
            55,
            170
          );
        }
      }

      // Render & Update Sky Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          const lastIdx = particles.length - 1;
          if (i !== lastIdx) particles[i] = particles[lastIdx];
          particles.pop();
          continue;
        }
        p.vy += 95 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * p.alpha;
        ctx.fillStyle = p.color;
        if (p.kind === 'heart') {
          drawHeartShape(p.x, p.y, p.size * 0.55);
        } else if (p.kind === 'star') {
          drawStarShape(p.x, p.y, p.size * 0.7);
        } else if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 0.6, p.size * 0.32, p.life * 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(p.x - p.size * 0.4, p.y - p.size * 0.4, p.size * 0.8, p.size * 0.8);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      if (resizeObserver) resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [photos, smoothMode, sequenceKey, active]);

  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />;
}
