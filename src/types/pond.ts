export type HabitatLayer = 'surface' | 'mid' | 'bottom';

export type FoodType = 'floating' | 'sinking' | 'treat';

export type InteractionMode = 'pet' | 'feed' | 'decor';

export type WeatherType = 'clear' | 'rain' | 'petals';

export type TimeOfDay = 'auto' | 'dawn' | 'day' | 'dusk' | 'night';

export type ResolvedTimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type BgmTrackId = 'lotus' | 'rain' | 'firefly';

export type WidgetSizePreset = 'mini' | 'standard' | 'wide';

export type DesktopTheme = 'meadow' | 'slate' | 'wood' | 'midnight';

export type SpeciesId =
  | 'koi'
  | 'goldfish'
  | 'frog'
  | 'duckling'
  | 'turtle'
  | 'damselfly'
  | 'strider'
  | 'axolotl'
  | 'betta'
  | 'neon_tetra'
  | 'jellyfish'
  | 'seahorse'
  | 'pufferfish'
  | 'tadpole'
  | 'crayfish'
  | 'cherry_shrimp'
  | 'snail'
  | 'loach'
  | 'octopus'
  | 'cuttlefish'
  | 'crab';

export type DecorTypeId =
  | 'treasure_chest'
  | 'ceramic_vase'
  | 'coral_reef'
  | 'bubble_stone'
  | 'emerald_kelp'
  | 'red_anubias'
  | 'mossy_driftwood'
  | 'lotus_lantern';

export type DecorCategory = 'ornament' | 'plant';

export interface DecorDefinition {
  id: DecorTypeId;
  name: string;
  category: DecorCategory;
  placement: 'bottom' | 'surface';
  width: number;
  height: number;
  matchedSpecies: SpeciesId[];
  matchedSummary: string;
  description: string;
  defaultX: number; // 0..288 logical pond X
}

export interface PlacedDecor {
  uid: string;
  typeId: DecorTypeId;
  x: number; // logical pond X (22..266)
  activatedUntil?: number; // e.g., chest open or bubble surge timer
}

export interface SpeciesDefinition {
  id: SpeciesId;
  name: string;
  englishName: string;
  habitat: HabitatLayer;
  favoriteFood: FoodType;
  acceptedFoods: FoodType[];
  favoriteDecor?: DecorTypeId[];
  habitNote?: string;
  hoverBehavior: string;
  description: string;
  /** Depth bounds in normalized pond coordinates (0 = top sky/surface edge, 1 = pond bed) */
  minY: number;
  maxY: number;
  baseSpeed: number;
  hitboxRadius: number;
  colorSwatch: string;
  nicknames: string[];
  rarityLabel: '常见' | '灵动' | '珍稀';
}

export interface AdoptedCreature {
  uid: string;
  speciesId: SpeciesId;
  name: string;
  variant: number;
  affinity: number; // 0 to 100
  hunger: number; // 0 (hungry) to 100 (full)
  adoptedAt: number;
}

export interface LiveCreature extends AdoptedCreature {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  phase: number;
  targetX: number;
  targetY: number;
  decisionTimer: number;
  reactTimer: number; // >0 when reacting to hover/click
  reactKind:
    | 'none'
    | 'happy'
    | 'puff'
    | 'shy'
    | 'dart'
    | 'hop'
    | 'flare'
    | 'eat'
    | 'ink'
    | 'bubble_ride'
    | 'bubble_fall'
    | 'cozy';
  hoverCooldown: number;
  perchPadIndex: number; // -1 if not perched on a lily pad
  isResting: boolean;
  hopZ: number; // vertical jump height above water/pad for frog & koi
  hopVz: number;
  attachedDecorUid: string | null;
  followFrogUid: string | null;
}

export interface FoodPellet {
  id: number;
  type: FoodType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  wigglePhase: number;
  eaten: boolean;
}

export interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  tint: string;
}

export interface PixelParticle {
  kind:
    | 'bubble'
    | 'big_bubble'
    | 'heart'
    | 'splash'
    | 'note'
    | 'sparkle'
    | 'petal'
    | 'sand'
    | 'ink';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RainDrop {
  x: number;
  y: number;
  vy: number;
  targetY: number;
}

export interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

export interface LilyPad {
  x: number;
  y: number;
  rx: number;
  ry: number;
  notchAngle: number;
  hasLotus: boolean;
  lotusBloom: number; // 0 (bud) to 1 (full bloom)
  lotusTargetBloom: number;
  bobPhase: number;
}

export interface HoveredCreatureInfo {
  uid: string;
  name: string;
  speciesName: string;
  affinity: number;
  hunger: number;
  moodText: string;
  screenX: number;
  screenY: number;
}

export interface PondSettings {
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmTrack: BgmTrackId;
  volume: number;
  lowPowerMode: boolean; // true = 30fps ultra-low CPU, false = 60fps
  sizePreset: WidgetSizePreset;
  desktopTheme: DesktopTheme;
  pinned: boolean;
}

export interface PondSnapshot {
  id: string;
  label: string;
  savedAt: number;
  creatures: AdoptedCreature[];
  decor: PlacedDecor[];
  settings: PondSettings;
}
