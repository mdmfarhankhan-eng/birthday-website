import {
  AreaDefinition,
  BouncePadDef,
  CheckpointDef,
  CollectibleDef,
  HazardDef,
  InteractableDef,
  PlatformDef,
  WindZoneDef,
  WorldDecorDef,
} from '../types/game';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'sparkle' | 'star' | 'orb' | 'petal' | 'ring' | 'text';
  glow?: 'gold' | 'rose' | 'sky';
  gravity?: number;
  drag?: number;
  swayPhase?: number;
  rotation?: number;
  spin?: number;
  text?: string;
}

export interface AmbientButterfly {
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
  color: string;
}

export interface AmbientMote {
  x: number;
  y: number;
  r: number;
  speedY: number;
  phase: number;
  alpha: number;
}

export interface PlayerRenderState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  sprinting: boolean;
  animTime: number;
  hurtFlash: number;
  magicWaveRadius: number;
  magicWaveAlpha: number;
  magicWaveX: number;
  magicWaveY: number;
  scaleX: number;
  scaleY: number;
  tilt: number;
  wingTimer: number;
  ribbonSway: number;
}

export interface PlatformRuntime {
  def: PlatformDef;
  x: number;
  y: number;
  dx: number;
  dy: number;
  solid: boolean;
  magicRevealAlpha: number;
}

export interface RenderContextData {
  area: AreaDefinition;
  time: number;
  cameraX: number;
  cameraY: number;
  viewWidth: number;
  viewHeight: number;
  scale: number;
  player: PlayerRenderState;
  platforms: PlatformRuntime[];
  collectedIds: Set<string>;
  litLanternIds: Set<string>;
  awakenedBellIds: Set<string>;
  activeCheckpointId: string | null;
  nearbyInteractable: InteractableDef | null;
  particles: Particle[];
  butterflies: AmbientButterfly[];
  motes: AmbientMote[];
  reducedParticles: boolean;
  smoothMode: boolean;
}

function makeGlowSprite(
  size: number,
  innerColor: string,
  midColor: string,
  outerColor: string
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const r = size / 2;
    const grad = g.createRadialGradient(r, r, 1, r, r, r);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, outerColor);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

function makeStarSprite(size: number, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (g) {
    const mid = size / 2;
    const r = mid * 0.86;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(mid, mid - r);
    g.lineTo(mid + r * 0.26, mid - r * 0.26);
    g.lineTo(mid + r, mid);
    g.lineTo(mid + r * 0.26, mid + r * 0.26);
    g.lineTo(mid, mid + r);
    g.lineTo(mid - r * 0.26, mid + r * 0.26);
    g.lineTo(mid - r, mid);
    g.lineTo(mid - r * 0.26, mid - r * 0.26);
    g.closePath();
    g.fill();

    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(mid, mid, r * 0.24, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

/**
 * Offscreen sprite & background cache so the 60fps render loop avoids allocating
 * gradients or re-tracing complex static paths on mobile GPUs.
 */
export class RendererCache {
  private skyCanvas: HTMLCanvasElement | null = null;
  private skyKey = '';
  private glasshouseCache = new Map<string, HTMLCanvasElement>();
  private islandSpriteCache = new Map<string, HTMLCanvasElement>();
  private castleSpriteCache = new Map<string, HTMLCanvasElement>();
  private cloudSpriteCache = new Map<string, HTMLCanvasElement>();

  private photoImg: HTMLImageElement | null = null;
  public getPhotoImg(): HTMLImageElement {
    if (!this.photoImg) {
      const img = new Image();
      img.src = '/assets/aistudio/WhatsApp_Image_2026-11-30_at_10.08.28_PM_0fe1f34b.jpeg';
      this.photoImg = img;
    }
    return this.photoImg;
  }

  public readonly starGold = makeStarSprite(24, '#ffe699');
  public readonly starRose = makeStarSprite(24, '#ff9ec8');
  public readonly starSky = makeStarSprite(24, '#b3e8ff');
  public readonly starMint = makeStarSprite(24, '#99f6e4');

  public readonly heartGlow = makeGlowSprite(
    64,
    'rgba(255, 118, 174, 0.72)',
    'rgba(255, 118, 174, 0.25)',
    'rgba(255, 118, 174, 0)'
  );
  public readonly crystalGlow = makeGlowSprite(
    72,
    'rgba(170, 232, 255, 0.78)',
    'rgba(214, 152, 255, 0.32)',
    'rgba(170, 232, 255, 0)'
  );
  public readonly warmGlow = makeGlowSprite(
    80,
    'rgba(255, 224, 150, 0.85)',
    'rgba(255, 190, 140, 0.28)',
    'rgba(255, 190, 140, 0)'
  );
  public readonly mintGlow = makeGlowSprite(
    72,
    'rgba(126, 255, 220, 0.72)',
    'rgba(94, 234, 212, 0.22)',
    'rgba(94, 234, 212, 0)'
  );
  public readonly portalGlow = makeGlowSprite(
    120,
    'rgba(255, 218, 248, 0.82)',
    'rgba(218, 145, 255, 0.28)',
    'rgba(255, 218, 248, 0)'
  );
  public readonly auraGlow = makeGlowSprite(
    64,
    'rgba(255, 215, 245, 0.38)',
    'rgba(255, 215, 245, 0.12)',
    'rgba(255, 215, 245, 0)'
  );
  public readonly bounceGlow = makeGlowSprite(
    64,
    'rgba(255, 194, 232, 0.65)',
    'rgba(255, 194, 232, 0.2)',
    'rgba(255, 194, 232, 0)'
  );
  public readonly lightOrbGold = makeGlowSprite(
    32,
    'rgba(255, 250, 226, 0.95)',
    'rgba(255, 222, 134, 0.44)',
    'rgba(255, 222, 134, 0)'
  );
  public readonly lightOrbRose = makeGlowSprite(
    32,
    'rgba(255, 245, 250, 0.95)',
    'rgba(255, 148, 194, 0.45)',
    'rgba(255, 148, 194, 0)'
  );
  public readonly lightOrbSky = makeGlowSprite(
    32,
    'rgba(246, 255, 255, 0.95)',
    'rgba(148, 236, 248, 0.45)',
    'rgba(148, 236, 248, 0)'
  );

  public getSkyCanvas(
    area: AreaDefinition,
    viewWidth: number,
    viewHeight: number
  ): HTMLCanvasElement {
    const w = Math.max(1, Math.floor(viewWidth));
    const h = Math.max(1, Math.floor(viewHeight));
    const key = `${area.id}:${w}:${h}`;
    if (this.skyCanvas && this.skyKey === key) {
      return this.skyCanvas;
    }

    const c = this.skyCanvas || document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (ctx) {
      const { skyPalette } = area;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, skyPalette.top);
      skyGrad.addColorStop(0.38, skyPalette.upperMid);
      skyGrad.addColorStop(0.74, skyPalette.lowerMid);
      skyGrad.addColorStop(1, skyPalette.horizon);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      if (area.id === 'dewglass-atrium') {
        // Warm Pastel Sun Orb & Golden Halo
        const sunX = w * 0.74;
        const sunY = h * 0.42;
        const sunRad = Math.max(16, Math.min(w, h) * 0.44);
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunRad);
        sunGrad.addColorStop(0, 'rgba(255, 249, 224, 0.95)');
        sunGrad.addColorStop(0.24, 'rgba(255, 224, 160, 0.45)');
        sunGrad.addColorStop(0.55, 'rgba(255, 182, 204, 0.2)');
        sunGrad.addColorStop(1, 'rgba(255, 182, 204, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, w, h);

        // Soft Pastel Ribbon Rainbow Arc
        const rbX = w * 0.36;
        const rbY = h * 0.86;
        const rbBase = Math.min(w, h) * 0.56;
        const rbColors = [
          'rgba(255, 155, 190, 0.22)',
          'rgba(255, 214, 130, 0.22)',
          'rgba(162, 232, 208, 0.2)',
          'rgba(195, 178, 248, 0.22)',
        ];
        for (let r = 0; r < rbColors.length; r++) {
          const rbRadius = rbBase - r * 9;
          if (rbRadius <= 2) continue;
          ctx.strokeStyle = rbColors[r];
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(rbX, rbY, rbRadius, Math.PI * 1.08, Math.PI * 1.92);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(255, 250, 230, 0.9)';
        ctx.beginPath();
        ctx.arc(sunX, sunY, Math.max(1, Math.min(w, h) * 0.065), 0, Math.PI * 2);
        ctx.fill();
      } else if (area.id === 'whispering-gardens') {
        // Soft Mint & Lavender Pastel Horizon Ribbon
        const aurGrad = ctx.createLinearGradient(0, h * 0.12, w, h * 0.48);
        aurGrad.addColorStop(0, 'rgba(133, 214, 190, 0.14)');
        aurGrad.addColorStop(0.45, 'rgba(184, 240, 224, 0.32)');
        aurGrad.addColorStop(0.8, 'rgba(197, 176, 245, 0.24)');
        aurGrad.addColorStop(1, 'rgba(133, 214, 190, 0)');
        ctx.fillStyle = aurGrad;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.28);
        ctx.bezierCurveTo(w * 0.3, h * 0.12, w * 0.65, h * 0.36, w, h * 0.18);
        ctx.lineTo(w, h * 0.44);
        ctx.bezierCurveTo(w * 0.65, h * 0.56, w * 0.3, h * 0.32, 0, h * 0.5);
        ctx.closePath();
        ctx.fill();

        // Distant Soft Lavender-Mint Hills
        ctx.fillStyle = 'rgba(180, 216, 214, 0.34)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.78);
        ctx.quadraticCurveTo(w * 0.22, h * 0.68, w * 0.48, h * 0.8);
        ctx.quadraticCurveTo(w * 0.75, h * 0.66, w, h * 0.77);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      } else {
        // Starlight Conservatory Pastel Moon, Warm Butter Glow & Faint Heart Constellation
        const moonX = w * 0.78;
        const moonY = h * 0.22;
        const moonGlow = ctx.createRadialGradient(
          moonX,
          moonY,
          8,
          moonX,
          moonY,
          Math.max(12, Math.min(w, h) * 0.36)
        );
        moonGlow.addColorStop(0, 'rgba(255, 246, 200, 0.85)');
        moonGlow.addColorStop(0.35, 'rgba(255, 194, 222, 0.35)');
        moonGlow.addColorStop(1, 'rgba(255, 194, 222, 0)');
        ctx.fillStyle = moonGlow;
        ctx.fillRect(0, 0, w, h);

        // Faint Heart Constellation on Left Sky
        const cx = w * 0.24;
        const cy = h * 0.26;
        const pts = [
          [cx, cy + 28],
          [cx - 24, cy + 4],
          [cx - 18, cy - 16],
          [cx, cy - 6],
          [cx + 18, cy - 16],
          [cx + 24, cy + 4],
        ];
        ctx.strokeStyle = 'rgba(244, 104, 143, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 178, 72, 0.85)';
        for (const [px, py] of pts) {
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cream Crescent Moon
        const mr = Math.max(1, Math.min(w, h) * 0.048);
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.arc(moonX, moonY, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skyPalette.upperMid;
        ctx.beginPath();
        ctx.arc(moonX + mr * 0.38, moonY - mr * 0.18, Math.max(0.5, mr * 0.85), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.skyCanvas = c;
    this.skyKey = key;
    return c;
  }

  public getGlasshouseCanvas(
    areaId: string,
    index: number,
    w: number,
    h: number,
    style: 'conservatory' | 'dome' | 'gazebo'
  ): HTMLCanvasElement {
    const key = `${areaId}:${index}`;
    const existing = this.glasshouseCache.get(key);
    if (existing) return existing;

    const padTop = 32;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w + 4);
    c.height = Math.ceil(h + padTop + 4);
    const ctx = c.getContext('2d');

    if (ctx) {
      const x = 2;
      const y = padTop;
      const radius = w / 2;
      const domeHeight =
        style === 'dome' ? Math.min(h * 0.55, w * 0.46) : Math.min(h * 0.36, w * 0.32);
      const bodyTop = y + domeHeight;
      const bodyH = h - domeHeight;

      let glassTop = 'rgba(255, 252, 248, 0.62)';
      let glassMid = 'rgba(248, 224, 242, 0.36)';
      let glassBot = 'rgba(255, 232, 212, 0.42)';
      let frameStroke = 'rgba(232, 164, 194, 0.68)';
      let warmTint = 'rgba(255, 230, 178, 0.42)';

      if (areaId === 'whispering-gardens') {
        glassTop = 'rgba(255, 253, 250, 0.64)';
        glassMid = 'rgba(202, 244, 230, 0.34)';
        glassBot = 'rgba(232, 224, 250, 0.36)';
        frameStroke = 'rgba(130, 198, 182, 0.68)';
        warmTint = 'rgba(255, 236, 184, 0.38)';
      } else if (areaId === 'starlight-conservatory') {
        glassTop = 'rgba(255, 250, 254, 0.64)';
        glassMid = 'rgba(225, 208, 248, 0.38)';
        glassBot = 'rgba(255, 214, 232, 0.4)';
        frameStroke = 'rgba(182, 152, 228, 0.72)';
        warmTint = 'rgba(255, 226, 174, 0.42)';
      }

      const glassGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      glassGrad.addColorStop(0, glassTop);
      glassGrad.addColorStop(0.5, glassMid);
      glassGrad.addColorStop(1, glassBot);
      ctx.fillStyle = glassGrad;

      ctx.beginPath();
      if (style === 'dome') {
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, bodyTop);
        ctx.quadraticCurveTo(x + w * 0.08, y + domeHeight * 0.15, x + radius, y);
        ctx.quadraticCurveTo(x + w * 0.92, y + domeHeight * 0.15, x + w, bodyTop);
        ctx.lineTo(x + w, y + h);
      } else if (style === 'conservatory') {
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, bodyTop);
        ctx.lineTo(x + w * 0.15, y + domeHeight * 0.32);
        ctx.lineTo(x + w * 0.5, y);
        ctx.lineTo(x + w * 0.85, y + domeHeight * 0.32);
        ctx.lineTo(x + w, bodyTop);
        ctx.lineTo(x + w, y + h);
      } else {
        ctx.moveTo(x + 14, y + h);
        ctx.lineTo(x + 14, bodyTop);
        ctx.quadraticCurveTo(x + radius, y - 14, x + w - 14, bodyTop);
        ctx.lineTo(x + w - 14, y + h);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ornate Rose/Stained-glass Window Rose
      if (w >= 260) {
        ctx.strokeStyle = frameStroke;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x + radius, y + domeHeight * 0.65, Math.min(24, w * 0.08), 0, Math.PI * 2);
        ctx.stroke();
      }

      const cols = style === 'dome' ? 6 : 4;
      for (let i = 1; i < cols; i++) {
        const mx = x + (w / cols) * i;
        ctx.beginPath();
        ctx.moveTo(mx, bodyTop);
        ctx.lineTo(mx, y + h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const prevX = x + (w / cols) * (i - 1);
        const midX = (prevX + mx) / 2;
        ctx.beginPath();
        ctx.arc(midX, bodyTop + 14, (w / cols) * 0.42, Math.PI, 0);
        ctx.stroke();
      }

      // Warm interior glow
      const glowY = y + h * 0.68;
      const innerGlow = ctx.createRadialGradient(x + radius, glowY, 6, x + radius, glowY, w * 0.42);
      innerGlow.addColorStop(0, warmTint);
      innerGlow.addColorStop(1, 'rgba(255, 212, 168, 0)');
      ctx.fillStyle = innerGlow;
      ctx.fillRect(x, bodyTop, w, bodyH);

      // Spire finial with golden star
      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + radius, y - 20);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x + radius, y - 22, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    this.glasshouseCache.set(key, c);
    return c;
  }

  public getIslandSprite(
    areaId: string,
    index: number,
    w: number,
    h: number,
    smoothMode: boolean
  ): HTMLCanvasElement {
    const key = `${areaId}:${index}:${smoothMode ? 1 : 0}`;
    const existing = this.islandSpriteCache.get(key);
    if (existing) return existing;

    const padX = 18;
    const padTop = 36;
    const padBot = 20;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w + padX * 2);
    c.height = Math.ceil(h + padTop + padBot);
    const ctx = c.getContext('2d');
    if (ctx) {
      let rockBody = '#d9bfd6';
      let rockLight = '#ebd7e8';
      let mossCap = '#ffadc8';
      let mistColor = 'rgba(255, 250, 252, 0.52)';

      if (areaId === 'whispering-gardens') {
        rockBody = '#b8d9d2';
        rockLight = '#d4ebe6';
        mossCap = '#97dcc8';
        mistColor = 'rgba(246, 255, 252, 0.52)';
      } else if (areaId === 'starlight-conservatory') {
        rockBody = '#c9bce4';
        rockLight = '#dfd5f2';
        mossCap = '#c8b4f7';
        mistColor = 'rgba(255, 248, 255, 0.52)';
      }

      const ox = padX;
      const oy = padTop;

      // Tapered Floating Rock Cone
      ctx.fillStyle = rockBody;
      ctx.beginPath();
      ctx.moveTo(ox + 2, oy + 4);
      ctx.lineTo(ox + w - 2, oy + 4);
      ctx.lineTo(ox + w * 0.78, oy + h * 0.58);
      ctx.lineTo(ox + w * 0.52, oy + h);
      ctx.lineTo(ox + w * 0.24, oy + h * 0.62);
      ctx.closePath();
      ctx.fill();

      // Sunlit Left Rock Facet
      ctx.fillStyle = rockLight;
      ctx.beginPath();
      ctx.moveTo(ox + 5, oy + 6);
      ctx.lineTo(ox + w * 0.5, oy + 6);
      ctx.lineTo(ox + w * 0.44, oy + h * 0.78);
      ctx.lineTo(ox + w * 0.25, oy + h * 0.56);
      ctx.closePath();
      ctx.fill();

      // Soft Plush Pastel Meadow Top Cap
      ctx.fillStyle = mossCap;
      ctx.beginPath();
      ctx.roundRect(ox, oy, w, 10, [6, 6, 3, 3]);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(ox + 5, oy + 1, w - 10, 2.2);

      if (!smoothMode) {
        ctx.fillStyle = mistColor;
        ctx.beginPath();
        ctx.arc(ox + w * 0.25, oy + h * 0.45, 11, 0, Math.PI * 2);
        ctx.arc(ox + w * 0.45, oy + h * 0.5, 13, 0, Math.PI * 2);
        ctx.arc(ox + w * 0.68, oy + h * 0.44, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.islandSpriteCache.set(key, c);
    return c;
  }

  public getCastleSprite(areaId: string, idx: number, w: number, h: number): HTMLCanvasElement {
    const key = `${areaId}:${idx}`;
    const existing = this.castleSpriteCache.get(key);
    if (existing) return existing;

    const padTop = Math.ceil(h * 1.05);
    const padBot = 104;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w + 16);
    c.height = padTop + padBot;
    const ctx = c.getContext('2d');
    if (ctx) {
      let rockFill = 'rgba(222, 198, 224, 0.56)';
      let towerFill = 'rgba(242, 214, 232, 0.68)';
      let mistRibbon = 'rgba(255, 255, 255, 0.55)';
      if (areaId === 'whispering-gardens') {
        rockFill = 'rgba(182, 224, 214, 0.56)';
        towerFill = 'rgba(208, 240, 232, 0.68)';
      } else if (areaId === 'starlight-conservatory') {
        rockFill = 'rgba(208, 194, 238, 0.58)';
        towerFill = 'rgba(228, 214, 248, 0.7)';
        mistRibbon = 'rgba(255, 246, 252, 0.55)';
      }

      const ox = 8;
      const oy = padTop;

      // Tiny Trailing Distant Waterfall into the Clouds
      ctx.fillStyle = mistRibbon;
      ctx.fillRect(ox + w * 0.52, oy + 12, 8, 86);

      // Floating Rock Island Base
      ctx.fillStyle = rockFill;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + w, oy);
      ctx.lineTo(ox + w * 0.74, oy + 56);
      ctx.lineTo(ox + w * 0.45, oy + 74);
      ctx.lineTo(ox + w * 0.2, oy + 46);
      ctx.closePath();
      ctx.fill();

      // Castle Body & Spires
      ctx.fillStyle = towerFill;
      ctx.fillRect(ox + w * 0.22, oy - h * 0.55, w * 0.56, h * 0.55);

      ctx.beginPath();
      ctx.moveTo(ox + w * 0.36, oy - h * 0.55);
      ctx.lineTo(ox + w * 0.5, oy - h * 0.96);
      ctx.lineTo(ox + w * 0.64, oy - h * 0.55);
      ctx.moveTo(ox + w * 0.18, oy - h * 0.45);
      ctx.lineTo(ox + w * 0.26, oy - h * 0.74);
      ctx.lineTo(ox + w * 0.34, oy - h * 0.45);
      ctx.moveTo(ox + w * 0.66, oy - h * 0.45);
      ctx.lineTo(ox + w * 0.74, oy - h * 0.74);
      ctx.lineTo(ox + w * 0.82, oy - h * 0.45);
      ctx.fill();
    }

    this.castleSpriteCache.set(key, c);
    return c;
  }

  public getCloudSprite(
    areaId: string,
    idx: number,
    r: number,
    cute: boolean,
    smoothMode: boolean
  ): HTMLCanvasElement {
    const key = `${areaId}:${idx}:${smoothMode ? 1 : 0}`;
    const existing = this.cloudSpriteCache.get(key);
    if (existing) return existing;

    const leftPad = Math.ceil(r * 0.75);
    const rightPad = Math.ceil(r * 1.65);
    const topPad = Math.ceil(r * 0.8);
    const botPad = Math.ceil(r * 0.75);
    const c = document.createElement('canvas');
    c.width = leftPad + rightPad;
    c.height = topPad + botPad;
    const ctx = c.getContext('2d');
    if (ctx) {
      let c1 = 'rgba(255, 252, 249, 0.75)';
      let c2 = 'rgba(255, 232, 242, 0.68)';
      const rim = 'rgba(255, 255, 255, 0.85)';
      if (areaId === 'whispering-gardens') {
        c1 = 'rgba(255, 253, 250, 0.76)';
        c2 = 'rgba(222, 248, 240, 0.65)';
      } else if (areaId === 'starlight-conservatory') {
        c1 = 'rgba(255, 251, 254, 0.76)';
        c2 = 'rgba(242, 230, 252, 0.68)';
      }

      const cx = leftPad;
      const cy = topPad;

      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, r * 0.65, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.55, cy - r * 0.12 - 4, r * 0.55, 0, Math.PI * 2);
      ctx.arc(cx + r * 1.05, cy + r * 0.04 - 4, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = idx % 2 === 0 ? c1 : c2;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.55, cy - r * 0.12, r * 0.55, 0, Math.PI * 2);
      ctx.arc(cx + r * 1.05, cy + r * 0.04, r * 0.48, 0, Math.PI * 2);
      ctx.fill();

      if (cute && !smoothMode) {
        const fx = cx + r * 0.55;
        const fy = cy - r * 0.08;
        ctx.fillStyle = 'rgba(255, 138, 184, 0.45)';
        ctx.beginPath();
        ctx.arc(fx - 13, fy + 4, 4, 0, Math.PI * 2);
        ctx.arc(fx + 13, fy + 4, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(92, 68, 92, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(fx - 8, fy, 2.5, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(fx + 8, fy, 2.5, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(fx, fy + 3, 3, 0, Math.PI);
        ctx.stroke();
      }
    }

    this.cloudSpriteCache.set(key, c);
    return c;
  }
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  data: RenderContextData,
  cache: RendererCache
) {
  const { area, time, cameraX, cameraY, viewWidth, viewHeight, scale, smoothMode } = data;
  const { skyPalette } = area;

  // 1. Cached Pastel Sky + Glow
  const skyCanvas = cache.getSkyCanvas(area, viewWidth, viewHeight);
  ctx.drawImage(skyCanvas, 0, 0);

  // Twinkling Pastel Gold & Rose Sparkles (zero string allocation per frame!)
  const starCount = smoothMode ? 24 : 46;
  for (let i = 0; i < starCount; i++) {
    const sx = (((i * 197 + 41) % 1600) / 1600) * viewWidth - ((cameraX * 0.03) % viewWidth);
    const wrappedX = ((sx % viewWidth) + viewWidth) % viewWidth;
    const sy = (((i * 113 + 19) % 420) / 720) * viewHeight;
    const twinkle = 0.4 + 0.6 * Math.sin(time * 2.5 + i * 1.7);
    ctx.globalAlpha = skyPalette.starOpacity * twinkle;
    ctx.fillStyle = i % 3 === 0 ? '#ffc648' : i % 3 === 1 ? '#ff92b8' : '#ffffff';
    const sz = i % 4 === 0 ? 3 : 2;
    ctx.fillRect(wrappedX, sy, sz, sz);
    if (!smoothMode && i % 9 === 0) {
      ctx.fillRect(wrappedX - 3, sy + 1, 8, 1);
      ctx.fillRect(wrappedX + 1, sy - 3, 1, 8);
    }
  }
  ctx.globalAlpha = 1;

  // Live Animated Celestial Background Layer (Sunbeams / Aurora Curtains / Shooting Stars & Balloons)
  drawLiveCelestialSky(ctx, viewWidth, viewHeight, cameraX, time, smoothMode, area.id);

  // 2. Cached Parallax Floating Sky Islands, Castles & Plush Rim-Lit Clouds
  drawDistantFloatingIslands(ctx, viewWidth, viewHeight, cameraX, time, smoothMode, area.id, cache);
  drawDistantCastles(ctx, viewWidth, viewHeight, cameraX, time, area.id, cache);
  drawAreaClouds(ctx, viewWidth, viewHeight, cameraX, time, smoothMode, area.id, cache);

  // Area-specific drifting sky atmosphere (Sakura Petals / Fireflies / Wish Lanterns)
  if (!data.reducedParticles) {
    drawSkyAtmosphere(ctx, viewWidth, viewHeight, cameraX, time, smoothMode, area.id);
  }

  // World Frustum Bounds for Culling
  const logicalViewW = viewWidth / Math.max(0.1, scale);
  const cullLeft = cameraX - 180;
  const cullRight = cameraX + logicalViewW + 180;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-cameraX, -cameraY);

  // 3. Ambient Sky Motes (culled, zero string allocation)
  if (!data.reducedParticles) {
    const moteStep = smoothMode ? 2 : 1;
    ctx.fillStyle =
      area.id === 'whispering-gardens'
        ? '#a7ffe0'
        : area.id === 'starlight-conservatory'
        ? '#ffeab8'
        : '#ffe0f5';
    for (let i = 0; i < data.motes.length; i += moteStep) {
      const mote = data.motes[i];
      if (mote.x < cullLeft || mote.x > cullRight) continue;
      const mx = mote.x + Math.sin(time * 0.75 + mote.phase) * 16;
      const my = mote.y + Math.cos(time * 0.55 + mote.phase) * 11;
      const pulse = 0.4 + 0.6 * Math.sin(time * 2.2 + mote.phase);
      ctx.globalAlpha = mote.alpha * pulse;
      const d = mote.r * 2;
      ctx.fillRect(mx - mote.r, my - mote.r, d, d);
    }
    ctx.globalAlpha = 1;
  }

  // 4. Cached Background Glasshouses & Domes (culled)
  for (let i = 0; i < area.glasshouses.length; i++) {
    const gh = area.glasshouses[i];
    if (gh.x + gh.w < cullLeft || gh.x > cullRight) continue;
    const cached = cache.getGlasshouseCanvas(area.id, i, gh.w, gh.h, gh.style);
    ctx.drawImage(cached, gh.x - 2, gh.y - 32);
  }

  // 5. Shimmering Waterfalls (culled)
  for (const wf of area.waterfalls) {
    if (wf.x + wf.w < cullLeft || wf.x > cullRight) continue;
    drawWaterfall(ctx, wf.x, wf.y, wf.w, wf.h, time, smoothMode, area.id);
  }

  // 5b. Rising Sky Breeze / Wind Updrafts (culled)
  for (const wz of area.windZones) {
    if (wz.x + wz.w < cullLeft || wz.x > cullRight) continue;
    drawWindZone(ctx, wz, time, smoothMode, area.id);
  }

  // 6. Platforms & Hanging Vines / Flora (culled)
  for (const plat of data.platforms) {
    if (plat.x + plat.def.w < cullLeft || plat.x > cullRight) continue;
    drawPlatform(ctx, plat, time, smoothMode, area.id);
  }

  // 6b. Cute Living World Decorations (Trees, Archways, Tea Tables, Spirit Critters)
  if (area.decorations) {
    for (const dec of area.decorations) {
      if (dec.x + 140 < cullLeft || dec.x - 140 > cullRight) continue;
      drawWorldDecor(ctx, dec, time, data.player, cache, area.id);
    }
  }

  // 6c. Checkpoints (culled)
  for (const cp of area.checkpoints) {
    if (cp.x + 50 < cullLeft || cp.x - 50 > cullRight) continue;
    drawCheckpoint(ctx, cp, time, data.activeCheckpointId === cp.id, cache);
  }

  // 7. Bounce Blossom Pads (culled)
  for (const pad of area.bouncePads) {
    if (pad.x + pad.w < cullLeft || pad.x > cullRight) continue;
    drawBouncePad(ctx, pad, time, cache);
  }

  // 8. Gentle Thorn Mist Hazards (culled)
  for (const hazard of area.hazards) {
    if (hazard.x + hazard.w < cullLeft || hazard.x > cullRight) continue;
    drawHazard(ctx, hazard, time);
  }

  // 9. Interactables (culled)
  for (const item of area.interactables) {
    if (item.x + 90 < cullLeft || item.x - 90 > cullRight) continue;
    drawInteractable(
      ctx,
      item,
      time,
      data.litLanternIds.has(item.id),
      data.awakenedBellIds.has(item.id),
      data.nearbyInteractable?.id === item.id,
      cache
    );
  }

  // 10. Collectibles (culled)
  for (const col of area.collectibles) {
    if (data.collectedIds.has(col.id)) continue;
    if (col.x + 40 < cullLeft || col.x - 40 > cullRight) continue;
    drawCollectible(ctx, col, time, cache);
  }

  // 11. Butterflies (culled & capped in smoothMode)
  const bfStep = smoothMode ? 2 : 1;
  for (let i = 0; i < data.butterflies.length; i += bfStep) {
    const bf = data.butterflies[i];
    if (bf.baseX + 50 < cullLeft || bf.baseX - 50 > cullRight) continue;
    drawButterfly(ctx, bf, time);
  }

  // 12. Player Character + Magic Pulse
  drawPlayer(ctx, data.player, time, cache);

  // 13. Foreground Light Particles & Floating Text Popups (pre-baked sprites for minimal GPU load)
  for (let i = 0; i < data.particles.length; i++) {
    const p = data.particles[i];
    const t = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'text' && p.text) {
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = '#d94674';
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.kind === 'ring') {
      const r = Math.max(1, p.size * (0.6 + (1 - t) * 2.1));
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = t * 0.72;
      ctx.lineWidth = 2.4 * (0.4 + 0.6 * t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();

      if (!smoothMode && r > 8) {
        ctx.globalAlpha = t * 0.3;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const twinkle =
        p.swayPhase !== undefined
          ? 0.68 + 0.32 * Math.sin(time * 9.5 + p.swayPhase)
          : 1;
      const alpha = Math.min(1, Math.sin(Math.min(1, (1 - t) * 4.5) * Math.PI * 0.5) * t * 1.35) * twinkle;
      if (alpha <= 0.02) continue;

      const glowType = p.glow || 'gold';
      const glowSprite =
        glowType === 'rose'
          ? cache.lightOrbRose
          : glowType === 'sky'
          ? cache.lightOrbSky
          : cache.lightOrbGold;

      if (p.kind === 'orb') {
        const haloSize = p.size * (3.2 + (1 - t) * 1.1);
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(glowSprite, p.x - haloSize * 0.5, p.y - haloSize * 0.5, haloSize, haloSize);
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = '#fffdf8';
        const coreR = Math.max(0.8, p.size * 0.36 * (0.6 + 0.4 * t));
        ctx.fillRect(p.x - coreR, p.y - coreR, coreR * 2, coreR * 2);
      } else if (p.kind === 'star') {
        const starR = p.size * (0.65 + 0.55 * t) * (0.85 + 0.25 * twinkle);
        if (!smoothMode || p.size >= 4) {
          const haloSize = starR * 3.8;
          ctx.globalAlpha = alpha * 0.62;
          ctx.drawImage(glowSprite, p.x - haloSize * 0.5, p.y - haloSize * 0.5, haloSize, haloSize);
        }
        const starSprite =
          glowType === 'rose'
            ? cache.starRose
            : glowType === 'sky'
            ? p.color === '#99f6e4'
              ? cache.starMint
              : cache.starSky
            : cache.starGold;
        const drawSz = starR * 3.2;
        ctx.globalAlpha = alpha;
        ctx.drawImage(starSprite, p.x - drawSz * 0.5, p.y - drawSz * 0.5, drawSz, drawSz);
      } else if (p.kind === 'petal') {
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = p.color;
        const pw = p.size * (0.7 + 0.3 * t);
        if (smoothMode) {
          ctx.fillRect(p.x - pw, p.y - pw * 0.45, pw * 2, pw * 0.9);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation || 0);
          ctx.beginPath();
          ctx.ellipse(0, 0, pw * 1.15, pw * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        const s = p.size * (0.5 + 0.55 * t);
        if (!smoothMode && p.glow) {
          const haloSize = s * 4.2;
          ctx.globalAlpha = alpha * 0.55;
          ctx.drawImage(glowSprite, p.x - haloSize * 0.5, p.y - haloSize * 0.5, haloSize, haloSize);
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - s * 0.85, p.y - s * 0.85, s * 1.7, s * 1.7);
      }
    }
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawLiveCelestialSky(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  time: number,
  smoothMode: boolean,
  areaId: string
) {
  if (areaId === 'dewglass-atrium') {
    // Pulsing Warm Sunbeams + Cute Pastel Hot-Air Balloons & Gliding Swallows
    const sunX = viewWidth * 0.74;
    const sunY = viewHeight * 0.42;
    const beamPulse = 0.08 + Math.sin(time * 1.2) * 0.03;
    ctx.fillStyle = `rgba(255, 240, 205, ${beamPulse.toFixed(3)})`;
    for (let i = 0; i < (smoothMode ? 3 : 5); i++) {
      const ang = -0.7 + i * 0.36 + Math.sin(time * 0.35 + i) * 0.06;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(sunX + Math.cos(ang - 0.08) * 520, sunY + Math.sin(ang - 0.08) * 520);
      ctx.lineTo(sunX + Math.cos(ang + 0.08) * 520, sunY + Math.sin(ang + 0.08) * 520);
      ctx.closePath();
      ctx.fill();
    }

    // Drifting Pastel Hot-Air Balloons
    const balloons = [
      { bx: 180, by: viewHeight * 0.24, r: 15, c1: '#ff9ec8', c2: '#ffe2b8', sp: 14 },
      { bx: 680, by: viewHeight * 0.18, r: 11, c1: '#e0b3ff', c2: '#ffd6ec', sp: 10 },
      { bx: 1120, by: viewHeight * 0.29, r: 13, c1: '#ffb5a7', c2: '#fff1d6', sp: 12 },
    ];
    for (let i = 0; i < (smoothMode ? 2 : balloons.length); i++) {
      const b = balloons[i];
      const rawX = (b.bx - cameraX * 0.08 + time * b.sp) % (viewWidth + 180);
      const x = rawX < -60 ? rawX + viewWidth + 180 : rawX;
      const y = b.by + Math.sin(time * 1.1 + i * 2) * 9;
      ctx.fillStyle = b.c1;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.c2;
      ctx.beginPath();
      ctx.ellipse(x, y, b.r * 0.45, b.r, 0, 0, Math.PI * 2);
      ctx.fill();
      // Basket
      ctx.strokeStyle = 'rgba(255, 232, 212, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + b.r * 0.85);
      ctx.lineTo(x - 3, y + b.r + 7);
      ctx.moveTo(x + 4, y + b.r * 0.85);
      ctx.lineTo(x + 3, y + b.r + 7);
      ctx.stroke();
      ctx.fillStyle = '#9e6240';
      ctx.fillRect(x - 4, y + b.r + 7, 8, 5);
    }

    // Little Flapping Sky Swallows
    for (let i = 0; i < (smoothMode ? 3 : 5); i++) {
      const rawX = (i * 230 + time * 32 - cameraX * 0.1) % (viewWidth + 120);
      const x = rawX < -40 ? rawX + viewWidth + 120 : rawX;
      const y = viewHeight * (0.2 + (i % 3) * 0.08) + Math.sin(time * 2 + i) * 10;
      const flap = Math.sin(time * 8 + i * 1.4) * 4;
      ctx.strokeStyle = 'rgba(72, 28, 72, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 7, y + flap);
      ctx.quadraticCurveTo(x - 3, y - 3, x, y);
      ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y + flap);
      ctx.stroke();
    }
  } else if (areaId === 'whispering-gardens') {
    // Live Rippling Aurora Wave Curtain
    const waveShift = Math.sin(time * 0.7) * 26;
    const waveShift2 = Math.cos(time * 0.55) * 22;
    ctx.fillStyle = 'rgba(134, 255, 224, 0.11)';
    ctx.beginPath();
    ctx.moveTo(0, viewHeight * 0.24 + waveShift);
    ctx.bezierCurveTo(
      viewWidth * 0.32,
      viewHeight * 0.12 - waveShift2,
      viewWidth * 0.68,
      viewHeight * 0.34 + waveShift,
      viewWidth,
      viewHeight * 0.2 - waveShift2
    );
    ctx.lineTo(viewWidth, viewHeight * 0.36 - waveShift2);
    ctx.bezierCurveTo(
      viewWidth * 0.68,
      viewHeight * 0.48 + waveShift,
      viewWidth * 0.32,
      viewHeight * 0.26 - waveShift2,
      0,
      viewHeight * 0.38 + waveShift
    );
    ctx.closePath();
    ctx.fill();

    // Distant Floating Lotus Sky Lanterns
    for (let i = 0; i < (smoothMode ? 2 : 4); i++) {
      const rawX = (140 + i * 310 - cameraX * 0.09 + time * 9) % (viewWidth + 140);
      const x = rawX < -60 ? rawX + viewWidth + 140 : rawX;
      const y = viewHeight * (0.28 + (i % 2) * 0.12) + Math.sin(time * 1.3 + i) * 8;
      ctx.fillStyle = 'rgba(153, 246, 228, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 238, 178, 0.75)';
      ctx.beginPath();
      ctx.arc(x, y - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Starlight Conservatory: Pulsing Moon Halo, Double Shooting Stars & Floating Starlight Gondolas
    const moonX = viewWidth * 0.78;
    const moonY = viewHeight * 0.22;
    const haloPulse = 1 + Math.sin(time * 1.6) * 0.08;
    ctx.strokeStyle = 'rgba(255, 238, 198, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(moonX, moonY, Math.max(1, Math.min(viewWidth, viewHeight) * 0.078 * haloPulse), 0, Math.PI * 2);
    ctx.stroke();

    // Shooting Stars
    for (let s = 0; s < 2; s++) {
      const cycle = (time + s * 2.7) % 5.2;
      if (cycle < 0.85) {
        const p = cycle / 0.85;
        const sx = viewWidth * (0.14 + s * 0.42) + p * 310;
        const sy = viewHeight * (0.12 + s * 0.09) + p * 115;
        ctx.strokeStyle = `rgba(255, 242, 206, ${(1 - p) * 0.9})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 52, sy - 18);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
      }
    }

    // Floating Golden Crescent Airships / Lantern Balloons
    for (let i = 0; i < (smoothMode ? 2 : 3); i++) {
      const rawX = (220 + i * 380 - cameraX * 0.08 + time * 11) % (viewWidth + 160);
      const x = rawX < -60 ? rawX + viewWidth + 160 : rawX;
      const y = viewHeight * (0.25 + i * 0.09) + Math.sin(time * 1.1 + i) * 7;
      ctx.fillStyle = 'rgba(255, 214, 152, 0.65)';
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 142, 198, 0.7)';
      ctx.fillRect(x - 4, y + 11, 8, 5);
    }
  }
}

function drawSkyAtmosphere(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  time: number,
  smoothMode: boolean,
  areaId: string
) {
  const count = smoothMode ? 12 : 22;
  if (areaId === 'dewglass-atrium') {
    // Drifting Pastel Sakura Petals
    for (let i = 0; i < count; i++) {
      const x =
        (((i * 137 + time * (22 + (i % 4) * 5) - cameraX * 0.25) % (viewWidth + 60) + viewWidth + 60) %
          (viewWidth + 60)) -
        30;
      const y = ((i * 93 + time * (26 + (i % 3) * 8)) % (viewHeight + 40)) - 20;
      const sway = Math.sin(time * 2.2 + i) * 14;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 198, 224, 0.78)' : 'rgba(255, 226, 206, 0.7)';
      if (smoothMode) {
        ctx.fillRect(x + sway - 3, y - 1.5, 6, 3);
      } else {
        ctx.save();
        ctx.translate(x + sway, y);
        ctx.rotate(time * 1.4 + i);
        ctx.fillRect(-3.5, -1.5, 7, 3);
        ctx.restore();
      }
    }
  } else if (areaId === 'whispering-gardens') {
    // Pulsing Emerald & Gold Fireflies (zero string allocation per frame)
    for (let i = 0; i < count; i++) {
      const x = ((i * 151 + Math.sin(time * 0.6 + i) * 45 - cameraX * 0.22) % viewWidth + viewWidth) % viewWidth;
      const y = viewHeight * 0.2 + ((i * 79) % (viewHeight * 0.65)) + Math.cos(time * 0.9 + i * 1.3) * 18;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + i * 1.7));
      ctx.fillStyle = i % 3 === 0 ? '#ffec9e' : '#86ffdc';
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  } else {
    // Rising Sky Wish Lanterns in Starlight Conservatory
    const lanternCount = smoothMode ? 7 : 12;
    for (let i = 0; i < lanternCount; i++) {
      const x =
        (((i * 199 - cameraX * 0.14 + Math.sin(time * 0.5 + i) * 18) % (viewWidth + 80) + viewWidth + 80) %
          (viewWidth + 80)) -
        40;
      const y = viewHeight - ((time * (15 + (i % 3) * 4) + i * 95) % (viewHeight + 80));
      ctx.fillStyle = 'rgba(255, 194, 138, 0.45)';
      ctx.fillRect(x - 6, y - 8, 12, 14);
      ctx.fillStyle = 'rgba(255, 214, 150, 0.82)';
      ctx.fillRect(x - 4, y - 6, 8, 10);
      ctx.fillStyle = 'rgba(255, 248, 214, 0.95)';
      ctx.fillRect(x - 2, y - 2, 4, 5);
    }
  }
}

function drawDistantFloatingIslands(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  time: number,
  smoothMode: boolean,
  areaId: string,
  cache: RendererCache
) {
  const islands = [
    { x: 110, yRatio: 0.34, w: 92, h: 52, parallax: 0.06, bobSpeed: 0.55, bobAmp: 5.5, phase: 0.2, alpha: 0.58, top: 'tree' as const, hasWaterfall: true },
    { x: 420, yRatio: 0.48, w: 60, h: 36, parallax: 0.09, bobSpeed: 0.72, bobAmp: 4.2, phase: 1.4, alpha: 0.5, top: 'crystal' as const, hasWaterfall: false },
    { x: 740, yRatio: 0.3, w: 108, h: 62, parallax: 0.075, bobSpeed: 0.48, bobAmp: 6.0, phase: 2.6, alpha: 0.6, top: 'tower' as const, hasWaterfall: true },
    { x: 1060, yRatio: 0.52, w: 54, h: 32, parallax: 0.11, bobSpeed: 0.78, bobAmp: 3.8, phase: 3.9, alpha: 0.48, top: 'tree' as const, hasWaterfall: false },
    { x: 1360, yRatio: 0.38, w: 84, h: 48, parallax: 0.085, bobSpeed: 0.6, bobAmp: 4.8, phase: 5.1, alpha: 0.54, top: 'crystal' as const, hasWaterfall: true },
    { x: 1640, yRatio: 0.45, w: 72, h: 42, parallax: 0.1, bobSpeed: 0.64, bobAmp: 4.4, phase: 0.9, alpha: 0.52, top: 'tree' as const, hasWaterfall: false },
  ];

  let rockBody = '#d9bfd6';
  let mossCap = '#ffadc8';
  let treeCanopy = '#ffc9dc';
  let treeHighlight = '#fff2f6';
  let crystalColor = '#ffe49e';
  let mistColor = 'rgba(255, 250, 252, 0.52)';

  if (areaId === 'whispering-gardens') {
    rockBody = '#b8d9d2';
    mossCap = '#97dcc8';
    treeCanopy = '#b6ebd9';
    treeHighlight = '#e8fbf4';
    crystalColor = '#fff0a8';
    mistColor = 'rgba(246, 255, 252, 0.52)';
  } else if (areaId === 'starlight-conservatory') {
    rockBody = '#c9bce4';
    mossCap = '#c8b4f7';
    treeCanopy = '#e6c8ff';
    treeHighlight = '#fff0fa';
    crystalColor = '#ffe399';
    mistColor = 'rgba(255, 248, 255, 0.52)';
  }

  const wrapW = viewWidth + 460;
  const count = smoothMode ? 4 : islands.length;

  for (let i = 0; i < count; i++) {
    const isl = islands[i];
    const sx = (isl.x - cameraX * isl.parallax + time * 3.5) % wrapW;
    const drawX = sx < -160 ? sx + wrapW : sx;
    if (drawX > viewWidth + 30 || drawX + isl.w < -30) continue;

    const bob = Math.sin(time * isl.bobSpeed + isl.phase) * isl.bobAmp;
    const drawY = viewHeight * isl.yRatio + bob;

    ctx.globalAlpha = isl.alpha;

    // Animated Trailing Sky Waterfall Ribbon
    if (isl.hasWaterfall && !smoothMode) {
      ctx.fillStyle = mistColor;
      const wfX = drawX + isl.w * 0.56;
      const shimmer = Math.sin(time * 4 + i) * 1.2;
      ctx.fillRect(wfX, drawY + 6, 4.5, isl.h + 26 + shimmer);
    }

    // Blit pre-baked island rock + moss + cloud collar sprite (1 draw call!)
    const sprite = cache.getIslandSprite(areaId, i, isl.w, isl.h, smoothMode);
    ctx.drawImage(sprite, drawX - 18, drawY - 36);

    // Animated Island Crest Detail
    if (isl.top === 'tree') {
      const tx = drawX + isl.w * 0.38;
      const sway = Math.sin(time * 1.7 + i) * 1.8;
      ctx.fillStyle = rockBody;
      ctx.fillRect(tx - 1.5, drawY - 12, 3, 12);
      ctx.fillStyle = treeCanopy;
      ctx.beginPath();
      ctx.arc(tx + sway, drawY - 16, 10, 0, Math.PI * 2);
      ctx.arc(tx - 6 + sway, drawY - 12, 6.5, 0, Math.PI * 2);
      ctx.arc(tx + 6 + sway, drawY - 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = treeHighlight;
      ctx.beginPath();
      ctx.arc(tx - 2 + sway, drawY - 19, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (isl.top === 'tower') {
      const gx = drawX + isl.w * 0.46;
      ctx.fillStyle = treeHighlight;
      ctx.fillRect(gx - 8, drawY - 16, 16, 16);
      ctx.fillStyle = mossCap;
      ctx.beginPath();
      ctx.moveTo(gx - 11, drawY - 16);
      ctx.lineTo(gx, drawY - 30);
      ctx.lineTo(gx + 11, drawY - 16);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = isl.alpha * (0.7 + 0.3 * Math.sin(time * 3 + i));
      ctx.fillStyle = crystalColor;
      ctx.fillRect(gx - 2, drawY - 11, 4, 5);
    } else {
      const cx = drawX + isl.w * 0.5;
      const cy = drawY - 12 + Math.sin(time * 2.5 + i) * 2.8;
      ctx.fillStyle = crystalColor;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx + 4.5, cy);
      ctx.lineTo(cx, cy + 7);
      ctx.lineTo(cx - 4.5, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawDistantCastles(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  time: number,
  areaId: string,
  cache: RendererCache
) {
  const baseY = viewHeight * 0.68;
  const castles = [
    { x: 220, w: 190, h: 175, parallax: 0.12 },
    { x: 840, w: 230, h: 215, parallax: 0.15 },
    { x: 1460, w: 180, h: 165, parallax: 0.11 },
  ];

  const winFill = areaId === 'whispering-gardens' ? '#ffe696' : '#ffe282';
  const flagColor = areaId === 'whispering-gardens' ? '#85d6be' : '#ff8bb0';

  for (let idx = 0; idx < castles.length; idx++) {
    const c = castles[idx];
    const sx = (c.x - cameraX * c.parallax) % (viewWidth + 520);
    const drawX = sx < -260 ? sx + viewWidth + 520 : sx;
    if (drawX > viewWidth + 20 || drawX + c.w < -20) continue;

    const floatY = baseY + Math.sin(time * 0.72 + c.x) * 5.5;
    const padTop = Math.ceil(c.h * 1.05);

    // Pre-baked Castle Silhouette (1 draw call!)
    const sprite = cache.getCastleSprite(areaId, idx, c.w, c.h);
    ctx.drawImage(sprite, drawX - 8, floatY - padTop);

    // Gently Waving Pennant Flag on Center Spire
    const spireX = drawX + c.w * 0.5;
    const spireY = floatY - c.h * 0.96;
    const wave = Math.sin(time * 4.8 + idx) * 3;
    ctx.fillStyle = flagColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(spireX, spireY);
    ctx.quadraticCurveTo(spireX + 7, spireY + 1 + wave * 0.6, spireX + 15, spireY + 3 + wave);
    ctx.lineTo(spireX, spireY + 7);
    ctx.closePath();
    ctx.fill();

    // Twinkling Lit Castle Windows
    ctx.globalAlpha = 0.62 + 0.34 * Math.sin(time * 2.4 + idx);
    ctx.fillStyle = winFill;
    ctx.fillRect(drawX + c.w * 0.5 - 3, floatY - c.h * 0.42, 6, 8);
    ctx.fillRect(drawX + c.w * 0.33 - 2, floatY - c.h * 0.32, 4, 6);
    ctx.fillRect(drawX + c.w * 0.67 - 2, floatY - c.h * 0.32, 4, 6);
    ctx.globalAlpha = 1;
  }
}

function drawAreaClouds(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  cameraX: number,
  time: number,
  smoothMode: boolean,
  areaId: string,
  cache: RendererCache
) {
  const clouds = [
    { x: 100, y: viewHeight * 0.76, r: 95, speed: 0.18, cute: true },
    { x: 460, y: viewHeight * 0.82, r: 120, speed: 0.22, cute: false },
    { x: 890, y: viewHeight * 0.74, r: 110, speed: 0.16, cute: true },
    { x: 1320, y: viewHeight * 0.8, r: 130, speed: 0.24, cute: false },
  ];

  const count = smoothMode ? 3 : clouds.length;
  for (let i = 0; i < count; i++) {
    const cl = clouds[i];
    const rawX = (cl.x - cameraX * cl.speed + time * 7.5) % (viewWidth + 460);
    const cx = rawX < -240 ? rawX + viewWidth + 460 : rawX;
    if (cx > viewWidth + 160 || cx + cl.r * 1.6 < -60) continue;
    const cy = cl.y + Math.sin(time * 0.9 + i) * 3.5;

    const sprite = cache.getCloudSprite(areaId, i, cl.r, cl.cute, smoothMode);
    ctx.drawImage(sprite, cx - Math.ceil(cl.r * 0.75), cy - Math.ceil(cl.r * 0.8));
  }
}

function drawWaterfall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  time: number,
  smoothMode: boolean,
  areaId: string
) {
  let waterTint = 'rgba(216, 232, 255, 0.34)';
  if (areaId === 'whispering-gardens') {
    waterTint = 'rgba(134, 255, 228, 0.36)';
  } else if (areaId === 'starlight-conservatory') {
    waterTint = 'rgba(255, 198, 244, 0.4)';
  }

  ctx.fillStyle = waterTint;
  ctx.fillRect(x, y, w, h * 0.75);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(x, y + h * 0.75, w, h * 0.25);

  ctx.strokeStyle = 'rgba(255, 250, 255, 0.5)';
  ctx.lineWidth = 2;
  const streaks = smoothMode ? 2 : 4;
  ctx.beginPath();
  for (let i = 0; i < streaks; i++) {
    const sx = x + (w / (streaks + 1)) * (i + 1);
    const offset = (time * 130 + i * 55) % (h - 30);
    ctx.moveTo(sx, y + offset);
    ctx.lineTo(sx, y + Math.min(h, offset + 28));
  }
  ctx.stroke();

  ctx.fillStyle = 'rgba(248, 252, 255, 0.72)';
  const foamCount = smoothMode ? 3 : 4;
  ctx.beginPath();
  for (let i = 0; i < foamCount; i++) {
    const rx = x + (w / foamCount) * i + w / (foamCount * 2);
    const ry = y + Math.sin(time * 4 + i) * 2;
    ctx.moveTo(rx + 7, ry);
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformRuntime,
  time: number,
  smoothMode: boolean,
  areaId: string
) {
  const { def, x, y, solid, magicRevealAlpha } = plat;

  let rockBase = '#d6c1cf';
  let rockLight = '#ead9e4';
  let mossCap = '#ff8bb0';
  let mossHighlight = '#ffb4cb';
  let flower1 = '#ff729f';
  let flower2 = '#ffe17d';
  let flowerPad = '#ff9ebb';
  let glassColor = 'rgba(218, 200, 250, 0.88)';
  let bridgeColor = '#e6b8cf';

  if (areaId === 'whispering-gardens') {
    rockBase = '#c1dbd5';
    rockLight = '#d7ece7';
    mossCap = '#78cbb3';
    mossHighlight = '#a4e3d0';
    flower1 = '#ff9ebb';
    flower2 = '#ffe17d';
    flowerPad = '#8fd8c2';
    glassColor = 'rgba(182, 236, 224, 0.88)';
    bridgeColor = '#9bd4c4';
  } else if (areaId === 'starlight-conservatory') {
    rockBase = '#cec2e4';
    rockLight = '#e3dbf2';
    mossCap = '#b8a4f5';
    mossHighlight = '#d5c6fb';
    flower1 = '#ff8bb0';
    flower2 = '#ffe17d';
    flowerPad = '#cbb8fa';
    glassColor = 'rgba(220, 204, 252, 0.88)';
    bridgeColor = '#bba8ec';
  }

  const isGhost = !solid;
  if (isGhost) {
    ctx.globalAlpha = 0.22 + 0.08 * Math.sin(time * 3);
  } else if (def.hiddenUntilMagic && magicRevealAlpha > 0) {
    ctx.globalAlpha = Math.min(1, 0.35 + magicRevealAlpha * 0.65);
  }

  if (def.kind === 'island') {
    // Rock Underbody
    ctx.fillStyle = rockBase;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 10);
    ctx.lineTo(x + def.w - 6, y + 10);
    ctx.lineTo(x + def.w * 0.85, y + def.h * 0.72);
    ctx.lineTo(x + def.w * 0.56, y + def.h);
    ctx.lineTo(x + def.w * 0.28, y + def.h * 0.78);
    ctx.lineTo(x + def.w * 0.08, y + def.h * 0.5);
    ctx.closePath();
    ctx.fill();

    // Faceted Rock Highlight
    ctx.fillStyle = rockLight;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 16);
    ctx.lineTo(x + def.w * 0.5, y + 16);
    ctx.lineTo(x + def.w * 0.44, y + def.h * 0.62);
    ctx.lineTo(x + def.w * 0.18, y + def.h * 0.44);
    ctx.closePath();
    ctx.fill();

    // Hanging Botanical Vines
    if (!smoothMode) {
      const vineCount = Math.max(2, Math.floor(def.w / 120));
      ctx.strokeStyle = mossCap;
      ctx.lineWidth = 2;
      for (let i = 0; i < vineCount; i++) {
        const vx = x + 40 + i * ((def.w - 80) / Math.max(1, vineCount - 1));
        const sway = Math.sin(time * 1.8 + i + x * 0.01) * 4;
        const vLen = 28 + (i % 3) * 14;
        ctx.beginPath();
        ctx.moveTo(vx, y + 16);
        ctx.quadraticCurveTo(vx + sway, y + 16 + vLen * 0.5, vx + sway * 1.4, y + 16 + vLen);
        ctx.stroke();
        ctx.fillStyle = flower1;
        ctx.beginPath();
        ctx.arc(vx + sway * 1.4, y + 16 + vLen, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lush Moss Cap
    ctx.fillStyle = mossCap;
    ctx.beginPath();
    ctx.roundRect(x, y, def.w, 19, [10, 10, 4, 4]);
    ctx.fill();

    ctx.fillStyle = mossHighlight;
    ctx.fillRect(x + 8, y + 1, def.w - 16, 4);

    // Swaying Cute Wildflowers (batched stems!)
    const divisor = smoothMode ? 88 : 58;
    const flowerCount = Math.max(2, Math.floor(def.w / divisor));
    ctx.strokeStyle = '#6f9c88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < flowerCount; i++) {
      const fx = x + 26 + i * ((def.w - 52) / Math.max(1, flowerCount - 1));
      const sway = Math.sin(time * 2.4 + i * 1.4 + x * 0.01) * 3.5;
      ctx.moveTo(fx, y + 2);
      ctx.lineTo(fx + sway, y - 15);
    }
    ctx.stroke();

    for (let i = 0; i < flowerCount; i++) {
      const fx = x + 26 + i * ((def.w - 52) / Math.max(1, flowerCount - 1));
      const sway = Math.sin(time * 2.4 + i * 1.4 + x * 0.01) * 3.5;
      ctx.fillStyle = i % 2 === 0 ? flower1 : flower2;
      ctx.beginPath();
      ctx.arc(fx + sway, y - 16, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cc';
      ctx.fillRect(fx + sway - 1.5, y - 17.5, 3, 3);
    }
  } else if (def.kind === 'flower') {
    // Blooming Sky-Blossom Pad with gentle breathing bounce
    const petalPulse = Math.sin(time * 2.6 + x * 0.03) * 0.8;
    ctx.fillStyle = rockBase;
    ctx.beginPath();
    ctx.moveTo(x + def.w * 0.3, y + def.h);
    ctx.lineTo(x + def.w * 0.7, y + def.h);
    ctx.lineTo(x + def.w * 0.5, y + def.h + 15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flowerPad;
    ctx.beginPath();
    ctx.roundRect(x, y, def.w, def.h, 12);
    ctx.fill();

    ctx.fillStyle = flower1;
    const petals = Math.max(3, Math.floor(def.w / 32));
    for (let i = 0; i < petals; i++) {
      const px = x + 16 + i * ((def.w - 32) / Math.max(1, petals - 1));
      ctx.beginPath();
      ctx.arc(px, y + def.h * 0.55 + petalPulse * 0.4, 7 + petalPulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255, 245, 252, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, def.w - 2, def.h - 2, 11);
    ctx.stroke();
  } else if (def.kind === 'glass-ledge') {
    ctx.fillStyle = glassColor;
    ctx.beginPath();
    ctx.roundRect(x, y, def.w, def.h, 8);
    ctx.fill();

    // Smooth Animated Stained-Glass Light Sheen
    const sheenTravel = (time * 42 + x * 0.3) % (def.w + 48);
    const sx = x + Math.max(4, Math.min(def.w - 24, sheenTravel - 16));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(sx, y + 2);
    ctx.lineTo(sx + 16, y + 2);
    ctx.lineTo(sx + 6, y + def.h - 2);
    ctx.lineTo(sx - 10, y + def.h - 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 232, 248, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, def.w, def.h, 8);
    ctx.stroke();
  } else {
    // Romantic Arched Sky Bridge with Mini Lantern Posts
    ctx.fillStyle = bridgeColor;
    ctx.beginPath();
    ctx.roundRect(x, y, def.w, def.h, 6);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 224, 198, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mini Rail Posts
    ctx.strokeStyle = 'rgba(255, 234, 210, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + 12, y - 16);
    ctx.moveTo(x + def.w - 12, y);
    ctx.lineTo(x + def.w - 12, y - 16);
    ctx.stroke();

    ctx.fillStyle = '#ffe5a3';
    ctx.beginPath();
    ctx.arc(x + 12, y - 18, 3, 0, Math.PI * 2);
    ctx.arc(x + def.w - 12, y - 18, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawWorldDecor(
  ctx: CanvasRenderingContext2D,
  dec: WorldDecorDef,
  time: number,
  player: PlayerRenderState,
  cache: RendererCache,
  areaId: string
) {
  const s = dec.scale ?? 1;
  const dir = dec.flip ? -1 : 1;
  ctx.save();
  ctx.translate(dec.x, dec.y);
  ctx.scale(dir * s, s);

  const sway = Math.sin(time * 1.4 + dec.x * 0.02) * 2.5;

  if (dec.kind === 'sakura-tree') {
    // Trunk
    ctx.strokeStyle = '#a87d8b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -36, 4 + sway * 0.3, -78);
    ctx.stroke();

    // Canopy puffs
    const puffs = [
      { x: -24, y: -74, r: 24, c: '#ff9ebb' },
      { x: 24, y: -72, r: 22, c: '#ffb8ce' },
      { x: 0, y: -94, r: 28, c: '#ffcce0' },
      { x: -10, y: -80, r: 20, c: '#ffe8f0' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x + sway * 0.6, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dangling Lantern
    ctx.strokeStyle = '#d99aa8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(22 + sway * 0.6, -54);
    ctx.lineTo(22 + sway, -38);
    ctx.stroke();
    ctx.fillStyle = '#ffe17d';
    ctx.beginPath();
    ctx.arc(22 + sway, -35, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (dec.kind === 'willow-tree') {
    // Trunk
    ctx.strokeStyle = '#8b9c96';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -40, -4 + sway * 0.3, -84);
    ctx.stroke();

    // Mint Willow Crown
    ctx.fillStyle = '#85d6be';
    ctx.beginPath();
    ctx.arc(-18 + sway * 0.4, -78, 22, 0, Math.PI * 2);
    ctx.arc(16 + sway * 0.4, -78, 22, 0, Math.PI * 2);
    ctx.arc(0 + sway * 0.4, -96, 26, 0, Math.PI * 2);
    ctx.fill();

    // Hanging Luminous Willow Strands
    ctx.strokeStyle = 'rgba(182, 240, 222, 0.9)';
    ctx.lineWidth = 2.2;
    for (let i = -3; i <= 3; i++) {
      const sx = i * 9;
      ctx.beginPath();
      ctx.moveTo(sx + sway * 0.4, -76);
      ctx.quadraticCurveTo(sx + sway * 1.4, -46, sx + sway * 1.8, -18 - Math.abs(i) * 4);
      ctx.stroke();
    }
  } else if (dec.kind === 'star-tree') {
    // Lavender Bark Trunk
    ctx.strokeStyle = '#9785b0';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -42, 3 + sway * 0.3, -84);
    ctx.stroke();

    // Pastel Lavender Canopy
    const puffs = [
      { x: -22, y: -76, r: 22, c: '#b8a4f5' },
      { x: 22, y: -76, r: 22, c: '#ccbcf9' },
      { x: 0, y: -96, r: 26, c: '#ffd1e3' },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x + sway * 0.5, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dangling Star Charms
    ctx.fillStyle = '#ffe17d';
    ctx.beginPath();
    ctx.arc(-18 + sway, -44, 3.5, 0, Math.PI * 2);
    ctx.arc(18 + sway, -40, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (dec.kind === 'archway') {
    const archStroke =
      areaId === 'whispering-gardens'
        ? '#5eead4'
        : areaId === 'starlight-conservatory'
        ? '#e0aaff'
        : '#ffc2df';
    ctx.strokeStyle = archStroke;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-26, -54);
    ctx.arc(0, -54, 26, Math.PI, 0);
    ctx.lineTo(26, 0);
    ctx.stroke();

    // Twinkling Arch Blossoms
    ctx.fillStyle = '#ffe7a6';
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, -54 + Math.sin(a) * 26, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (dec.kind === 'tea-table') {
    // Cozy Sky Tea Table & Two Little Chairs
    ctx.strokeStyle = '#c47c96';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -18);
    ctx.moveTo(-14, -18);
    ctx.lineTo(14, -18);
    // Tiny Chairs
    ctx.moveTo(-22, 0);
    ctx.lineTo(-22, -14);
    ctx.moveTo(-28, -10);
    ctx.lineTo(-16, -10);
    ctx.moveTo(22, 0);
    ctx.lineTo(22, -14);
    ctx.moveTo(16, -10);
    ctx.lineTo(28, -10);
    ctx.stroke();

    // Teapot
    ctx.fillStyle = '#ff9ec8';
    ctx.beginPath();
    ctx.arc(0, -22, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Rising Steam Wisp
    const steamY = -30 - ((time * 12) % 10);
    ctx.fillStyle = 'rgba(255, 245, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(Math.sin(time * 3) * 2, steamY, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (dec.kind === 'mushroom-lamp') {
    ctx.drawImage(cache.mintGlow, -26, -42, 52, 52);
    // Big + Small Glowing Fairy Mushrooms
    ctx.fillStyle = '#d8f3dc';
    ctx.fillRect(-3, -18, 6, 18);
    ctx.fillRect(10, -11, 4, 11);

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(0, -18, 12, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(12, -11, 7.5, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -23, 2, 0, Math.PI * 2);
    ctx.arc(4, -21, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (dec.kind === 'crystal-cluster') {
    ctx.drawImage(cache.crystalGlow, -30, -50, 60, 60);
    ctx.fillStyle = '#9d4edd';
    ctx.strokeStyle = '#f3d6ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-4, -32);
    ctx.lineTo(4, -22);
    ctx.lineTo(10, -38);
    ctx.lineTo(16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (dec.kind === 'hanging-lights') {
    ctx.strokeStyle = 'rgba(184, 128, 152, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-48, -56);
    ctx.quadraticCurveTo(0, -34, 48, -56);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const lx = i * 20;
      const ly = -44 - Math.abs(i) * 3;
      const pulse = 0.7 + 0.3 * Math.sin(time * 4 + i);
      ctx.fillStyle = `rgba(255, 232, 160, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (dec.kind === 'bunny-spirit' || dec.kind === 'cat-spirit' || dec.kind === 'owl-spirit') {
    const hop = Math.abs(Math.sin(time * 3 + dec.x)) * 2.5;
    const dist = Math.hypot(player.x + player.w / 2 - dec.x, player.y + player.h - dec.y);
    const bodyColor =
      dec.kind === 'bunny-spirit'
        ? '#fff0f6'
        : dec.kind === 'cat-spirit'
        ? '#d8fff4'
        : '#f3e0ff';

    ctx.translate(0, -hop);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -10, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears / Wings
    if (dec.kind === 'bunny-spirit') {
      ctx.beginPath();
      ctx.ellipse(-4, -23, 2.5, 7, -0.15, 0, Math.PI * 2);
      ctx.ellipse(4, -23, 2.5, 7, 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (dec.kind === 'cat-spirit') {
      ctx.beginPath();
      ctx.moveTo(-7, -15);
      ctx.lineTo(-9, -24);
      ctx.lineTo(-2, -18);
      ctx.moveTo(7, -15);
      ctx.lineTo(9, -24);
      ctx.lineTo(2, -18);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-8, -9, 3, 6, 0.3, 0, Math.PI * 2);
      ctx.ellipse(8, -9, 3, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute Eyes & Rosy Cheeks
    ctx.fillStyle = '#321442';
    ctx.fillRect(-4, -12, 2, 2.5);
    ctx.fillRect(2, -12, 2, 2.5);
    ctx.fillStyle = '#ff8ec6';
    ctx.fillRect(-6, -9, 2.5, 1.5);
    ctx.fillRect(3.5, -9, 2.5, 1.5);

    // Happy Pop when Allu approaches!
    if (dist < 110) {
      ctx.scale(dir, 1);
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff6893';
      ctx.fillText('✨', 0, -32 - Math.sin(time * 4) * 3);
    }
  }

  ctx.restore();
}

function drawBouncePad(
  ctx: CanvasRenderingContext2D,
  pad: BouncePadDef,
  time: number,
  cache: RendererCache
) {
  const cx = pad.x + pad.w / 2;
  const cy = pad.y;
  const pulse = Math.sin(time * 4) * 2;

  ctx.drawImage(cache.bounceGlow, cx - 32, cy - 40);

  ctx.fillStyle = '#ff8ec6';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 5 + pulse * 0.4, pad.w * 0.48, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffe6b8';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 7 + pulse * 0.4, pad.w * 0.26, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 240, 250, 0.88)';
  ctx.lineWidth = 1.8;
  const arrowY = cy - 22 - ((time * 18) % 10);
  ctx.beginPath();
  ctx.moveTo(cx - 6, arrowY + 4);
  ctx.lineTo(cx, arrowY);
  ctx.lineTo(cx + 6, arrowY + 4);
  ctx.stroke();
}

function drawHazard(ctx: CanvasRenderingContext2D, hazard: HazardDef, time: number) {
  const count = Math.max(3, Math.floor(hazard.w / 12));
  ctx.fillStyle = '#9e476e';
  ctx.strokeStyle = '#ff729f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const sx = hazard.x + (hazard.w / count) * i;
    const sw = hazard.w / count;
    const sway = Math.sin(time * 4 + i) * 1.5;
    ctx.moveTo(sx, hazard.y + hazard.h);
    ctx.lineTo(sx + sw * 0.5 + sway, hazard.y - 3);
    ctx.lineTo(sx + sw, hazard.y + hazard.h);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCollectible(
  ctx: CanvasRenderingContext2D,
  col: CollectibleDef,
  time: number,
  cache: RendererCache
) {
  const bob = Math.sin(time * 3.2 + col.x * 0.02) * 5;
  const cx = col.x;
  const cy = col.y + bob;

  if (col.type === 'heart') {
    ctx.drawImage(cache.heartGlow, cx - 32, cy - 32, 64, 64);

    ctx.save();
    ctx.translate(cx, cy);
    const s = 1 + Math.sin(time * 5 + col.x) * 0.07;
    ctx.scale(s, s);

    const radius = 18;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8ec6';
    ctx.fill();
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2;
    ctx.stroke();

    const img = cache.getPhotoImg();
    if (img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = '#ffe2b8';
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Orbiting double golden & rose starlight sparks
    const orbAng = time * 2.8 + col.x;
    ctx.fillStyle = '#ffe699';
    ctx.beginPath();
    ctx.arc(Math.cos(orbAng) * 23, Math.sin(orbAng) * 23, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9ec8';
    ctx.beginPath();
    ctx.arc(Math.cos(orbAng + Math.PI) * 21, Math.sin(orbAng + Math.PI) * 21, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  } else {
    ctx.drawImage(cache.crystalGlow, cx - 32, cy - 32, 64, 64);

    ctx.save();
    ctx.translate(cx, cy);
    const tilt = Math.sin(time * 2.4 + col.x) * 0.16;
    ctx.rotate(tilt);
    ctx.fillStyle = '#b9e3ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, -2);
    ctx.lineTo(0, 15);
    ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated facet sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    const facetShift = Math.sin(time * 3.5 + col.x) * 0.5 + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(facetShift > 0.5 ? 10 : -10, -2);
    ctx.lineTo(0, -2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(0, 15);
    ctx.moveTo(-10, -2);
    ctx.lineTo(10, -2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawInteractable(
  ctx: CanvasRenderingContext2D,
  item: InteractableDef,
  time: number,
  isLit: boolean,
  isBellAwakened: boolean,
  isNearby: boolean,
  cache: RendererCache
) {
  const x = item.x;
  const y = item.y;

  if (item.type === 'portal') {
    ctx.drawImage(cache.portalGlow, x - 64, y - 108, 128, 128);

    ctx.strokeStyle = '#ff8bb0';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(x, y - 46, 32, Math.PI, 0);
    ctx.lineTo(x + 32, y);
    ctx.moveTo(x - 32, y - 46);
    ctx.lineTo(x - 32, y);
    ctx.stroke();

    // Floral Wreath Buds on Arch
    ctx.fillStyle = '#ffe17d';
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 32, y - 46 + Math.sin(a) * 32, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Breathing Swirling Astral Portal Core
    const swirlPulse = 0.88 + 0.12 * Math.sin(time * 3.5);
    ctx.fillStyle = 'rgba(205, 184, 248, 0.58)';
    ctx.beginPath();
    ctx.ellipse(x, y - 38, 22 * swirlPulse, 34 * swirlPulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 244, 255, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y - 38, 13, 22, Math.sin(time * 2) * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const a = time * 2.6 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 14, y - 38 + Math.sin(a) * 24, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === 'lantern') {
    ctx.strokeStyle = '#a88ba8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 54);
    ctx.quadraticCurveTo(x, y - 66, x + 14, y - 62);
    ctx.stroke();

    const lx = x + 14;
    const ly = y - 50;
    if (isLit) {
      ctx.drawImage(cache.warmGlow, lx - 36, ly - 36, 72, 72);
    }
    ctx.fillStyle = isLit ? '#ffe17d' : '#e6d8e4';
    ctx.strokeStyle = '#b698b6';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx - 7, ly - 10, 14, 18, 4);
    ctx.fill();
    ctx.stroke();

    if (isLit) {
      const flicker = Math.sin(time * 11 + x) * 1.4;
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.ellipse(lx + flicker * 0.4, ly - 1, 3, 5 + flicker * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === 'bell') {
    ctx.strokeStyle = isBellAwakened ? '#f4a261' : '#b299c6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.lineTo(x - 22, y - 56);
    ctx.arc(x, y - 56, 22, Math.PI, 0);
    ctx.lineTo(x + 22, y);
    ctx.stroke();

    const swing = isBellAwakened ? Math.sin(time * 4.5) * 0.16 : Math.sin(time * 1.5) * 0.035;
    ctx.save();
    ctx.translate(x, y - 66);
    ctx.rotate(swing);
    if (isBellAwakened) {
      ctx.drawImage(cache.warmGlow, -36, -20, 72, 72);
    }
    ctx.fillStyle = isBellAwakened ? '#ffd166' : '#d5c2e6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, 24);
    ctx.quadraticCurveTo(-9, 6, 0, 6);
    ctx.quadraticCurveTo(9, 6, 10, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (item.type === 'shrine') {
    // Cute Open Storybook Pedestal with Hovering Pages & Rune Sparkles
    ctx.fillStyle = '#e8c8d8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 30, 28, 30, 6);
    ctx.fill();
    ctx.stroke();

    const bookBob = Math.sin(time * 2.8 + x) * 2.2;
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.moveTo(x, y - 32 + bookBob);
    ctx.quadraticCurveTo(x - 10, y - 38 + bookBob, x - 16, y - 34 + bookBob);
    ctx.lineTo(x - 16, y - 24 + bookBob);
    ctx.quadraticCurveTo(x - 8, y - 28 + bookBob, x, y - 24 + bookBob);
    ctx.quadraticCurveTo(x + 8, y - 28 + bookBob, x + 16, y - 24 + bookBob);
    ctx.lineTo(x + 16, y - 34 + bookBob);
    ctx.quadraticCurveTo(x + 10, y - 38 + bookBob, x, y - 32 + bookBob);
    ctx.fill();

    ctx.fillStyle = '#ffe17d';
    ctx.beginPath();
    ctx.arc(x + Math.cos(time * 2.2) * 14, y - 42 + Math.sin(time * 3.1) * 3, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'celebration-pedestal') {
    const beamPulse = 0.18 + 0.08 * Math.sin(time * 2.5);
    ctx.globalAlpha = beamPulse * 3.5;
    ctx.fillStyle = 'rgba(255, 139, 176, 0.22)';
    ctx.fillRect(x - 28, y - 220, 56, 220);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#ff8bb0';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 36, y - 28, 72, 28, 6);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const ox = x - 20 + i * 20;
      const oy = y - 44 + Math.sin(time * 2.8 + i * 1.1) * 4;
      ctx.fillStyle = '#ffe17d';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (isNearby) {
    const tipY = y - 90 + Math.sin(time * 4) * 3;
    const text = `Tap USE · ${item.label}`;
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(text).width;
    const boxW = textW + 24;
    ctx.fillStyle = 'rgba(255, 251, 248, 0.96)';
    ctx.strokeStyle = '#ff6893';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x - boxW / 2, tipY - 14, boxW, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#372c3c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, tipY);
  }
}

function drawButterfly(ctx: CanvasRenderingContext2D, bf: AmbientButterfly, time: number) {
  const x = bf.baseX + Math.sin(time * bf.speed + bf.phase) * 34;
  const y = bf.baseY + Math.cos(time * bf.speed * 1.4 + bf.phase) * 16;
  const flap = 0.25 + 0.75 * Math.abs(Math.sin(time * 10 + bf.phase));

  ctx.fillStyle = bf.color;
  const wingW = 6 * flap;
  ctx.beginPath();
  ctx.ellipse(x - wingW * 0.65, y - 1, wingW, 3.8, -0.35, 0, Math.PI * 2);
  ctx.ellipse(x + wingW * 0.65, y - 1, wingW, 3.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerRenderState,
  time: number,
  cache: RendererCache
) {
  const cx = p.x + p.w / 2;
  const bottomY = p.y + p.h;

  if (p.magicWaveAlpha > 0) {
    ctx.globalAlpha = p.magicWaveAlpha * 0.85;
    ctx.strokeStyle = '#ffe0f8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.magicWaveX, p.magicWaveY, Math.max(1, p.magicWaveRadius), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.rotate(p.tilt);
  ctx.scale(p.facing * p.scaleX, p.scaleY);

  if (p.hurtFlash > 0 && Math.floor(p.hurtFlash * 16) % 2 === 0) {
    ctx.globalAlpha = 0.5;
  }

  const moveSpeed = Math.abs(p.vx);
  const auraBoost = Math.min(1, moveSpeed / 360) * 0.24 + (!p.onGround ? 0.16 : 0);
  const auraW = 60 * (1 + auraBoost);
  ctx.drawImage(cache.auraGlow, -auraW * 0.5, -24 - auraW * 0.5, auraW, auraW);

  // Translucent Sky-Flutter Fairy Wings when Double-Jumping / Bouncing
  if (p.wingTimer > 0) {
    const wingFade = Math.min(1, p.wingTimer * 2.4);
    const flap = Math.sin(time * 24) * 0.25;
    ctx.save();
    ctx.globalAlpha = wingFade * 0.72;
    ctx.fillStyle = '#ffe0f4';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-10, -25 + flap * 6, 11, 5.5, -0.45 + flap, 0, Math.PI * 2);
    ctx.ellipse(-8, -19 - flap * 4, 8, 4.2, -0.15 - flap, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const isMoving = p.onGround && moveSpeed > 20;
  const strideFreq = p.sprinting ? 13.5 : 9.5;
  const strideSin = isMoving ? Math.sin(p.animTime * strideFreq) : 0;
  const walkSwing = isMoving ? strideSin * 4.5 : !p.onGround ? 2.5 : 0;
  const footLiftL = isMoving ? Math.max(0, -strideSin) * 2.8 : !p.onGround ? 1.8 : 0;
  const footLiftR = isMoving ? Math.max(0, strideSin) * 2.8 : !p.onGround ? 0.8 : 0;

  // Little Boots with smooth step lift
  ctx.fillStyle = '#3b1d52';
  ctx.beginPath();
  ctx.ellipse(-5 + walkSwing, -3 - footLiftL, 4.2, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - walkSwing, -3 - footLiftR, 4.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing Cloak/Dress with air lift & running hem sway
  const hemLift = !p.onGround ? Math.max(-3, Math.min(4, p.vy * 0.008)) : 0;
  const hemSway = strideSin * 2.2;
  ctx.fillStyle = '#d482eb';
  ctx.beginPath();
  ctx.moveTo(-6, -29);
  ctx.lineTo(6, -29);
  ctx.lineTo(13 + hemSway, -6 - hemLift);
  ctx.quadraticCurveTo(0, -3 - hemLift * 0.6, -13 + hemSway, -6 - hemLift);
  ctx.closePath();
  ctx.fill();

  // Gold Dress Hem Trim
  ctx.strokeStyle = '#ffe5ad';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12 + hemSway, -7 - hemLift);
  ctx.quadraticCurveTo(0, -4 - hemLift * 0.6, 12 + hemSway, -7 - hemLift);
  ctx.stroke();

  // Cute Animated Swinging Arm
  const armSwing = isMoving ? -strideSin * 4.5 : Math.sin(time * 2.8) * 1.1;
  ctx.strokeStyle = '#ffe8dc';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -25);
  ctx.lineTo(7 + armSwing, -17 - Math.abs(armSwing) * 0.2);
  ctx.stroke();

  // Scarf / Ribbon Collar
  ctx.fillStyle = '#ffe8c2';
  ctx.beginPath();
  ctx.ellipse(0, -28, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dual Physics-Driven Silk Ribbon Tails
  const ribbonWave = Math.sin(time * 6.5 + p.x * 0.05) * 3.6 + p.ribbonSway;
  const airLift = !p.onGround ? Math.max(-7, Math.min(8, -p.vy * 0.015)) : 0;
  ctx.strokeStyle = '#ff8ec6';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -34);
  ctx.quadraticCurveTo(-13, -36 + ribbonWave + airLift * 0.5, -19, -30 + ribbonWave + airLift);
  ctx.moveTo(-5, -33);
  ctx.quadraticCurveTo(-11, -31 - ribbonWave * 0.5 + airLift * 0.5, -16, -25 - ribbonWave * 0.4 + airLift);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#ffe8dc';
  ctx.beginPath();
  ctx.arc(0, -39, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // Flowing Back Hair + Crown Hair
  const hairTail = Math.sin(time * 5 + p.x * 0.04) * 1.8 + p.ribbonSway * 0.45;
  ctx.fillStyle = '#3a1f47';
  ctx.beginPath();
  ctx.arc(-1, -41, 11.2, Math.PI * 0.85, Math.PI * 2.12);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-8.5 + hairTail * 0.25, -35 + airLift * 0.25, 4.6, 7.2, 0.25 + hairTail * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Cute Hair Bow
  ctx.fillStyle = '#ff7eb6';
  ctx.beginPath();
  ctx.arc(-6, -49, 3.5, 0, Math.PI * 2);
  ctx.arc(-1, -50, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Rosy Cheek & Blinking Eyes
  ctx.fillStyle = 'rgba(255, 134, 168, 0.55)';
  ctx.fillRect(2.5, -38.5, 4, 3);

  const blinking = Math.sin(time * 1.45) > 0.96;
  ctx.fillStyle = '#251033';
  if (blinking) {
    ctx.fillRect(2, -39, 4, 1.4);
  } else {
    ctx.beginPath();
    ctx.arc(4.2, -39, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4.3, -40.2, 1.5, 1.5);
  }

  ctx.restore();
}

function drawWindZone(
  ctx: CanvasRenderingContext2D,
  wz: WindZoneDef,
  time: number,
  smoothMode: boolean,
  areaId: string
) {
  const windFill =
    areaId === 'whispering-gardens'
      ? 'rgba(134, 255, 224, 0.09)'
      : 'rgba(255, 224, 248, 0.08)';
  const streakColor =
    areaId === 'whispering-gardens'
      ? 'rgba(167, 255, 232, 0.48)'
      : 'rgba(255, 232, 248, 0.45)';

  ctx.fillStyle = windFill;
  ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

  const streamCount = smoothMode ? 3 : 5;
  ctx.strokeStyle = streakColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < streamCount; i++) {
    const sx = wz.x + (wz.w / (streamCount + 1)) * (i + 1);
    const travel = (time * 140 + i * 58) % wz.h;
    const sy = wz.y + wz.h - travel;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, Math.max(wz.y, sy - 26));
  }
  ctx.stroke();

  // Rising petals
  ctx.fillStyle =
    areaId === 'whispering-gardens'
      ? 'rgba(153, 246, 228, 0.72)'
      : 'rgba(255, 194, 232, 0.72)';
  const petalCount = smoothMode ? 3 : 6;
  for (let i = 0; i < petalCount; i++) {
    const px = wz.x + 12 + ((i * 29 + Math.sin(time * 2 + i) * 10) % (wz.w - 24));
    const py = wz.y + wz.h - ((time * 95 + i * 44) % wz.h);
    ctx.fillRect(px, py, 4, 4);
  }
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: CheckpointDef,
  time: number,
  active: boolean,
  cache: RendererCache
) {
  const x = cp.x;
  const y = cp.y;
  if (active) {
    ctx.drawImage(cache.warmGlow, x - 28, y - 62, 56, 56);
  }
  ctx.strokeStyle = active ? '#ffe29e' : '#b794d8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 38);
  ctx.stroke();

  const pulse = active ? Math.sin(time * 4) * 1.5 : 0;
  ctx.fillStyle = active ? '#ffe6a3' : '#7b539e';
  ctx.strokeStyle = '#fff2fa';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y - 42 + pulse, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
