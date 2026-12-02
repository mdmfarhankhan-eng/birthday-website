import { AREAS } from '../data/levels';
import {
  AreaDefinition,
  AreaId,
  EngineHudSnapshot,
  InputState,
  InteractableDef,
} from '../types/game';
import {
  AmbientButterfly,
  AmbientMote,
  Particle,
  PlatformRuntime,
  PlayerRenderState,
  RendererCache,
  renderGameFrame,
} from './renderer';

export interface EngineCallbacks {
  onCollect: (id: string, type: 'heart' | 'crystal', coinValue: number) => void;
  onLightLantern: (id: string) => void;
  onRingBell: (id: string) => void;
  onEnterPortal: (targetAreaId: AreaId) => void;
  onShowShrineMessage: (message: string) => void;
  onTriggerCelebration: () => void;
  onPlaySound: (sfx: 'jump' | 'bounce' | 'magic') => void;
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
}

const LOGICAL_HEIGHT = 720;
const GRAVITY = 1450;
const JUMP_VELOCITY = -620;
const WALK_SPEED = 265;
const SPRINT_SPEED = 375;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rendererCache = new RendererCache();
  private callbacks: EngineCallbacks;

  private area: AreaDefinition;
  private collectedIds: Set<string>;
  private litLanternIds: Set<string>;
  private awakenedBellIds: Set<string>;
  private reducedParticles = false;
  private smoothMode = false;
  private suspendRender = false;

  private input: InputState = {
    left: false,
    right: false,
    jump: false,
    sprint: false,
    interact: false,
    magic: false,
  };
  private prevJump = false;
  private prevInteract = false;
  private prevMagic = false;

  private player: PlayerRenderState;
  private health = 100;
  private maxHealth = 100;
  private lastSafePos: { x: number; y: number };
  private activeCheckpointId: string | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private airJumpsLeft = 1;
  private magicCooldown = 0;
  private magicRevealTimer = 0;

  private platforms: PlatformRuntime[] = [];
  private particles: Particle[] = [];
  private butterflies: AmbientButterfly[] = [];
  private motes: AmbientMote[] = [];

  private moveParticleAccum = 0;
  private idleAuraAccum = 0;
  private wasOnGround = false;

  private cameraX = 0;
  private cameraY = 0;
  private cameraLookAhead = 24;
  private time = 0;
  private lastFrameTime = 0;
  private lastPausedDrawTime = 0;
  private rafId: number | null = null;
  private paused = false;

  private lastHudHealth = -1;
  private lastHudProgress = -1;
  private lastHudPromptId: string | null = null;
  private lastHudMagicActive = false;

  private viewW = 1280;
  private viewH = 720;
  private resizeObserver: ResizeObserver | null = null;
  private handleVisibilityChange: (() => void) | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    areaId: AreaId,
    initialProgress: {
      collectedIds: string[];
      litLanternIds: string[];
      awakenedBellIds: string[];
      reducedParticles: boolean;
      smoothMode: boolean;
    },
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.area = AREAS[areaId];
    this.collectedIds = new Set(initialProgress.collectedIds);
    this.litLanternIds = new Set(initialProgress.litLanternIds);
    this.awakenedBellIds = new Set(initialProgress.awakenedBellIds);
    this.reducedParticles = initialProgress.reducedParticles;
    this.smoothMode = initialProgress.smoothMode;

    this.lastSafePos = { ...this.area.spawn };
    this.player = this.createInitialPlayer(this.area.spawn);
    this.viewW = Math.max(2, canvas.clientWidth || window.innerWidth || 1280);
    this.viewH = Math.max(2, canvas.clientHeight || window.innerHeight || 720);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect && rect.width >= 2 && rect.height >= 2) {
          this.viewW = Math.round(rect.width);
          this.viewH = Math.round(rect.height);
        }
      });
      this.resizeObserver.observe(canvas);
    }

    this.handleVisibilityChange = () => {
      if (!document.hidden) {
        this.lastFrameTime = performance.now();
      } else {
        this.input = {
          left: false,
          right: false,
          jump: false,
          sprint: false,
          interact: false,
          magic: false,
        };
      }
    };
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.initAreaEnvironment();
  }

  private createInitialPlayer(spawn: { x: number; y: number }): PlayerRenderState {
    return {
      x: spawn.x,
      y: spawn.y,
      w: 28,
      h: 46,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      sprinting: false,
      animTime: 0,
      hurtFlash: 0,
      magicWaveRadius: 0,
      magicWaveAlpha: 0,
      magicWaveX: spawn.x,
      magicWaveY: spawn.y,
      scaleX: 1,
      scaleY: 1,
      tilt: 0,
      wingTimer: 0,
      ribbonSway: 0,
    };
  }

  private initAreaEnvironment() {
    this.platforms = this.area.platforms.map((def) => ({
      def,
      x: def.x,
      y: def.y,
      dx: 0,
      dy: 0,
      solid: !def.hiddenUntilMagic,
      magicRevealAlpha: 0,
    }));

    this.butterflies = [];
    const bfColors =
      this.area.id === 'whispering-gardens'
        ? ['#99f6e4', '#bbf7d0', '#fde68a', '#67e8f9']
        : this.area.id === 'starlight-conservatory'
        ? ['#f5b8ff', '#ffe29e', '#9be7ff', '#ff8ec6']
        : ['#ffb3e6', '#ffe2b8', '#ffd1dc', '#e0b3ff'];
    for (let i = 0; i < 18; i++) {
      this.butterflies.push({
        baseX: 200 + ((i * 223) % (this.area.worldWidth - 340)),
        baseY: 220 + ((i * 97) % 280),
        phase: i * 0.9,
        speed: 0.7 + (i % 4) * 0.2,
        color: bfColors[i % bfColors.length],
      });
    }

    this.motes = [];
    for (let i = 0; i < 50; i++) {
      this.motes.push({
        x: (i * 173) % this.area.worldWidth,
        y: 80 + ((i * 131) % 560),
        r: 1.4 + (i % 3) * 0.8,
        speedY: 4 + (i % 5),
        phase: i * 0.7,
        alpha: 0.25 + (i % 4) * 0.12,
      });
    }

    this.particles = [];
    this.cameraX = Math.max(0, this.player.x - 320);
    this.cameraY = 0;
  }

  public setArea(areaId: AreaId) {
    if (this.area.id === areaId) return;
    this.area = AREAS[areaId];
    this.resetPosition();
  }

  public resetPosition() {
    this.lastSafePos = { ...this.area.spawn };
    this.activeCheckpointId = null;
    this.player = this.createInitialPlayer(this.area.spawn);
    this.health = this.maxHealth;
    this.airJumpsLeft = 1;
    this.magicRevealTimer = 0;
    this.moveParticleAccum = 0;
    this.idleAuraAccum = 0;
    this.wasOnGround = false;
    this.initAreaEnvironment();
    this.emitHud(true);
  }

  public syncExternalProgress(progress: {
    collectedIds: string[];
    litLanternIds: string[];
    awakenedBellIds: string[];
    reducedParticles: boolean;
    smoothMode: boolean;
  }) {
    this.collectedIds = new Set(progress.collectedIds);
    this.litLanternIds = new Set(progress.litLanternIds);
    this.awakenedBellIds = new Set(progress.awakenedBellIds);
    this.reducedParticles = progress.reducedParticles;
    this.smoothMode = progress.smoothMode;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) {
      this.lastFrameTime = performance.now();
    } else {
      this.lastPausedDrawTime = 0;
    }
  }

  public setSuspendRender(suspend: boolean) {
    this.suspendRender = suspend;
  }

  public setInput(partial: Partial<InputState>) {
    this.input = { ...this.input, ...partial };
  }

  public triggerInteract() {
    this.handleInteraction();
  }

  public triggerMagic() {
    this.handleMagicPulse();
  }

  public start() {
    if (this.rafId !== null) return;
    this.lastFrameTime = performance.now();
    this.emitHud(true);
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.suspendRender || document.hidden) {
        this.rafId = requestAnimationFrame(loop);
        return;
      }

      if (!this.paused) {
        this.update(dt);
        this.draw();
      } else {
        // Throttle idle background rendering while paused (~10fps) to save mobile battery & CPU
        if (now - this.lastPausedDrawTime > 100) {
          this.time += 0.03;
          this.lastPausedDrawTime = now;
          this.draw();
        }
      }

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.handleVisibilityChange) {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      this.handleVisibilityChange = null;
    }
  }

  private update(dt: number) {
    this.time += dt;

    if (this.player.hurtFlash > 0) {
      this.player.hurtFlash = Math.max(0, this.player.hurtFlash - dt);
    }
    if (this.magicCooldown > 0) {
      this.magicCooldown = Math.max(0, this.magicCooldown - dt);
    }
    if (this.magicRevealTimer > 0) {
      this.magicRevealTimer = Math.max(0, this.magicRevealTimer - dt);
    }

    if (this.player.magicWaveAlpha > 0) {
      this.player.magicWaveRadius += 360 * dt;
      this.player.magicWaveAlpha = Math.max(0, this.player.magicWaveAlpha - dt * 1.6);
    }

    for (const plat of this.platforms) {
      const prevX = plat.x;
      const prevY = plat.y;
      if (plat.def.moveAxis === 'x' && plat.def.moveRange && plat.def.moveSpeed) {
        plat.x = plat.def.x + Math.sin(this.time * plat.def.moveSpeed) * plat.def.moveRange;
      } else if (plat.def.moveAxis === 'y' && plat.def.moveRange && plat.def.moveSpeed) {
        plat.y = plat.def.y + Math.sin(this.time * plat.def.moveSpeed) * plat.def.moveRange;
      }
      plat.dx = plat.x - prevX;
      plat.dy = plat.y - prevY;

      if (plat.def.hiddenUntilMagic) {
        if (this.magicRevealTimer > 0) {
          plat.solid = true;
          plat.magicRevealAlpha = Math.min(1, this.magicRevealTimer / 2);
        } else {
          plat.solid = false;
          plat.magicRevealAlpha = 0;
        }
      } else {
        plat.solid = true;
      }
    }

    const jumpPressed = this.input.jump && !this.prevJump;
    const interactPressed = this.input.interact && !this.prevInteract;
    const magicPressed = this.input.magic && !this.prevMagic;
    this.prevJump = this.input.jump;
    this.prevInteract = this.input.interact;
    this.prevMagic = this.input.magic;

    if (jumpPressed) {
      this.jumpBufferTimer = 0.13;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (magicPressed) {
      this.handleMagicPulse();
    }
    if (interactPressed) {
      this.handleInteraction();
    }

    if (this.player.wingTimer > 0) {
      this.player.wingTimer = Math.max(0, this.player.wingTimer - dt);
    }

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    this.player.sprinting = this.input.sprint && dir !== 0;
    const targetSpeed = dir * (this.player.sprinting ? SPRINT_SPEED : WALK_SPEED);
    const accel = this.player.onGround ? 15 : 9.5;
    this.player.vx += (targetSpeed - this.player.vx) * (1 - Math.exp(-accel * dt));
    if (dir !== 0) {
      this.player.facing = dir > 0 ? 1 : -1;
      this.player.animTime += dt;
    }

    const speedAbs = Math.hypot(this.player.vx, this.player.vy);
    const pCenterX = this.player.x + this.player.w / 2;
    const pCenterY = this.player.y + this.player.h / 2;
    const pFootY = this.player.y + this.player.h - 3;

    if (!this.reducedParticles) {
      if (speedAbs > 32) {
        const interval = this.player.sprinting
          ? this.smoothMode
            ? 0.072
            : 0.036
          : !this.player.onGround
          ? this.smoothMode
            ? 0.095
            : 0.055
          : this.smoothMode
          ? 0.13
          : 0.075;
        this.moveParticleAccum += dt;
        while (this.moveParticleAccum >= interval) {
          this.moveParticleAccum -= interval;
          this.spawnPlayerMovementLight(pCenterX, pCenterY, pFootY);
        }
        this.idleAuraAccum = 0;
      } else if (!this.smoothMode) {
        this.moveParticleAccum = 0;
        this.idleAuraAccum += dt;
        if (this.idleAuraAccum >= 0.42) {
          this.idleAuraAccum = 0;
          this.spawnPlayerIdleMote(pCenterX, pCenterY);
        }
      }
    }

    if (this.player.onGround) {
      this.coyoteTimer = 0.11;
      this.airJumpsLeft = 1;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.player.vy = JUMP_VELOCITY;
      this.player.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.player.scaleX = 0.84;
      this.player.scaleY = 1.18;
      this.callbacks.onPlaySound('jump');
      if (!this.reducedParticles) {
        this.spawnLightBurst(
          pCenterX,
          this.player.y + this.player.h,
          this.smoothMode ? 4 : 7,
          '#ffe6a3',
          'gold',
          'star'
        );
      }
    } else if (jumpPressed && !this.player.onGround && this.airJumpsLeft > 0) {
      // Sky Flutter Double-Jump!
      this.airJumpsLeft = 0;
      this.jumpBufferTimer = 0;
      this.player.vy = -540;
      this.player.scaleX = 0.82;
      this.player.scaleY = 1.2;
      this.player.wingTimer = 0.55;
      this.callbacks.onPlaySound('jump');
      if (!this.reducedParticles) {
        this.spawnLightBurst(
          pCenterX,
          this.player.y + this.player.h - 4,
          this.smoothMode ? 5 : 9,
          '#ff9ec8',
          'rose',
          'star'
        );
        this.pushParticle({
          x: pCenterX,
          y: this.player.y + this.player.h - 4,
          vx: 0,
          vy: 0,
          life: 0.34,
          maxLife: 0.34,
          size: 10,
          color: '#ffd6ec',
          kind: 'ring',
        });
      }
    }

    // Wind Updraft Lift Zones
    let inWind = false;
    for (const wz of this.area.windZones) {
      if (
        pCenterX >= wz.x &&
        pCenterX <= wz.x + wz.w &&
        pCenterY >= wz.y &&
        pCenterY <= wz.y + wz.h
      ) {
        inWind = true;
        this.player.vy = Math.max(-360, this.player.vy - wz.lift * dt * 3.1);
        this.airJumpsLeft = 1;
        break;
      }
    }

    if (!inWind) {
      this.player.vy = Math.min(920, this.player.vy + GRAVITY * dt);
    }

    this.player.x += this.player.vx * dt;
    this.player.x = Math.max(
      16,
      Math.min(this.area.worldWidth - this.player.w - 16, this.player.x)
    );

    const prevBottom = this.player.y + this.player.h;
    const preLandVy = this.player.vy;
    this.player.y += this.player.vy * dt;
    this.player.onGround = false;

    for (const plat of this.platforms) {
      if (!plat.solid) continue;

      const overlapsX =
        this.player.x + this.player.w - 4 > plat.x && this.player.x + 4 < plat.x + plat.def.w;

      if (overlapsX && this.player.vy >= 0) {
        const currBottom = this.player.y + this.player.h;
        if (prevBottom <= plat.y + 12 && currBottom >= plat.y) {
          this.player.y = plat.y - this.player.h;
          this.player.vy = 0;
          this.player.onGround = true;
          this.airJumpsLeft = 1;
          this.player.x += plat.dx;
          this.player.y += plat.dy;

          if (plat.def.kind === 'island' && !this.activeCheckpointId) {
            this.lastSafePos = {
              x: Math.max(
                plat.x + 12,
                Math.min(plat.x + plat.def.w - this.player.w - 12, this.player.x)
              ),
              y: plat.y - this.player.h - 2,
            };
          }
          break;
        }
      }
    }

    if (!this.wasOnGround && this.player.onGround && preLandVy > 150) {
      const impact = Math.min(0.22, Math.max(0.06, preLandVy / 2400));
      this.player.scaleX = 1 + impact;
      this.player.scaleY = 1 - impact * 0.85;
      if (preLandVy > 210 && !this.reducedParticles) {
        this.spawnLandingLight(this.player.x + this.player.w / 2, this.player.y + this.player.h);
      }
    }
    this.wasOnGround = this.player.onGround;

    // Checkpoints
    for (const cp of this.area.checkpoints) {
      if (this.activeCheckpointId !== cp.id && Math.abs(pCenterX - cp.x) < 42 && Math.abs(this.player.y + this.player.h - cp.y) < 58) {
        this.activeCheckpointId = cp.id;
        this.lastSafePos = { x: cp.x - 14, y: cp.y - this.player.h - 4 };
        this.spawnSparkles(cp.x, cp.y - 38, 10, '#ffe599');
        this.spawnFloatingText(cp.x, cp.y - 62, 'Checkpoint!', '#ffe7a6');
      }
    }

    for (const pad of this.area.bouncePads) {
      const overlaps =
        this.player.x + this.player.w > pad.x &&
        this.player.x < pad.x + pad.w &&
        this.player.y + this.player.h >= pad.y - 14 &&
        this.player.y + this.player.h <= pad.y + 16 &&
        this.player.vy >= -80;

      if (overlaps) {
        this.player.vy = -pad.power;
        this.player.onGround = false;
        this.airJumpsLeft = 1;
        this.player.scaleX = 0.78;
        this.player.scaleY = 1.24;
        this.player.wingTimer = 0.45;
        this.callbacks.onPlaySound('bounce');
        this.spawnSparkles(pad.x + pad.w / 2, pad.y - 8, this.smoothMode ? 5 : 9, '#ffb5e5');
      }
    }

    if (this.player.hurtFlash <= 0) {
      for (const hz of this.area.hazards) {
        const hit =
          this.player.x + this.player.w - 6 > hz.x &&
          this.player.x + 6 < hz.x + hz.w &&
          this.player.y + this.player.h > hz.y &&
          this.player.y < hz.y + hz.h;
        if (hit) {
          this.health = Math.max(20, this.health - 20);
          this.player.hurtFlash = 1.2;
          this.player.vy = -380;
          this.spawnFloatingText(this.player.x + 14, this.player.y - 10, 'Ouch!', '#ff9ebb');
          break;
        }
      }
    }

    if (this.player.y > this.area.worldHeight + 80) {
      this.player.x = this.lastSafePos.x;
      this.player.y = this.lastSafePos.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.health = Math.max(25, this.health - 15);
      this.player.hurtFlash = 1.0;
      this.spawnSparkles(this.player.x + 14, this.player.y + 24, 6, '#ffd4f5');
    }

    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const col of this.area.collectibles) {
      if (this.collectedIds.has(col.id)) continue;
      const dist = Math.hypot(px - col.x, py - col.y);
      if (dist < 42) {
        this.collectedIds.add(col.id);
        this.health = Math.min(this.maxHealth, this.health + (col.type === 'heart' ? 15 : 20));
        this.callbacks.onCollect(col.id, col.type, col.coinValue);
        this.spawnCollectLightEffect(col.x, col.y, px, py, col.type);
        this.spawnFloatingText(col.x, col.y - 14, `+${col.coinValue} 💗`, '#ffe0f2');
      }
    }

    // Smooth spring-damped squash/stretch, lean tilt, and ribbon drag
    let targetScaleY = 1 + Math.sin(this.time * 3) * 0.025;
    let targetScaleX = 1;
    if (!this.player.onGround) {
      targetScaleY = this.player.vy < 0 ? 1.07 : 0.95;
      targetScaleX = 1 / targetScaleY;
    } else if (Math.abs(this.player.vx) > 20) {
      const step = Math.abs(Math.sin(this.player.animTime * (this.player.sprinting ? 13.5 : 9.5)));
      targetScaleY = 0.96 + step * 0.06;
      targetScaleX = 1.04 - step * 0.05;
    }
    const springLerp = 1 - Math.exp(-15 * dt);
    this.player.scaleX += (targetScaleX - this.player.scaleX) * springLerp;
    this.player.scaleY += (targetScaleY - this.player.scaleY) * springLerp;

    const targetTilt = Math.max(
      -0.14,
      Math.min(
        0.14,
        this.player.vx * 0.00032 +
          (!this.player.onGround ? (this.player.vy > 0 ? 0.035 : -0.045) * this.player.facing : 0)
      )
    );
    this.player.tilt += (targetTilt - this.player.tilt) * (1 - Math.exp(-14 * dt));

    const targetRibbon = -Math.min(5, Math.abs(this.player.vx) * 0.015);
    this.player.ribbonSway += (targetRibbon - this.player.ribbonSway) * (1 - Math.exp(-10 * dt));

    // O(1) swap-and-pop particle update (zero array shifting)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
        continue;
      }
      if (p.drag && p.drag > 0) {
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy *= damp;
      }
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      if (p.swayPhase !== undefined) {
        p.x += Math.sin(this.time * 4.5 + p.swayPhase) * 14 * dt;
      }
      if (p.spin && p.rotation !== undefined) {
        p.rotation += p.spin * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    const scale = this.getRenderScale();
    const logicalViewWidth = this.viewW / scale;
    const logicalViewHeight = this.viewH / scale;
    const desiredLook = this.player.facing * (this.player.sprinting ? 52 : 24);
    this.cameraLookAhead += (desiredLook - this.cameraLookAhead) * (1 - Math.exp(-4.2 * dt));
    const targetCamX = Math.max(
      0,
      Math.min(
        Math.max(0, this.area.worldWidth - logicalViewWidth),
        this.player.x + this.player.w / 2 + this.cameraLookAhead - logicalViewWidth * 0.44
      )
    );
    this.cameraX += (targetCamX - this.cameraX) * (1 - Math.exp(-7.5 * dt));
    const targetCamY = -Math.max(0, (logicalViewHeight - LOGICAL_HEIGHT) * 0.24);
    this.cameraY += (targetCamY - this.cameraY) * (1 - Math.exp(-6 * dt));

    this.emitHud(false);
  }

  private handleMagicPulse() {
    if (this.magicCooldown > 0) return;
    this.magicCooldown = 1.1;
    this.magicRevealTimer = 7.5;
    this.player.magicWaveX = this.player.x + this.player.w / 2;
    this.player.magicWaveY = this.player.y + this.player.h / 2;
    this.player.magicWaveRadius = 16;
    this.player.magicWaveAlpha = 1;
    this.callbacks.onPlaySound('magic');
    this.spawnSparkles(
      this.player.magicWaveX,
      this.player.magicWaveY,
      this.smoothMode ? 8 : 16,
      '#f6b8ff'
    );

    const px = this.player.magicWaveX;
    const py = this.player.magicWaveY;
    for (const item of this.area.interactables) {
      if (Math.hypot(px - item.x, py - (item.y - 30)) < 120) {
        if (item.type === 'lantern' && !this.litLanternIds.has(item.id)) {
          this.litLanternIds.add(item.id);
          this.callbacks.onLightLantern(item.id);
          this.spawnSparkles(item.x + 14, item.y - 50, 10, '#ffe599');
        } else if (item.type === 'bell' && !this.awakenedBellIds.has(item.id)) {
          this.awakenedBellIds.add(item.id);
          this.callbacks.onRingBell(item.id);
          this.spawnSparkles(item.x, item.y - 50, 12, '#ffe599');
        }
      }
    }
  }

  private getNearbyInteractable(): InteractableDef | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    let closest: InteractableDef | null = null;
    let bestDist = 76;

    for (const item of this.area.interactables) {
      const dist = Math.hypot(px - item.x, py - (item.y - 24));
      if (dist < bestDist) {
        bestDist = dist;
        closest = item;
      }
    }
    return closest;
  }

  private handleInteraction() {
    const nearby = this.getNearbyInteractable();
    if (!nearby) return;

    if (nearby.type === 'lantern') {
      if (!this.litLanternIds.has(nearby.id)) {
        this.litLanternIds.add(nearby.id);
        this.callbacks.onLightLantern(nearby.id);
        this.spawnSparkles(nearby.x + 14, nearby.y - 50, 10, '#ffe599');
        this.spawnFloatingText(nearby.x, nearby.y - 75, 'Lantern Lit!', '#ffe7a6');
      }
    } else if (nearby.type === 'bell') {
      if (!this.awakenedBellIds.has(nearby.id)) {
        this.awakenedBellIds.add(nearby.id);
        this.callbacks.onRingBell(nearby.id);
        this.spawnSparkles(nearby.x, nearby.y - 50, 14, '#ffe599');
        this.spawnFloatingText(nearby.x, nearby.y - 80, 'Bell Awakened!', '#ffe7a6');
      }
    } else if (nearby.type === 'shrine' && nearby.message) {
      this.callbacks.onShowShrineMessage(nearby.message);
    } else if (nearby.type === 'portal' && nearby.targetAreaId) {
      this.callbacks.onEnterPortal(nearby.targetAreaId);
    } else if (nearby.type === 'celebration-pedestal') {
      this.callbacks.onTriggerCelebration();
    }
    this.emitHud(true);
  }

  private getAreaLightColors(): {
    primary: string;
    secondary: string;
    accent: string;
    glow: 'gold' | 'rose' | 'sky';
  } {
    if (this.area.id === 'whispering-gardens') {
      return {
        primary: '#99f6e4',
        secondary: '#ffe699',
        accent: '#ffb5d8',
        glow: 'sky',
      };
    }
    if (this.area.id === 'starlight-conservatory') {
      return {
        primary: '#ffe5a3',
        secondary: '#d8c2ff',
        accent: '#ff9ec8',
        glow: 'gold',
      };
    }
    return {
      primary: '#ff9ec8',
      secondary: '#ffe699',
      accent: '#fff5dc',
      glow: 'rose',
    };
  }

  private pushParticle(particle: Particle) {
    const cap = this.smoothMode ? 55 : 95;
    if (this.particles.length >= cap) {
      const idx = this.particles.findIndex((p) => p.kind !== 'text');
      if (idx !== -1) {
        this.particles.splice(idx, 1);
      } else {
        return;
      }
    }
    this.particles.push(particle);
  }

  private spawnPlayerMovementLight(cx: number, cy: number, footY: number) {
    const palette = this.getAreaLightColors();
    const trailDir = -this.player.facing;
    const isAirborne = !this.player.onGround;
    const count = this.player.sprinting && !this.smoothMode ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const useStar = this.player.sprinting ? i === 0 || Math.random() < 0.45 : Math.random() < 0.35;
      const offsetX = trailDir * (6 + Math.random() * 10) + (Math.random() - 0.5) * 14;
      const offsetY = isAirborne
        ? (Math.random() - 0.35) * 28
        : -2 - Math.random() * (this.player.sprinting ? 26 : 16);
      const life = (this.player.sprinting ? 0.55 : 0.48) + Math.random() * 0.25;

      const color =
        i % 2 === 0
          ? Math.random() < 0.5
            ? palette.primary
            : palette.secondary
          : palette.accent;
      const glow: 'gold' | 'rose' | 'sky' =
        color === palette.secondary ? 'gold' : palette.glow;

      this.pushParticle({
        x: cx + offsetX,
        y: (isAirborne ? cy : footY) + offsetY,
        vx: trailDir * (14 + Math.random() * 24) + (Math.random() - 0.5) * 16,
        vy: -16 - Math.random() * 24,
        life,
        maxLife: life,
        size: useStar ? 3.2 + Math.random() * 1.6 : 4.2 + Math.random() * 2.2,
        color,
        kind: useStar ? 'star' : 'orb',
        glow,
        gravity: -24,
        drag: 2.1,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnPlayerIdleMote(cx: number, cy: number) {
    const palette = this.getAreaLightColors();
    const life = 0.85 + Math.random() * 0.35;
    this.pushParticle({
      x: cx + (Math.random() - 0.5) * 30,
      y: cy + 8 + (Math.random() - 0.5) * 18,
      vx: (Math.random() - 0.5) * 10,
      vy: -14 - Math.random() * 12,
      life,
      maxLife: life,
      size: 4 + Math.random() * 2,
      color: palette.secondary,
      kind: 'orb',
      glow: Math.random() < 0.5 ? 'gold' : palette.glow,
      gravity: -10,
      drag: 1.2,
      swayPhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnLandingLight(cx: number, footY: number) {
    const palette = this.getAreaLightColors();
    const count = this.smoothMode ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const life = 0.42 + Math.random() * 0.2;
      this.pushParticle({
        x: cx + side * (4 + Math.random() * 8),
        y: footY - 2,
        vx: side * (36 + Math.random() * 44),
        vy: -14 - Math.random() * 26,
        life,
        maxLife: life,
        size: 3.4 + Math.random() * 1.6,
        color: i % 2 === 0 ? palette.secondary : palette.primary,
        kind: i % 3 === 0 ? 'star' : 'orb',
        glow: i % 2 === 0 ? 'gold' : palette.glow,
        gravity: -20,
        drag: 3.4,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnCollectLightEffect(
    colX: number,
    colY: number,
    playerX: number,
    playerY: number,
    type: 'heart' | 'crystal'
  ) {
    const isCrystal = type === 'crystal';
    const primaryColor = isCrystal ? '#b3e8ff' : '#ff8ec6';
    const secondaryColor = isCrystal ? '#e4c8ff' : '#ffe49e';
    const mainGlow: 'gold' | 'rose' | 'sky' = isCrystal ? 'sky' : 'rose';

    // Expanding luminous halo at the collected item
    this.pushParticle({
      x: colX,
      y: colY,
      vx: 0,
      vy: 0,
      life: 0.42,
      maxLife: 0.42,
      size: 16,
      color: primaryColor,
      kind: 'ring',
    });

    // Radiant star & fairy-light burst at the item
    const burstCount = this.reducedParticles
      ? 4
      : this.smoothMode
      ? isCrystal
        ? 9
        : 7
      : isCrystal
      ? 14
      : 11;
    this.spawnLightBurst(colX, colY, burstCount, primaryColor, mainGlow, 'star', secondaryColor);

    // Gentle sky-kingdom blessing shimmer orbiting up around the player
    if (!this.reducedParticles) {
      const auraCount = this.smoothMode ? 4 : 6;
      this.pushParticle({
        x: playerX,
        y: playerY,
        vx: 0,
        vy: 0,
        life: 0.38,
        maxLife: 0.38,
        size: 12,
        color: secondaryColor,
        kind: 'ring',
      });
      for (let i = 0; i < auraCount; i++) {
        const ang = (Math.PI * 2 * i) / auraCount + Math.random() * 0.4;
        const life = 0.65 + Math.random() * 0.25;
        this.pushParticle({
          x: playerX + Math.cos(ang) * 14,
          y: playerY + Math.sin(ang) * 16,
          vx: Math.cos(ang) * 32,
          vy: -26 + Math.sin(ang) * 16,
          life,
          maxLife: life,
          size: i % 2 === 0 ? 4.4 : 3.4,
          color: i % 2 === 0 ? secondaryColor : primaryColor,
          kind: i % 2 === 0 ? 'orb' : 'star',
          glow: i % 2 === 0 ? 'gold' : mainGlow,
          gravity: -28,
          drag: 2.2,
          swayPhase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  private spawnLightBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    glow: 'gold' | 'rose' | 'sky',
    kind: 'star' | 'orb' | 'sparkle' = 'star',
    altColor?: string
  ) {
    const actualCount = this.reducedParticles ? Math.min(3, count) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + Math.random() * 0.55;
      const speed = 55 + Math.random() * 105;
      const life = 0.52 + Math.random() * 0.32;
      const useAlt = altColor && i % 2 === 1;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 28,
        life,
        maxLife: life,
        size: 3.4 + Math.random() * 2.2,
        color: useAlt ? altColor : color,
        kind: i % 3 === 0 ? 'orb' : kind,
        glow: useAlt ? 'gold' : glow,
        gravity: -26,
        drag: 2.8,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private spawnSparkles(x: number, y: number, count: number, color: string) {
    const glow: 'gold' | 'rose' | 'sky' =
      color === '#b3e8ff' ? 'sky' : color === '#ffe599' ? 'gold' : 'rose';
    this.spawnLightBurst(x, y, count, color, glow, 'star');
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string) {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: -36,
      life: 1.0,
      maxLife: 1.0,
      size: 16,
      color,
      kind: 'text',
      text,
    });
  }

  private getRenderScale(): number {
    const w = Math.max(320, this.viewW);
    const h = Math.max(320, this.viewH);
    // On tall portrait mobile screens, keep at least ~560 logical world units visible horizontally
    return Math.min(h / LOGICAL_HEIGHT, Math.max(0.54, w / 560));
  }

  private emitHud(force: boolean) {
    const nearby = this.getNearbyInteractable();
    const areaProgress = Math.min(
      1,
      Math.max(0, (this.player.x - this.area.spawn.x) / Math.max(400, this.area.worldWidth - 380))
    );
    const quantizedProgress = Math.round(areaProgress * 100);
    const promptId = nearby ? nearby.id : null;
    const magicActive = this.magicCooldown > 0;

    if (
      !force &&
      this.health === this.lastHudHealth &&
      quantizedProgress === this.lastHudProgress &&
      promptId === this.lastHudPromptId &&
      magicActive === this.lastHudMagicActive
    ) {
      return;
    }

    this.lastHudHealth = this.health;
    this.lastHudProgress = quantizedProgress;
    this.lastHudPromptId = promptId;
    this.lastHudMagicActive = magicActive;

    this.callbacks.onHudUpdate({
      health: this.health,
      maxHealth: this.maxHealth,
      areaProgress,
      nearbyPrompt: nearby ? { id: nearby.id, label: nearby.label, type: nearby.type } : null,
      magicCooldownRatio: Math.min(1, this.magicCooldown / 1.1),
    });
  }

  private draw() {
    const cw = this.viewW;
    const ch = this.viewH;
    if (cw < 2 || ch < 2) return;
    // On mobile / smoothMode (often 3x DPR screens), capping at 1x cuts GPU fill-rate by up to 89%
    const dpr = this.smoothMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    const targetW = Math.floor(cw * dpr);
    const targetH = Math.floor(ch * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.ctx.save();
    this.ctx.scale(dpr, dpr);

    renderGameFrame(
      this.ctx,
      {
        area: this.area,
        time: this.time,
        cameraX: this.cameraX,
        cameraY: this.cameraY,
        viewWidth: cw,
        viewHeight: ch,
        scale: this.getRenderScale(),
        player: this.player,
        platforms: this.platforms,
        collectedIds: this.collectedIds,
        litLanternIds: this.litLanternIds,
        awakenedBellIds: this.awakenedBellIds,
        activeCheckpointId: this.activeCheckpointId,
        nearbyInteractable: this.getNearbyInteractable(),
        particles: this.particles,
        butterflies: this.butterflies,
        motes: this.motes,
        reducedParticles: this.reducedParticles,
        smoothMode: this.smoothMode,
      },
      this.rendererCache
    );

    this.ctx.restore();
  }
}
