export type AreaId = 'dewglass-atrium' | 'whispering-gardens' | 'starlight-conservatory';

export type SurpriseId = 'cake' | 'letter' | 'gift';

export type ActiveModal =
  | 'none'
  | 'journey'
  | 'journal'
  | 'inventory'
  | 'settings'
  | 'pause'
  | 'surprise-cake'
  | 'surprise-letter'
  | 'surprise-gift'
  | 'memory-gallery';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'island' | 'glass-ledge' | 'flower' | 'bridge';
  /** Moving platform config */
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  /** Revealed temporarily/permanently when player uses Magic Pulse */
  hiddenUntilMagic?: boolean;
}

export interface BouncePadDef {
  id: string;
  x: number;
  y: number;
  w: number;
  power: number;
}

export interface HazardDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface CollectibleDef {
  id: string;
  type: 'heart' | 'crystal';
  x: number;
  y: number;
  coinValue: number;
  hiddenHint?: boolean;
}

export interface InteractableDef {
  id: string;
  type: 'portal' | 'lantern' | 'bell' | 'shrine' | 'celebration-pedestal';
  x: number;
  y: number;
  label: string;
  targetAreaId?: AreaId;
  message?: string;
}

export interface WaterfallDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GlasshouseDef {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'conservatory' | 'dome' | 'gazebo';
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
}

export interface WindZoneDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lift: number;
}

export interface WorldDecorDef {
  id: string;
  kind:
    | 'sakura-tree'
    | 'willow-tree'
    | 'star-tree'
    | 'archway'
    | 'tea-table'
    | 'mushroom-lamp'
    | 'crystal-cluster'
    | 'hanging-lights'
    | 'bunny-spirit'
    | 'cat-spirit'
    | 'owl-spirit';
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}

export interface AreaDefinition {
  id: AreaId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  worldWidth: number;
  worldHeight: number;
  spawn: { x: number; y: number };
  skyPalette: {
    top: string;
    upperMid: string;
    lowerMid: string;
    horizon: string;
    glow: string;
    starOpacity: number;
  };
  platforms: PlatformDef[];
  bouncePads: BouncePadDef[];
  hazards: HazardDef[];
  collectibles: CollectibleDef[];
  interactables: InteractableDef[];
  waterfalls: WaterfallDef[];
  glasshouses: GlasshouseDef[];
  checkpoints: CheckpointDef[];
  windZones: WindZoneDef[];
  decorations?: WorldDecorDef[];
}

export interface JournalEntry {
  id: string;
  title: string;
  location: string;
  category: 'Memory' | 'Discovery' | 'Milestone';
  body: string;
  unlockHint: string;
}

export interface SurpriseItem {
  id: SurpriseId;
  name: string;
  price: number;
  shortDescription: string;
  recommendedArea: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  showControlsHint: boolean;
  touchControlsMode: 'auto' | 'always' | 'hidden';
  reducedParticles: boolean;
  graphicsMode: 'auto' | 'smooth' | 'high';
}

export interface GameProgressState {
  currentAreaId: AreaId;
  unlockedAreas: AreaId[];
  completedAreas: AreaId[];
  loveCoins: number;
  collectedIds: string[];
  litLanternIds: string[];
  awakenedBellIds: string[];
  unlockedSurprises: SurpriseId[];
  unlockedJournalIds: string[];
  celebrationUnlocked: boolean;
  cakeCut: boolean;
  letterOpened: boolean;
  giftOpened: boolean;
  settings: GameSettings;
}

export interface EngineHudSnapshot {
  health: number;
  maxHealth: number;
  areaProgress: number;
  nearbyPrompt: { id: string; label: string; type: InteractableDef['type'] } | null;
  magicCooldownRatio: number;
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'coin' | 'mission' | 'info' | 'warning';
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  sprint: boolean;
  interact: boolean;
  magic: boolean;
}
