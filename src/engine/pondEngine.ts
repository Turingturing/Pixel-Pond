import { DECOR_MAP } from '../data/decor';
import { SPECIES_MAP } from '../data/species';
import type {
  AdoptedCreature,
  Firefly,
  FoodPellet,
  FoodType,
  HoveredCreatureInfo,
  InteractionMode,
  LilyPad,
  LiveCreature,
  PixelParticle,
  PlacedDecor,
  RainDrop,
  ResolvedTimeOfDay,
  Ripple,
  TimeOfDay,
  WeatherType,
} from '../types/pond';
import { drawDecorSprite } from './decorSprites';
import { drawCreatureSprite } from './pixelSprites';

export const POND_W = 288;
export const POND_H = 180;
export const SURFACE_Y = 46;
export const FLOOR_Y = 152;

interface WeedStrand {
  x: number;
  baseY: number;
  height: number;
  phase: number;
  color: string;
  tipColor: string;
}

interface Pebble {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  hi: string;
}

interface Duckweed {
  x: number;
  y: number;
  vx: number;
  size: number;
}

export interface PondEngineCallbacks {
  onSfx: (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => void;
  onCreatureStatsChange: (uid: string, affinity: number, hunger: number) => void;
  onHoverChange: (info: HoveredCreatureInfo | null) => void;
  onMoveDecor: (uid: string, nextX: number) => void;
}

interface Palette {
  skyTop: string;
  skyBottom: string;
  bankFar: string;
  bankNear: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  surfaceLine: string;
  caustic: string;
  sandTop: string;
  sandBottom: string;
  rippleTint: string;
}

const PALETTES: Record<ResolvedTimeOfDay, Palette> = {
  dawn: {
    skyTop: '#d7a99c',
    skyBottom: '#f2d9b8',
    bankFar: '#4c6b5d',
    bankNear: '#355245',
    waterTop: '#3e8487',
    waterMid: '#2a626b',
    waterDeep: '#1b434f',
    surfaceLine: '#bce3dc',
    caustic: 'rgba(255, 232, 186, 0.13)',
    sandTop: '#7f725a',
    sandBottom: '#5e5342',
    rippleTint: '#fcecd2',
  },
  day: {
    skyTop: '#9fd3d2',
    skyBottom: '#d9f0ea',
    bankFar: '#4d7c5f',
    bankNear: '#315944',
    waterTop: '#33898c',
    waterMid: '#226973',
    waterDeep: '#154854',
    surfaceLine: '#b4ebe6',
    caustic: 'rgba(220, 255, 248, 0.14)',
    sandTop: '#8e8064',
    sandBottom: '#6a5f49',
    rippleTint: '#dff9f6',
  },
  dusk: {
    skyTop: '#564c73',
    skyBottom: '#d4866a',
    bankFar: '#3d454e',
    bankNear: '#273138',
    waterTop: '#385b6d',
    waterMid: '#254254',
    waterDeep: '#182b3a',
    surfaceLine: '#e8b59b',
    caustic: 'rgba(248, 184, 146, 0.11)',
    sandTop: '#665a52',
    sandBottom: '#4a413c',
    rippleTint: '#f2c7b1',
  },
  night: {
    skyTop: '#0d1726',
    skyBottom: '#1c2f47',
    bankFar: '#16282a',
    bankNear: '#0f1d20',
    waterTop: '#163547',
    waterMid: '#0f2536',
    waterDeep: '#091826',
    surfaceLine: '#6395ad',
    caustic: 'rgba(165, 216, 255, 0.08)',
    sandTop: '#353d47',
    sandBottom: '#232933',
    rippleTint: '#8ac4de',
  },
};

export function resolveTimeOfDay(setting: TimeOfDay): ResolvedTimeOfDay {
  if (setting !== 'auto') return setting;
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export class PondEngine {
  private creatures: LiveCreature[] = [];
  private decorList: PlacedDecor[] = [];
  private decorActiveUntil = new Map<string, number>();
  private draggingDecorUid: string | null = null;
  private hoveredDecorUid: string | null = null;

  private foods: FoodPellet[] = [];
  private ripples: Ripple[] = [];
  private particles: PixelParticle[] = [];
  private raindrops: RainDrop[] = [];
  private fireflies: Firefly[] = [];
  private lilyPads: LilyPad[] = [];
  private weeds: WeedStrand[] = [];
  private pebbles: Pebble[] = [];
  private duckweeds: Duckweed[] = [];
  private stars: Array<{ x: number; y: number; phase: number }> = [];

  private nextFoodId = 1;
  private elapsed = 0;
  private weather: WeatherType = 'clear';
  private timeSetting: TimeOfDay = 'auto';
  private resolvedTime: ResolvedTimeOfDay = 'day';

  private pointerX = -100;
  private pointerY = -100;
  private pointerInside = false;
  private lastRippleTime = 0;
  private bubbleColumnTimer = 0;
  private hoveredUid: string | null = null;
  private lastHoverReport = 0;

  private callbacks: PondEngineCallbacks;

  constructor(callbacks: PondEngineCallbacks) {
    this.callbacks = callbacks;
    this.resolvedTime = resolveTimeOfDay(this.timeSetting);
    this.initScenery();
  }

  private initScenery() {
    this.lilyPads = [
      {
        x: 56,
        y: 47,
        rx: 15,
        ry: 5,
        notchAngle: 0.3,
        hasLotus: true,
        lotusBloom: 0.9,
        lotusTargetBloom: 1,
        bobPhase: 0.2,
      },
      {
        x: 132,
        y: 45,
        rx: 12,
        ry: 4,
        notchAngle: 2.2,
        hasLotus: false,
        lotusBloom: 0,
        lotusTargetBloom: 0,
        bobPhase: 1.8,
      },
      {
        x: 214,
        y: 48,
        rx: 16,
        ry: 5,
        notchAngle: 1.1,
        hasLotus: true,
        lotusBloom: 0.2,
        lotusTargetBloom: 0.2,
        bobPhase: 3.1,
      },
      {
        x: 256,
        y: 45,
        rx: 11,
        ry: 4,
        notchAngle: 4.1,
        hasLotus: false,
        lotusBloom: 0,
        lotusTargetBloom: 0,
        bobPhase: 4.5,
      },
    ];

    // Subtle background edge weeds so custom placed plants stand out cleanly
    this.weeds = [
      { x: 14, baseY: 162, height: 38, phase: 0.1, color: '#276749', tipColor: '#48bb78' },
      { x: 21, baseY: 165, height: 26, phase: 1.2, color: '#22543d', tipColor: '#38a169' },
      { x: 264, baseY: 163, height: 36, phase: 1.9, color: '#276749', tipColor: '#48bb78' },
      { x: 272, baseY: 162, height: 24, phase: 3.0, color: '#2f855a', tipColor: '#68d391' },
    ];

    this.pebbles = [
      { x: 64, y: 166, w: 12, h: 5, color: '#6b655c', hi: '#8c8478' },
      { x: 116, y: 164, w: 14, h: 6, color: '#5e6361', hi: '#7d8580' },
      { x: 168, y: 167, w: 10, h: 5, color: '#786d5c', hi: '#9c8e78' },
      { x: 238, y: 165, w: 12, h: 6, color: '#6c6356', hi: '#8f8472' },
    ];

    this.duckweeds = Array.from({ length: 14 }, (_, i) => ({
      x: 16 + ((i * 21) % (POND_W - 32)),
      y: 44 + (i % 5) * 2,
      vx: 0,
      size: i % 3 === 0 ? 2 : 1,
    }));

    this.stars = Array.from({ length: 18 }, (_, i) => ({
      x: 10 + ((i * 37) % (POND_W - 20)),
      y: 4 + ((i * 19) % 24),
      phase: i * 0.9,
    }));

    this.fireflies = Array.from({ length: 8 }, (_, i) => ({
      x: 24 + i * 32,
      y: 16 + (i % 3) * 9,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 4,
      phase: i * 1.1,
    }));
  }

  public setWeather(weather: WeatherType) {
    this.weather = weather;
    if (weather !== 'rain') {
      this.raindrops.length = 0;
    }
  }

  public setTimeOfDay(timeOfDay: TimeOfDay) {
    this.timeSetting = timeOfDay;
    this.resolvedTime = resolveTimeOfDay(timeOfDay);
  }

  public syncPlacedDecor(decor: PlacedDecor[]) {
    this.decorList = decor.map((d) => ({ ...d }));
  }

  public syncAdoptedCreatures(adoptedList: AdoptedCreature[]) {
    const existingMap = new Map<string, LiveCreature>();
    for (const c of this.creatures) {
      existingMap.set(c.uid, c);
    }

    const nextLive: LiveCreature[] = [];
    for (const item of adoptedList) {
      const existing = existingMap.get(item.uid);
      if (existing) {
        existing.name = item.name;
        existing.affinity = item.affinity;
        existing.hunger = item.hunger;
        nextLive.push(existing);
      } else {
        nextLive.push(this.spawnLiveCreature(item));
      }
    }
    this.creatures = nextLive;
  }

  private spawnLiveCreature(item: AdoptedCreature): LiveCreature {
    const spec = SPECIES_MAP[item.speciesId];
    const minY = spec.minY * POND_H;
    const maxY = spec.maxY * POND_H;
    let x = 32 + Math.random() * (POND_W - 64);
    let y = minY + Math.random() * (maxY - minY);
    let perchPadIndex = -1;

    if (item.speciesId === 'frog' && this.lilyPads.length > 0) {
      perchPadIndex = Math.floor(Math.random() * this.lilyPads.length);
      const pad = this.lilyPads[perchPadIndex];
      x = pad.x;
      y = pad.y - 2;
    } else if (spec.favoriteDecor?.length) {
      // Gently spawn near a matching ornament if present!
      const fav = this.decorList.find((d) => spec.favoriteDecor!.includes(d.typeId));
      if (fav) {
        x = Math.max(24, Math.min(POND_W - 24, fav.x + (Math.random() - 0.5) * 24));
      }
    }

    return {
      ...item,
      x,
      y,
      vx: (Math.random() > 0.5 ? 1 : -1) * spec.baseSpeed * 0.4,
      vy: 0,
      facing: Math.random() > 0.5 ? 1 : -1,
      phase: Math.random() * Math.PI * 2,
      targetX: x,
      targetY: y,
      decisionTimer: 0.8 + Math.random() * 1.8,
      reactTimer: 0,
      reactKind: 'none',
      hoverCooldown: 0,
      perchPadIndex,
      isResting: false,
      hopZ: 0,
      hopVz: 0,
      attachedDecorUid: null,
      followFrogUid: null,
    };
  }

  private getDecorY(decor: PlacedDecor): number {
    const def = DECOR_MAP[decor.typeId];
    return def.placement === 'surface' ? SURFACE_Y + 1 : FLOOR_Y + 9;
  }

  private hitTestDecor(x: number, y: number): PlacedDecor | null {
    for (let i = this.decorList.length - 1; i >= 0; i--) {
      const d = this.decorList[i];
      const def = DECOR_MAP[d.typeId];
      const dy = this.getDecorY(d);
      if (
        Math.abs(x - d.x) <= def.width * 0.65 + 4 &&
        y >= dy - def.height - 4 &&
        y <= dy + 6
      ) {
        return d;
      }
    }
    return null;
  }

  public handlePointerMove(normX: number, normY: number, mode: InteractionMode) {
    const x = normX * POND_W;
    const y = normY * POND_H;
    const movedDist = Math.hypot(x - this.pointerX, y - this.pointerY);
    this.pointerX = x;
    this.pointerY = y;
    this.pointerInside = true;

    // Direct horizontal repositioning when dragging an ornament in Decor mode
    if (mode === 'decor' && this.draggingDecorUid) {
      const clampedX = Math.round(Math.max(22, Math.min(POND_W - 22, x)));
      const target = this.decorList.find((d) => d.uid === this.draggingDecorUid);
      if (target && target.x !== clampedX) {
        target.x = clampedX;
        this.callbacks.onMoveDecor(target.uid, clampedX);
      }
      return;
    }

    if (mode === 'decor') {
      const hit = this.hitTestDecor(x, y);
      this.hoveredDecorUid = hit ? hit.uid : null;
      if (this.hoveredUid !== null) {
        this.hoveredUid = null;
        this.callbacks.onHoverChange(null);
      }
      return;
    }

    this.hoveredDecorUid = null;

    // Gentle water trail ripples when gliding over the water
    if (
      y >= SURFACE_Y - 4 &&
      y <= FLOOR_Y + 8 &&
      movedDist > 4 &&
      this.elapsed - this.lastRippleTime > 0.16
    ) {
      this.spawnRipple(x, Math.min(y, FLOOR_Y), 10, 0.45);
      this.lastRippleTime = this.elapsed;
    }

    // Check hover reactions with nearby creatures
    let closest: LiveCreature | null = null;
    let closestDist = Infinity;
    for (const c of this.creatures) {
      const spec = SPECIES_MAP[c.speciesId];
      const d = Math.hypot(c.x - x, c.y - c.hopZ - y);
      if (d <= spec.hitboxRadius + 7 && d < closestDist) {
        closest = c;
        closestDist = d;
      }
      if (d <= spec.hitboxRadius + 9 && c.hoverCooldown <= 0) {
        this.triggerHoverReaction(c, x, y);
      }
    }

    if (closest) {
      const shouldNotify =
        this.hoveredUid !== closest.uid || this.elapsed - this.lastHoverReport > 0.08;
      if (shouldNotify) {
        this.hoveredUid = closest.uid;
        this.lastHoverReport = this.elapsed;
        this.reportHover(closest);
      }
    } else if (this.hoveredUid !== null) {
      this.hoveredUid = null;
      this.callbacks.onHoverChange(null);
    }
  }

  public handlePointerUp() {
    this.draggingDecorUid = null;
  }

  public handlePointerLeave() {
    this.pointerInside = false;
    this.pointerX = -100;
    this.pointerY = -100;
    this.draggingDecorUid = null;
    this.hoveredDecorUid = null;
    if (this.hoveredUid !== null) {
      this.hoveredUid = null;
      this.callbacks.onHoverChange(null);
    }
  }

  public handleClick(normX: number, normY: number, mode: InteractionMode, foodType: FoodType) {
    const x = Math.max(8, Math.min(POND_W - 8, normX * POND_W));
    const y = Math.max(8, Math.min(POND_H - 8, normY * POND_H));

    if (mode === 'decor') {
      const hit = this.hitTestDecor(x, y);
      if (hit) {
        this.draggingDecorUid = hit.uid;
        this.hoveredDecorUid = hit.uid;
        this.callbacks.onSfx('plop');
      }
      return;
    }

    if (mode === 'feed') {
      this.dropFood(x, Math.max(SURFACE_Y - 2, Math.min(FLOOR_Y - 4, y)), foodType);
      return;
    }

    // Check if clicking a lotus flower on a lily pad
    for (const pad of this.lilyPads) {
      if (pad.hasLotus && Math.hypot(x - pad.x, y - (pad.y - 3)) < 14) {
        pad.lotusTargetBloom = pad.lotusTargetBloom > 0.5 ? 0.15 : 1;
        this.spawnRipple(pad.x, pad.y + 1, 18, 0.7);
        this.spawnParticle('sparkle', pad.x, pad.y - 5, 0, -10, '#fbcfe8', 0.9);
        this.spawnParticle('sparkle', pad.x - 4, pad.y - 4, -6, -8, '#fef08a', 0.8);
        this.spawnParticle('sparkle', pad.x + 4, pad.y - 4, 6, -8, '#fbcfe8', 0.8);
        this.callbacks.onSfx('bloom');
        return;
      }
    }

    // Check if petting a creature directly (check creatures before decor so crabs/octopuses on decor are pettable!)
    for (const c of this.creatures) {
      const spec = SPECIES_MAP[c.speciesId];
      if (Math.hypot(c.x - x, c.y - c.hopZ - y) <= spec.hitboxRadius + 8) {
        this.petCreature(c);
        return;
      }
    }

    // Check interactive ornaments (bubble stone geyser / treasure chest open / vase shimmer)
    const clickedDecor = this.hitTestDecor(x, y);
    if (clickedDecor) {
      this.interactWithDecor(clickedDecor);
      return;
    }

    // Otherwise create an inviting water ripple & gently call nearby swimmers over
    const rippleY = Math.max(SURFACE_Y, Math.min(FLOOR_Y, y));
    this.spawnRipple(x, rippleY, 22, 0.85);
    this.spawnSplash(x, Math.min(rippleY, SURFACE_Y + 4), 4);
    this.callbacks.onSfx('plop');

    for (const dw of this.duckweeds) {
      const dx = dw.x - x;
      if (Math.abs(dx) < 34) {
        dw.vx += Math.sign(dx || 1) * 14;
      }
    }

    for (const c of this.creatures) {
      const spec = SPECIES_MAP[c.speciesId];
      if (
        spec.habitat !== 'bottom' &&
        c.speciesId !== 'frog' &&
        c.speciesId !== 'tadpole' &&
        Math.hypot(c.x - x, c.y - y) < 85
      ) {
        c.targetX = Math.max(16, Math.min(POND_W - 16, x + (Math.random() - 0.5) * 18));
        c.targetY = Math.max(
          spec.minY * POND_H,
          Math.min(spec.maxY * POND_H, y + (Math.random() - 0.5) * 12),
        );
        c.decisionTimer = 2.0;
      }
    }
  }

  private interactWithDecor(decor: PlacedDecor) {
    const dy = this.getDecorY(decor);
    this.decorActiveUntil.set(decor.uid, this.elapsed + 3.2);

    if (decor.typeId === 'bubble_stone') {
      // Super bubble geyser! Launches nearby crabs upward to the surface!
      for (let i = 0; i < 8; i++) {
        this.spawnParticle(
          i % 2 === 0 ? 'big_bubble' : 'bubble',
          decor.x + (Math.random() - 0.5) * 10,
          dy - 5,
          (Math.random() - 0.5) * 8,
          -26 - Math.random() * 14,
          '#d7f8ff',
          3.4,
        );
      }
      this.callbacks.onSfx('bubble');
      // Any crab near the bubble stone immediately rides the bubble stream!
      for (const c of this.creatures) {
        if (
          c.speciesId === 'crab' &&
          c.reactKind !== 'bubble_ride' &&
          Math.abs(c.x - decor.x) < 42
        ) {
          c.x = decor.x + (Math.random() - 0.5) * 6;
          this.launchCrabBubbleRide(c);
        }
      }
    } else if (decor.typeId === 'treasure_chest') {
      // Open treasure chest with golden sparkles!
      for (let i = 0; i < 6; i++) {
        this.spawnParticle(
          'sparkle',
          decor.x + (Math.random() - 0.5) * 12,
          dy - 10,
          (Math.random() - 0.5) * 14,
          -14 - Math.random() * 12,
          i % 2 === 0 ? '#fde047' : '#fbbf24',
          1.3,
        );
      }
      this.spawnParticle('bubble', decor.x, dy - 10, 0, -20, '#e0f2fe', 2.2);
      this.callbacks.onSfx('bloom');
    } else if (decor.typeId === 'ceramic_vase') {
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          'bubble',
          decor.x + 7,
          dy - 7,
          4 + Math.random() * 6,
          -16 - Math.random() * 10,
          '#dbeafe',
          2.0,
        );
      }
      this.callbacks.onSfx('bubble');
    } else {
      this.spawnRipple(decor.x, Math.min(dy, FLOOR_Y), 14, 0.55);
      this.spawnParticle('sparkle', decor.x, dy - 10, 0, -10, '#bbf7d0', 0.9);
      this.callbacks.onSfx('chime');
    }
  }

  private launchCrabBubbleRide(crab: LiveCreature) {
    crab.reactKind = 'bubble_ride';
    crab.reactTimer = 6.5;
    crab.vy = -34;
    crab.vx = 0;
    crab.affinity = Math.min(100, crab.affinity + 2);
    this.callbacks.onSfx('bubble');
    this.spawnParticle('big_bubble', crab.x, crab.y + 3, 0, -28, '#e0f7fa', 2.6);
    this.spawnParticle('note', crab.x + 6, crab.y - 6, 4, -14, '#fef08a', 1.1);
  }

  public dropFood(x: number, y: number, type: FoodType) {
    if (this.foods.length >= 28) {
      this.foods.shift();
    }
    const startY =
      type === 'floating' ? SURFACE_Y + 1 + Math.random() * 5 : Math.max(SURFACE_Y, y);
    this.foods.push({
      id: this.nextFoodId++,
      type,
      x: Math.max(14, Math.min(POND_W - 14, x)),
      y: startY,
      vx: (Math.random() - 0.5) * 6,
      vy: type === 'floating' ? 0 : type === 'sinking' ? 14 : 6,
      life: 24,
      wigglePhase: Math.random() * Math.PI * 2,
      eaten: false,
    });
    this.spawnRipple(x, Math.min(startY, SURFACE_Y + 6), 14, 0.7);
    this.spawnSplash(x, SURFACE_Y + 1, 3);
    this.callbacks.onSfx('plop');
  }

  public scatterFeast(type: FoodType) {
    for (let i = 0; i < 4; i++) {
      const fx = 42 + i * 64 + (Math.random() - 0.5) * 20;
      this.dropFood(fx, SURFACE_Y + 2, type);
    }
  }

  private petCreature(c: LiveCreature) {
    c.affinity = Math.min(100, c.affinity + 4);
    c.hoverCooldown = 1.6;
    this.callbacks.onCreatureStatsChange(c.uid, c.affinity, c.hunger);

    if (c.speciesId === 'pufferfish') {
      c.reactKind = 'puff';
      c.reactTimer = 2.2;
      this.callbacks.onSfx('puff');
    } else if (c.speciesId === 'frog') {
      c.reactKind = 'hop';
      c.reactTimer = 1.8;
      this.triggerFrogHop(c);
      this.callbacks.onSfx('splash');
    } else if (c.speciesId === 'crab') {
      const stone = this.decorList.find((d) => d.typeId === 'bubble_stone');
      if (stone && Math.abs(c.x - stone.x) < 34 && c.reactKind !== 'bubble_ride') {
        this.launchCrabBubbleRide(c);
      } else {
        c.reactKind = 'happy';
        c.reactTimer = 2.0;
        this.callbacks.onSfx('chime');
      }
    } else if (c.speciesId === 'octopus') {
      c.reactKind = 'happy';
      c.reactTimer = 2.2;
      const chest = this.decorList.find((d) => d.typeId === 'treasure_chest');
      if (chest && Math.abs(c.x - chest.x) < 34) {
        this.interactWithDecor(chest);
      } else {
        this.callbacks.onSfx('chime');
      }
    } else if (c.speciesId === 'duckling') {
      c.reactKind = 'happy';
      c.reactTimer = 2.0;
      this.spawnParticle('note', c.x + c.facing * 6, c.y - 8, c.facing * 5, -14, '#fef08a', 1.2);
      this.callbacks.onSfx('quack');
    } else {
      c.reactKind = 'happy';
      c.reactTimer = 2.0;
      this.callbacks.onSfx('chime');
    }

    this.spawnParticle(
      'heart',
      c.x,
      c.y - c.hopZ - 7,
      (Math.random() - 0.5) * 6,
      -15,
      '#fb7185',
      1.3,
    );
    this.spawnParticle('bubble', c.x + c.facing * 4, c.y - 3, 0, -18, '#e0f2fe', 1.5);
    this.spawnRipple(c.x, Math.max(SURFACE_Y, c.y), 14, 0.6);

    if (this.hoveredUid === c.uid) {
      this.reportHover(c);
    }
  }

  private triggerHoverReaction(c: LiveCreature, mx: number, my: number) {
    if (c.reactKind === 'bubble_ride' || c.reactKind === 'bubble_fall') return;
    c.hoverCooldown = 2.2;
    const spec = SPECIES_MAP[c.speciesId];

    switch (c.speciesId) {
      case 'pufferfish':
        c.reactKind = 'puff';
        c.reactTimer = 2.4;
        this.spawnParticle('bubble', c.x, c.y - 6, 0, -16, '#fef08a', 1.2);
        this.callbacks.onSfx('puff');
        break;
      case 'frog':
        c.reactKind = 'hop';
        c.reactTimer = 1.5;
        this.triggerFrogHop(c);
        this.callbacks.onSfx('splash');
        break;
      case 'octopus': {
        c.reactKind = 'happy';
        c.reactTimer = 2.0;
        const chest = this.decorList.find((d) => d.typeId === 'treasure_chest');
        if (chest && Math.abs(c.x - chest.x) < 36) {
          this.decorActiveUntil.set(chest.uid, this.elapsed + 2.8);
          this.spawnParticle('sparkle', chest.x, FLOOR_Y - 2, 0, -12, '#fde047', 1.1);
          this.callbacks.onSfx('bloom');
        } else {
          this.spawnParticle('bubble', c.x, c.y - 6, 0, -15, '#fed7aa', 1.3);
        }
        break;
      }
      case 'cuttlefish': {
        c.reactKind = 'ink';
        c.reactTimer = 1.6;
        const away = c.x >= mx ? 1 : -1;
        c.vx = away * spec.baseSpeed * 1.8;
        c.facing = away;
        // Cute tiny dark-indigo pixel ink puff!
        for (let i = 0; i < 4; i++) {
          this.spawnParticle(
            'ink',
            c.x - away * 5 + (Math.random() - 0.5) * 4,
            c.y + (Math.random() - 0.5) * 3,
            -away * (6 + Math.random() * 6),
            (Math.random() - 0.5) * 4,
            '#312e81',
            1.4,
            2,
          );
        }
        this.callbacks.onSfx('bubble');
        break;
      }
      case 'crab': {
        const stone = this.decorList.find((d) => d.typeId === 'bubble_stone');
        if (stone && Math.abs(c.x - stone.x) < 28) {
          this.launchCrabBubbleRide(c);
        } else {
          c.reactKind = 'flare';
          c.reactTimer = 1.6;
          this.spawnParticle('bubble', c.x, c.y - 5, 0, -14, '#e0f7fa', 1.2);
          if (stone) {
            // Excitedly scuttles toward the bubble stone!
            c.targetX = stone.x;
            c.decisionTimer = 3.0;
          }
        }
        break;
      }
      case 'duckling':
        c.reactKind = 'happy';
        c.reactTimer = 1.6;
        c.targetX = Math.max(20, Math.min(POND_W - 20, mx));
        this.spawnParticle('note', c.x + c.facing * 5, c.y - 8, c.facing * 4, -13, '#fef08a', 1.1);
        this.callbacks.onSfx('quack');
        break;
      case 'turtle':
      case 'snail':
        c.reactKind = 'shy';
        c.reactTimer = 1.8;
        this.spawnParticle('bubble', c.x + c.facing * 3, c.y - 4, 0, -12, '#d1fae5', 1.0);
        break;
      case 'crayfish':
      case 'betta':
        c.reactKind = 'flare';
        c.reactTimer = 1.9;
        c.facing = mx >= c.x ? 1 : -1;
        this.spawnParticle('sparkle', c.x + c.facing * 6, c.y - 4, 0, -10, '#fda4af', 0.9);
        break;
      case 'cherry_shrimp':
      case 'strider':
      case 'loach': {
        c.reactKind = 'dart';
        c.reactTimer = 1.1;
        const awayDir = c.x >= mx ? 1 : -1;
        c.vx = awayDir * spec.baseSpeed * 2.4;
        c.facing = awayDir;
        c.targetX = Math.max(16, Math.min(POND_W - 16, c.x + awayDir * 44));
        if (c.speciesId === 'loach') {
          this.spawnParticle('sand', c.x, c.y + 2, -awayDir * 8, -8, '#b5a27d', 0.9);
          this.spawnParticle('sand', c.x + 2, c.y + 2, -awayDir * 5, -11, '#8c7a5b', 0.8);
        } else if (c.speciesId === 'strider') {
          this.spawnRipple(c.x, c.y + 1, 12, 0.6);
        }
        break;
      }
      case 'koi':
        c.reactKind = 'happy';
        c.reactTimer = 1.6;
        c.targetX = Math.max(22, Math.min(POND_W - 22, mx));
        c.targetY = Math.max(spec.minY * POND_H, Math.min(spec.maxY * POND_H, my));
        if (c.y < SURFACE_Y + 18 && Math.random() < 0.35) {
          c.hopVz = 38;
          this.spawnSplash(c.x, SURFACE_Y + 2, 4);
          this.callbacks.onSfx('splash');
        }
        this.spawnParticle('bubble', c.x + c.facing * 6, c.y - 2, 0, -16, '#e0f2fe', 1.2);
        break;
      default:
        c.reactKind = 'happy';
        c.reactTimer = 1.6;
        c.facing = mx >= c.x ? 1 : -1;
        if (c.speciesId === 'axolotl' || c.speciesId === 'goldfish') {
          c.targetX = Math.max(18, Math.min(POND_W - 18, mx));
          c.targetY = Math.max(spec.minY * POND_H, Math.min(spec.maxY * POND_H, my));
        }
        if (c.speciesId === 'jellyfish') {
          c.vy = -18;
          this.spawnParticle('sparkle', c.x, c.y - 5, 0, -8, '#e9d5ff', 1.0);
        } else {
          this.spawnParticle('bubble', c.x + c.facing * 4, c.y - 3, 0, -15, '#e0f7fa', 1.3);
        }
        break;
    }
  }

  private triggerFrogHop(c: LiveCreature) {
    if (this.lilyPads.length < 2) return;
    let nextIdx = Math.floor(Math.random() * this.lilyPads.length);
    if (nextIdx === c.perchPadIndex) {
      nextIdx = (nextIdx + 1) % this.lilyPads.length;
    }
    const nextPad = this.lilyPads[nextIdx];
    c.perchPadIndex = nextIdx;
    c.targetX = nextPad.x;
    c.targetY = nextPad.y - 2;
    c.hopVz = 56;
    c.facing = nextPad.x >= c.x ? 1 : -1;
    this.spawnRipple(c.x, c.y + 2, 16, 0.75);
    this.spawnSplash(c.x, c.y + 1, 4);

    // Notify all tadpoles immediately so they cheer and dart after the frog!
    for (const t of this.creatures) {
      if (t.speciesId === 'tadpole') {
        t.followFrogUid = c.uid;
        t.reactKind = 'happy';
        t.reactTimer = 1.3;
        this.spawnParticle('bubble', t.x, t.y - 2, 0, -14, '#e0f2fe', 0.9);
      }
    }
  }

  private reportHover(c: LiveCreature) {
    const spec = SPECIES_MAP[c.speciesId];
    let moodText = '悠闲惬意';
    if (c.reactKind === 'bubble_ride') moodText = '乘泡泡冲向水面！';
    else if (c.reactKind === 'bubble_fall') moodText = '飘落回池底～';
    else if (c.reactKind === 'puff') moodText = '气鼓鼓！';
    else if (c.reactKind === 'ink') moodText = '噗！喷了小墨团';
    else if (c.reactKind === 'shy') moodText = '害羞躲藏中';
    else if (c.reactKind === 'flare') moodText = '威风展示中';
    else if (c.reactKind === 'cozy') {
      if (c.speciesId === 'octopus') moodText = '窝在宝箱旁寻宝';
      else if (c.speciesId === 'cuttlefish') moodText = '在花瓶口躲猫猫';
      else moodText = '在心爱角落玩耍';
    } else if (c.speciesId === 'tadpole' && c.followFrogUid) {
      moodText = '紧紧跟着小青蛙';
    } else if (c.reactKind === 'happy') moodText = '开心互动中';
    else if (c.hunger < 30) moodText = '有点饿了';
    else if (c.affinity >= 80) moodText = '超级亲近你';

    this.callbacks.onHoverChange({
      uid: c.uid,
      name: c.name,
      speciesName: spec.name,
      affinity: Math.round(c.affinity),
      hunger: Math.round(c.hunger),
      moodText,
      screenX: c.x / POND_W,
      screenY: (c.y - c.hopZ) / POND_H,
    });
  }

  private spawnRipple(x: number, y: number, maxRadius: number, alpha: number) {
    if (this.ripples.length >= 18) this.ripples.shift();
    this.ripples.push({
      x,
      y,
      radius: 2,
      maxRadius,
      alpha,
      tint: PALETTES[this.resolvedTime].rippleTint,
    });
  }

  private spawnSplash(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle(
        'splash',
        x + (Math.random() - 0.5) * 4,
        y,
        (Math.random() - 0.5) * 24,
        -18 - Math.random() * 18,
        '#e0f7fa',
        0.55,
      );
    }
  }

  private spawnParticle(
    kind: PixelParticle['kind'],
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    maxLife: number,
    size = 1,
  ) {
    if (this.particles.length >= 60) this.particles.shift();
    this.particles.push({ kind, x, y, vx, vy, life: maxLife, maxLife, color, size });
  }

  public step(dt: number) {
    const safeDt = Math.min(dt, 0.06);
    this.elapsed += safeDt;

    if (this.timeSetting === 'auto' && Math.floor(this.elapsed) % 30 === 0) {
      this.resolvedTime = resolveTimeOfDay('auto');
    }

    for (const pad of this.lilyPads) {
      pad.lotusBloom += (pad.lotusTargetBloom - pad.lotusBloom) * Math.min(1, safeDt * 3.5);
    }

    // Continuous lively bubble column from placed bubble_stone ornaments!
    this.bubbleColumnTimer -= safeDt;
    if (this.bubbleColumnTimer <= 0) {
      this.bubbleColumnTimer = 0.24;
      for (const d of this.decorList) {
        if (d.typeId === 'bubble_stone') {
          const isSurge = (this.decorActiveUntil.get(d.uid) ?? 0) > this.elapsed;
          if (Math.random() < (isSurge ? 0.95 : 0.68)) {
            this.spawnParticle(
              Math.random() < 0.35 ? 'big_bubble' : 'bubble',
              d.x + (Math.random() - 0.5) * 7,
              FLOOR_Y + 2,
              (Math.random() - 0.5) * 3,
              isSurge ? -34 - Math.random() * 10 : -24 - Math.random() * 8,
              '#d7f8ff',
              4.2,
            );
          }
        }
      }
    }

    // Weather updates
    if (this.weather === 'rain') {
      if (this.raindrops.length < 28 && Math.random() < safeDt * 24) {
        this.raindrops.push({
          x: Math.random() * POND_W,
          y: -4,
          vy: 140 + Math.random() * 45,
          targetY: SURFACE_Y + Math.random() * 14,
        });
      }
      for (let i = this.raindrops.length - 1; i >= 0; i--) {
        const r = this.raindrops[i];
        r.y += r.vy * safeDt;
        r.x -= 18 * safeDt;
        if (r.y >= r.targetY) {
          if (Math.random() < 0.55) {
            this.spawnRipple(r.x, r.targetY, 7 + Math.random() * 4, 0.45);
          }
          this.raindrops.splice(i, 1);
        }
      }
    } else if (this.weather === 'petals') {
      if (Math.random() < safeDt * 3.2) {
        this.spawnParticle(
          'petal',
          Math.random() * POND_W,
          -2,
          -8 + Math.random() * 4,
          12 + Math.random() * 8,
          Math.random() > 0.4 ? '#fbcfe8' : '#f9a8d4',
          6.5,
        );
      }
    }

    if (this.resolvedTime === 'night') {
      for (const ff of this.fireflies) {
        ff.phase += safeDt * 2.6;
        ff.x += (ff.vx + Math.sin(ff.phase) * 5) * safeDt;
        ff.y += (ff.vy + Math.cos(ff.phase * 1.3) * 3) * safeDt;
        if (ff.x < 10) ff.vx = Math.abs(ff.vx) + 3;
        if (ff.x > POND_W - 10) ff.vx = -Math.abs(ff.vx) - 3;
        if (ff.y < 8) ff.vy = Math.abs(ff.vy) + 2;
        if (ff.y > SURFACE_Y - 4) ff.vy = -Math.abs(ff.vy) - 2;
      }
    }

    for (const dw of this.duckweeds) {
      dw.x += (dw.vx + Math.sin(this.elapsed * 0.6 + dw.y) * 1.2) * safeDt;
      dw.vx *= 0.94;
      if (dw.x < 8) dw.x = POND_W - 10;
      if (dw.x > POND_W - 8) dw.x = 10;
    }

    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      f.life -= safeDt;
      f.wigglePhase += safeDt * 9;
      if (f.type === 'floating') {
        f.x += Math.sin(f.wigglePhase * 0.2) * 2 * safeDt + f.vx * safeDt;
        f.vx *= 0.95;
      } else if (f.type === 'sinking') {
        f.x += Math.sin(f.wigglePhase * 0.35) * 4 * safeDt;
        if (f.y < FLOOR_Y + 8) {
          f.y += f.vy * safeDt;
        }
      } else {
        f.x += Math.sin(f.wigglePhase) * 8 * safeDt;
        if (f.y < FLOOR_Y - 12) {
          f.y += f.vy * safeDt;
        }
      }
      f.x = Math.max(10, Math.min(POND_W - 10, f.x));
      if (f.eaten || f.life <= 0) {
        this.foods.splice(i, 1);
      }
    }

    for (const c of this.creatures) {
      this.updateCreature(c, safeDt);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += 16 * safeDt;
      r.alpha -= 0.72 * safeDt;
      if (r.alpha <= 0 || r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (p.kind === 'splash') {
        p.vy += 85 * safeDt;
      } else if (p.kind === 'bubble' || p.kind === 'big_bubble') {
        p.x += Math.sin(this.elapsed * 7 + p.y * 0.2) * 4 * safeDt;
        if (p.y < SURFACE_Y) {
          if (p.kind === 'big_bubble' && Math.random() < 0.45) {
            this.spawnRipple(p.x, SURFACE_Y + 1, 7, 0.35);
          }
          p.life = 0;
        }
      } else if (p.kind === 'ink') {
        p.vx *= 0.94;
        p.vy *= 0.94;
      } else if (p.kind === 'petal') {
        p.x += Math.sin(this.elapsed * 2 + p.y * 0.08) * 6 * safeDt;
        if (p.y >= SURFACE_Y + 4) {
          p.vy = 0;
          p.vx = -2;
        }
      }
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private findFavoriteDecor(c: LiveCreature): PlacedDecor | null {
    const spec = SPECIES_MAP[c.speciesId];
    if (!spec.favoriteDecor || spec.favoriteDecor.length === 0) return null;
    const matches = this.decorList.filter((d) => spec.favoriteDecor!.includes(d.typeId));
    if (matches.length === 0) return null;
    // Prefer the primary favorite decor type first, then nearest
    const primary = matches.filter((d) => d.typeId === spec.favoriteDecor![0]);
    const pool = primary.length > 0 ? primary : matches;
    let best = pool[0];
    let bestDist = Math.abs(c.x - best.x);
    for (const item of pool) {
      const d = Math.abs(c.x - item.x);
      if (d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }

  private updateCreature(c: LiveCreature, dt: number) {
    const spec = SPECIES_MAP[c.speciesId];
    c.phase += dt * (c.reactTimer > 0 ? 1.6 : 1);
    c.hunger = Math.max(10, c.hunger - dt * 0.22);

    if (c.hoverCooldown > 0) {
      c.hoverCooldown -= dt;
    }

    // === SPECIAL BEHAVIOR 1: Crab riding the rising bubble column to the water surface! ===
    if (c.speciesId === 'crab') {
      if (c.reactKind === 'bubble_ride') {
        const stone = this.decorList.find((d) => d.typeId === 'bubble_stone');
        const colX = stone ? stone.x : c.x;
        c.x += (colX + Math.sin(this.elapsed * 4.5 + c.phase) * 5 - c.x) * Math.min(1, dt * 4);
        c.y -= 34 * dt;
        if (Math.random() < dt * 9) {
          this.spawnParticle('bubble', c.x + (Math.random() - 0.5) * 8, c.y + 4, 0, -18, '#e0f7fa', 1.4);
        }
        // Reached the water surface! Pop bubble & parachute gently down!
        if (c.y <= SURFACE_Y + 6) {
          c.y = SURFACE_Y + 6;
          c.reactKind = 'bubble_fall';
          c.reactTimer = 7.5;
          this.spawnRipple(c.x, SURFACE_Y + 2, 16, 0.78);
          this.spawnSplash(c.x, SURFACE_Y + 2, 5);
          this.callbacks.onSfx('splash');
        }
        return;
      }
      if (c.reactKind === 'bubble_fall') {
        // Gentle fluttering glide back down to the sandy pond bed
        c.x += Math.sin(this.elapsed * 3.8 + c.phase) * 18 * dt;
        c.x = Math.max(16, Math.min(POND_W - 16, c.x));
        c.y += 18 * dt;
        if (c.y >= FLOOR_Y + 7) {
          c.y = FLOOR_Y + 7;
          c.reactKind = 'none';
          c.reactTimer = 0;
          c.decisionTimer = 3.2 + Math.random() * 2.8;
          // Scuttle aside briefly before lining up for another bubble ride!
          c.targetX = Math.max(24, Math.min(POND_W - 24, c.x + (c.x < POND_W / 2 ? 32 : -32)));
          this.spawnParticle('sand', c.x, c.y + 2, -6, -7, '#b5a27d', 0.8);
          this.spawnParticle('sand', c.x + 2, c.y + 2, 6, -7, '#8c7a5b', 0.8);
        }
        return;
      }
    }

    if (c.reactTimer > 0) {
      c.reactTimer -= dt;
      if (c.reactTimer <= 0) {
        c.reactKind = 'none';
      }
    }

    // Vertical hop physics (frog leaping or koi jumping)
    if (c.hopZ > 0 || c.hopVz !== 0) {
      c.hopZ += c.hopVz * dt;
      c.hopVz -= 150 * dt;
      if (c.hopZ <= 0) {
        c.hopZ = 0;
        c.hopVz = 0;
        this.spawnRipple(c.x, Math.max(SURFACE_Y, c.y + 1), 13, 0.6);
        this.spawnSplash(c.x, Math.max(SURFACE_Y, c.y), 3);
      }
    }

    // Frog stays perched on its lily pad unless hopping
    if (c.speciesId === 'frog') {
      const pad = this.lilyPads[c.perchPadIndex] ?? this.lilyPads[0];
      if (c.hopZ > 0) {
        c.x += (c.targetX - c.x) * Math.min(1, dt * 5.2);
        c.y += (c.targetY - c.y) * Math.min(1, dt * 5.2);
      } else if (pad) {
        const bob = Math.sin(this.elapsed * 1.8 + pad.bobPhase) * 0.6;
        c.x += (pad.x - c.x) * Math.min(1, dt * 6);
        c.y = pad.y - 2 + bob;
        const treat = this.foods.find(
          (f) =>
            !f.eaten &&
            spec.acceptedFoods.includes(f.type) &&
            Math.hypot(f.x - c.x, f.y - c.y) < 60,
        );
        if (treat && c.decisionTimer <= 0) {
          treat.eaten = true;
          this.onEatFood(c, treat);
          c.decisionTimer = 1.6;
        }
        c.decisionTimer -= dt;
        if (c.decisionTimer <= 0) {
          c.decisionTimer = 5.5 + Math.random() * 6.5;
          if (Math.random() < 0.48) {
            this.triggerFrogHop(c);
          } else {
            c.facing = Math.random() > 0.5 ? 1 : -1;
          }
        }
      }
      return;
    }

    // Shy turtles/snails pause briefly
    if (c.reactKind === 'shy') {
      c.vx *= 0.9;
      c.vy *= 0.9;
      return;
    }

    // Check for nearby appealing food
    let targetFood: FoodPellet | null = null;
    let bestFoodDist = 115;
    for (const f of this.foods) {
      if (f.eaten) continue;
      if (!spec.acceptedFoods.includes(f.type)) continue;
      const d = Math.hypot(f.x - c.x, f.y - c.y);
      const bonus = f.type === spec.favoriteFood ? 25 : 0;
      if (d - bonus < bestFoodDist) {
        bestFoodDist = d - bonus;
        targetFood = f;
      }
    }

    const minY = spec.minY * POND_H;
    const maxY = spec.maxY * POND_H;
    let isChasingFrog = false;

    if (targetFood) {
      c.targetX = targetFood.x;
      c.targetY = Math.max(minY - 6, Math.min(maxY + 6, targetFood.y));
      if (Math.hypot(targetFood.x - c.x, targetFood.y - c.y) < spec.hitboxRadius + 3) {
        targetFood.eaten = true;
        this.onEatFood(c, targetFood);
      }
    } else if (c.speciesId === 'tadpole') {
      // === SPECIAL BEHAVIOR 2: Tadpoles faithfully follow the Pond Frog wherever it leaps! ===
      const frogs = this.creatures.filter((other) => other.speciesId === 'frog');
      if (frogs.length > 0) {
        let frog = frogs.find((f) => f.uid === c.followFrogUid) ?? frogs[0];
        // Pick nearest frog if multiple exist and current isn't hopping
        if (!c.followFrogUid) {
          c.followFrogUid = frog.uid;
        }
        const frogGoalX = frog.hopZ > 0 ? frog.targetX : frog.x;
        // Orbit playfully right under the frog's lily pad!
        const orbitAngle = this.elapsed * 2.1 + c.variant * 2.1 + c.phase * 0.25;
        c.targetX = Math.max(16, Math.min(POND_W - 16, frogGoalX + Math.cos(orbitAngle) * 16));
        c.targetY = Math.max(
          SURFACE_Y + 10,
          Math.min(SURFACE_Y + 34, SURFACE_Y + 18 + Math.sin(orbitAngle * 1.3) * 8),
        );
        isChasingFrog = Math.hypot(c.x - frogGoalX, c.y - (SURFACE_Y + 18)) > 26;
      } else {
        c.followFrogUid = null;
        if (this.pointerInside && this.pointerY > SURFACE_Y) {
          c.targetX = this.pointerX + Math.sin(c.phase) * 14;
          c.targetY = Math.max(minY, Math.min(maxY, this.pointerY + Math.cos(c.phase) * 10));
        } else {
          c.decisionTimer -= dt;
          if (c.decisionTimer <= 0 || Math.hypot(c.targetX - c.x, c.targetY - c.y) < 8) {
            c.decisionTimer = 2.0 + Math.random() * 3.0;
            c.targetX = 18 + Math.random() * (POND_W - 36);
            c.targetY = minY + Math.random() * (maxY - minY);
          }
        }
      }
    } else {
      // === SPECIAL BEHAVIOR 3: Habitat & Ornament Matching! ===
      c.decisionTimer -= dt;
      const favDecor = this.findFavoriteDecor(c);

      // Crab automatically enters the bubble column when near the bubble stone!
      if (
        c.speciesId === 'crab' &&
        favDecor &&
        favDecor.typeId === 'bubble_stone' &&
        Math.abs(c.x - favDecor.x) < 10 &&
        c.decisionTimer <= 0.6
      ) {
        this.launchCrabBubbleRide(c);
        return;
      }

      // Octopus playfully pops open the treasure chest when cozy near it!
      if (
        c.speciesId === 'octopus' &&
        favDecor &&
        favDecor.typeId === 'treasure_chest' &&
        Math.abs(c.x - favDecor.x) < 16
      ) {
        if (c.reactKind === 'none') {
          c.reactKind = 'cozy';
          c.reactTimer = 2.5;
        }
        const activeUntil = this.decorActiveUntil.get(favDecor.uid) ?? 0;
        if (activeUntil < this.elapsed && Math.random() < dt * 0.28) {
          this.decorActiveUntil.set(favDecor.uid, this.elapsed + 2.6);
          this.spawnParticle('sparkle', favDecor.x, FLOOR_Y - 1, (Math.random() - 0.5) * 10, -12, '#fde047', 1.1);
          this.spawnParticle('bubble', favDecor.x + 2, FLOOR_Y - 2, 0, -18, '#e0f2fe', 1.6);
        }
      }

      // Cuttlefish gets cozy peeking outside the ceramic vase mouth!
      if (
        c.speciesId === 'cuttlefish' &&
        favDecor &&
        favDecor.typeId === 'ceramic_vase' &&
        Math.abs(c.x - (favDecor.x + 12)) < 18 &&
        c.reactKind === 'none'
      ) {
        c.reactKind = 'cozy';
        c.reactTimer = 2.2;
      }

      if (c.decisionTimer <= 0 || Math.hypot(c.targetX - c.x, c.targetY - c.y) < 8) {
        c.decisionTimer = 2.4 + Math.random() * 3.8;

        // High affinity bias toward matching ornament/plant (75% for strong habitat pairs!)
        const habitatBias =
          c.speciesId === 'octopus' ||
          c.speciesId === 'cuttlefish' ||
          c.speciesId === 'crab'
            ? 0.78
            : 0.58;

        if (favDecor && Math.random() < habitatBias) {
          const dy = this.getDecorY(favDecor);
          if (c.speciesId === 'octopus' && favDecor.typeId === 'treasure_chest') {
            c.targetX = Math.max(20, Math.min(POND_W - 20, favDecor.x + (Math.random() - 0.5) * 14));
            c.targetY = dy - 9 - Math.random() * 6;
          } else if (c.speciesId === 'cuttlefish' && favDecor.typeId === 'ceramic_vase') {
            c.targetX = Math.max(20, Math.min(POND_W - 20, favDecor.x + 10 + Math.random() * 14));
            c.targetY = dy - 10 - Math.random() * 14;
          } else if (c.speciesId === 'crab' && favDecor.typeId === 'bubble_stone') {
            c.targetX = favDecor.x;
            c.targetY = FLOOR_Y + 7;
          } else if (favDecor.typeId === 'coral_reef') {
            c.targetX = Math.max(20, Math.min(POND_W - 20, favDecor.x + (Math.random() - 0.5) * 44));
            c.targetY = Math.max(minY, Math.min(maxY, dy - 14 - Math.random() * 24));
          } else if (favDecor.typeId === 'lotus_lantern') {
            c.targetX = Math.max(20, Math.min(POND_W - 20, favDecor.x + (Math.random() - 0.5) * 38));
            c.targetY = Math.max(minY, Math.min(maxY, SURFACE_Y + 14 + Math.random() * 26));
          } else {
            c.targetX = Math.max(20, Math.min(POND_W - 20, favDecor.x + (Math.random() - 0.5) * 28));
            c.targetY = Math.max(minY, Math.min(maxY, dy - 6 - Math.random() * 16));
          }
        } else {
          c.targetX = 18 + Math.random() * (POND_W - 36);
          c.targetY = minY + Math.random() * (maxY - minY);
        }
      }
    }

    const dx = c.targetX - c.x;
    const dy = c.targetY - c.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speedMult = targetFood
      ? 1.55
      : isChasingFrog
        ? 1.85
        : c.reactKind === 'dart' || c.reactKind === 'ink'
          ? 1.8
          : c.reactKind === 'puff'
            ? 0.35
            : 1;
    const desiredSpeed = spec.baseSpeed * speedMult;

    if (c.speciesId === 'jellyfish') {
      const pulseBoost = Math.max(0, Math.sin(c.phase * 3.5));
      c.vx += ((dx / dist) * desiredSpeed * 0.6 - c.vx) * Math.min(1, dt * 2.2);
      c.vy += ((dy / dist) * desiredSpeed - pulseBoost * 10 - c.vy) * Math.min(1, dt * 2.4);
    } else {
      c.vx += ((dx / dist) * desiredSpeed - c.vx) * Math.min(1, dt * 3.2);
      c.vy += ((dy / dist) * desiredSpeed * 0.72 - c.vy) * Math.min(1, dt * 3.2);
    }

    c.x += c.vx * dt;
    c.y += c.vy * dt;

    if (c.x < 12) {
      c.x = 12;
      c.vx = Math.abs(c.vx);
    } else if (c.x > POND_W - 12) {
      c.x = POND_W - 12;
      c.vx = -Math.abs(c.vx);
    }
    const clampMinY = targetFood || isChasingFrog ? Math.max(SURFACE_Y - 2, minY - 12) : minY;
    const clampMaxY = targetFood ? Math.min(POND_H - 10, maxY + 10) : maxY;
    if (c.y < clampMinY) {
      c.y = clampMinY;
      c.vy = Math.abs(c.vy) * 0.4;
    } else if (c.y > clampMaxY) {
      c.y = clampMaxY;
      c.vy = -Math.abs(c.vy) * 0.4;
    }

    if (Math.abs(c.vx) > 1.2) {
      c.facing = c.vx >= 0 ? 1 : -1;
    }

    if ((c.speciesId === 'duckling' || c.speciesId === 'strider') && Math.random() < dt * 1.6) {
      this.spawnRipple(c.x - c.facing * 5, c.y + 2, 7, 0.32);
    }
  }

  private onEatFood(c: LiveCreature, food: FoodPellet) {
    const spec = SPECIES_MAP[c.speciesId];
    const isFav = food.type === spec.favoriteFood;
    c.hunger = Math.min(100, c.hunger + (isFav ? 32 : 20));
    c.affinity = Math.min(100, c.affinity + (isFav ? 6 : 3));
    c.reactKind = 'happy';
    c.reactTimer = 1.4;
    this.callbacks.onCreatureStatsChange(c.uid, c.affinity, c.hunger);
    this.spawnParticle('heart', c.x, c.y - 7, 0, -14, isFav ? '#fb7185' : '#fda4af', 1.2);
    this.spawnParticle('bubble', c.x + c.facing * 4, c.y - 2, 0, -16, '#e0f2fe', 1.2);
    this.callbacks.onSfx('chime');
  }

  public render(ctx: CanvasRenderingContext2D) {
    const pal = PALETTES[this.resolvedTime];
    ctx.imageSmoothingEnabled = false;

    // 1. Sky & Upper Bank
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, POND_W, 20);
    ctx.fillStyle = pal.skyBottom;
    ctx.fillRect(0, 20, POND_W, SURFACE_Y - 20);

    ctx.fillStyle = pal.skyTop;
    for (let x = 0; x < POND_W; x += 4) {
      ctx.fillRect(x, 20, 2, 1);
      ctx.fillRect(x + 2, 19, 2, 1);
    }

    if (this.resolvedTime === 'night') {
      for (const s of this.stars) {
        if (Math.sin(this.elapsed * 2.2 + s.phase) > -0.2) {
          ctx.fillStyle = 'rgba(226, 240, 255, 0.78)';
          ctx.fillRect(s.x, s.y, 1, 1);
        }
      }
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(236, 9, 7, 7);
      ctx.fillRect(237, 8, 5, 9);
      ctx.fillStyle = pal.skyTop;
      ctx.fillRect(239, 9, 5, 6);
    } else if (this.resolvedTime === 'dawn' || this.resolvedTime === 'dusk') {
      ctx.fillStyle = this.resolvedTime === 'dawn' ? '#fef08a' : '#fdba74';
      ctx.fillRect(228, 18, 12, 10);
      ctx.fillRect(230, 16, 8, 14);
    }

    ctx.fillStyle = pal.bankFar;
    ctx.fillRect(0, 29, POND_W, 11);
    for (let x = 0; x < POND_W; x += 12) {
      const h = 3 + ((x * 7) % 5);
      ctx.fillRect(x, 29 - h, 10, h);
    }
    ctx.fillStyle = pal.bankNear;
    ctx.fillRect(0, 35, POND_W, 9);

    this.drawShoreReeds(ctx, 14, 41, 20, pal.bankNear);
    this.drawShoreReeds(ctx, 21, 42, 15, '#2b6147');
    this.drawShoreReeds(ctx, 270, 41, 19, pal.bankNear);
    this.drawShoreReeds(ctx, 276, 42, 14, '#2b6147');

    // 2. Layered Pond Water Depth
    ctx.fillStyle = pal.waterTop;
    ctx.fillRect(0, SURFACE_Y - 2, POND_W, 38);
    ctx.fillStyle = pal.waterMid;
    ctx.fillRect(0, SURFACE_Y + 36, POND_W, 42);
    ctx.fillStyle = pal.waterDeep;
    ctx.fillRect(0, SURFACE_Y + 78, POND_W, POND_H - (SURFACE_Y + 78));

    ctx.fillStyle = pal.waterTop;
    for (let x = 0; x < POND_W; x += 4) {
      ctx.fillRect(x, SURFACE_Y + 36, 2, 1);
    }
    ctx.fillStyle = pal.waterMid;
    for (let x = 2; x < POND_W; x += 4) {
      ctx.fillRect(x, SURFACE_Y + 78, 2, 1);
    }

    // Animated caustic light shafts
    ctx.fillStyle = pal.caustic;
    for (let i = 0; i < 4; i++) {
      const base = 34 + i * 68 + Math.sin(this.elapsed * 0.45 + i * 1.7) * 10;
      for (let row = 0; row < 82; row += 2) {
        const rx = Math.round(base - row * 0.25);
        const rw = 10 + Math.round(row * 0.14);
        ctx.fillRect(rx, SURFACE_Y + 4 + row, rw, 2);
      }
    }

    ctx.fillStyle = pal.surfaceLine;
    ctx.fillRect(0, SURFACE_Y - 2, POND_W, 1);
    for (let x = 4; x < POND_W; x += 22) {
      const shimmer = Math.round(Math.sin(this.elapsed * 2 + x * 0.15) * 3);
      ctx.fillRect(x + shimmer, SURFACE_Y, 8, 1);
    }

    // 3. Pond Floor Sand & Pebbles
    ctx.fillStyle = pal.sandTop;
    ctx.fillRect(0, FLOOR_Y + 2, POND_W, 12);
    ctx.fillStyle = pal.sandBottom;
    ctx.fillRect(0, FLOOR_Y + 14, POND_W, POND_H - (FLOOR_Y + 14));
    ctx.fillStyle = pal.sandBottom;
    for (let x = 0; x < POND_W; x += 6) {
      ctx.fillRect(x, FLOOR_Y + 4 + (x % 3) * 2, 2, 1);
    }
    ctx.fillStyle = pal.sandTop;
    for (let x = 3; x < POND_W; x += 8) {
      ctx.fillRect(x, FLOOR_Y + 15 + (x % 4), 2, 1);
    }

    for (const w of this.weeds) {
      this.drawWeed(ctx, w);
    }

    for (const p of this.pebbles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillRect(p.x + 2, p.y - 1, p.w - 4, 1);
      ctx.fillStyle = p.hi;
      ctx.fillRect(p.x + 2, p.y, Math.max(3, p.w - 6), 2);
    }

    // 4. Placed Bottom Plants & Ornaments (behind creatures so fish weave gracefully across them)
    for (const decor of this.decorList) {
      const def = DECOR_MAP[decor.typeId];
      if (def.placement !== 'bottom') continue;
      const isActive = (this.decorActiveUntil.get(decor.uid) ?? 0) > this.elapsed;
      drawDecorSprite({
        ctx,
        typeId: decor.typeId,
        x: decor.x,
        y: this.getDecorY(decor),
        elapsed: this.elapsed,
        isActive,
        isSelected:
          this.draggingDecorUid === decor.uid || this.hoveredDecorUid === decor.uid,
        timeOfDay: this.resolvedTime,
      });
    }

    // 5. Duckweed specks on water surface
    ctx.fillStyle = this.resolvedTime === 'night' ? '#2c6950' : '#6cc270';
    for (const dw of this.duckweeds) {
      ctx.fillRect(Math.round(dw.x), Math.round(dw.y), dw.size + 1, 1);
    }

    // 6. Water Surface Ripples
    for (const r of this.ripples) {
      this.drawPixelEllipseOutline(
        ctx,
        Math.round(r.x),
        Math.round(r.y),
        Math.round(r.radius),
        Math.max(2, Math.round(r.radius * 0.34)),
        r.tint,
        Math.max(0, r.alpha),
      );
    }

    // 7. Lily Pads & Surface Ornaments (Floating Lotus Lanterns)
    for (const pad of this.lilyPads) {
      this.drawLilyPad(ctx, pad);
    }

    for (const decor of this.decorList) {
      const def = DECOR_MAP[decor.typeId];
      if (def.placement !== 'surface') continue;
      const isActive = (this.decorActiveUntil.get(decor.uid) ?? 0) > this.elapsed;
      drawDecorSprite({
        ctx,
        typeId: decor.typeId,
        x: decor.x,
        y: this.getDecorY(decor),
        elapsed: this.elapsed,
        isActive,
        isSelected:
          this.draggingDecorUid === decor.uid || this.hoveredDecorUid === decor.uid,
        timeOfDay: this.resolvedTime,
      });
    }

    // 8. Food Pellets
    for (const f of this.foods) {
      const fx = Math.round(f.x);
      const fy = Math.round(f.y);
      if (f.type === 'floating') {
        ctx.fillStyle = '#d97706';
        ctx.fillRect(fx - 1, fy - 1, 3, 2);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(fx - 1, fy - 1, 2, 1);
      } else if (f.type === 'sinking') {
        ctx.fillStyle = '#4d7c0f';
        ctx.fillRect(fx - 2, fy, 4, 2);
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(fx - 1, fy, 2, 1);
      } else {
        const wig = Math.round(Math.sin(f.wigglePhase));
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(fx - 2, fy, 2, 1);
        ctx.fillRect(fx, fy + wig, 2, 1);
        ctx.fillStyle = '#fda4af';
        ctx.fillRect(fx + 1, fy + wig, 1, 1);
      }
    }

    // 9. Creatures sorted by Y depth
    const sorted = [...this.creatures].sort((a, b) => a.y - b.y);
    for (const c of sorted) {
      if (
        c.y > FLOOR_Y - 26 &&
        c.speciesId !== 'jellyfish' &&
        c.reactKind !== 'bubble_ride' &&
        c.reactKind !== 'bubble_fall'
      ) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(Math.round(c.x - 4), Math.round(Math.min(POND_H - 6, c.y + 4)), 8, 2);
      }
      drawCreatureSprite({
        ctx,
        speciesId: c.speciesId,
        x: c.x,
        y: c.y,
        facing: c.facing,
        phase: c.phase,
        variant: c.variant,
        reactKind: c.reactKind,
        reactTimer: c.reactTimer,
        hopZ: c.hopZ,
        timeOfDay: this.resolvedTime,
      });
    }

    // 10. Pixel Particles
    for (const p of this.particles) {
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      if (p.kind === 'heart') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - 2, py - 1, 2, 2);
        ctx.fillRect(px + 1, py - 1, 2, 2);
        ctx.fillRect(px - 1, py, 3, 2);
        ctx.fillRect(px, py + 2, 1, 1);
      } else if (p.kind === 'bubble') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);
      } else if (p.kind === 'big_bubble') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.fillRect(px - 1, py - 1, 4, 4);
        ctx.fillStyle = p.color;
        ctx.fillRect(px - 1, py - 2, 4, 1);
        ctx.fillRect(px - 1, py + 2, 4, 1);
        ctx.fillRect(px - 2, py - 1, 1, 3);
        ctx.fillRect(px + 2, py - 1, 1, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 1, 1);
      } else if (p.kind === 'ink') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(px, py, 2, 2);
      } else if (p.kind === 'note') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - 3, 1, 4);
        ctx.fillRect(px + 1, py - 3, 2, 1);
        ctx.fillRect(px - 1, py, 2, 2);
      } else if (p.kind === 'petal') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, 2, 1);
        ctx.fillRect(px + 1, py + 1, 1, 1);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    }

    // 11. Pixel Raindrops
    if (this.weather === 'rain') {
      ctx.fillStyle = 'rgba(210, 240, 255, 0.55)';
      for (const r of this.raindrops) {
        const rx = Math.round(r.x);
        const ry = Math.round(r.y);
        ctx.fillRect(rx, ry, 1, 3);
        ctx.fillRect(rx - 1, ry + 3, 1, 2);
      }
    }

    // 12. Night Fireflies
    if (this.resolvedTime === 'night') {
      for (const ff of this.fireflies) {
        const glow = 0.45 + 0.55 * Math.sin(ff.phase * 2.2);
        const fx = Math.round(ff.x);
        const fy = Math.round(ff.y);
        ctx.fillStyle = `rgba(250, 240, 137, ${(glow * 0.25).toFixed(2)})`;
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
        ctx.fillStyle = `rgba(254, 249, 195, ${glow.toFixed(2)})`;
        ctx.fillRect(fx, fy, 1, 1);
      }
    }
  }

  private drawShoreReeds(
    ctx: CanvasRenderingContext2D,
    baseX: number,
    baseY: number,
    height: number,
    color: string,
  ) {
    ctx.fillStyle = color;
    for (let i = 0; i < height; i += 2) {
      const sway = Math.round(Math.sin(this.elapsed * 1.4 + baseX * 0.1 + i * 0.12) * (i / 10));
      ctx.fillRect(baseX + sway, baseY - i, 1, 2);
    }
    if (height >= 18) {
      const tipSway = Math.round(Math.sin(this.elapsed * 1.4 + baseX * 0.1 + 1.5) * 1.5);
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(baseX + tipSway - 1, baseY - height + 2, 3, 5);
    }
  }

  private drawWeed(ctx: CanvasRenderingContext2D, w: WeedStrand) {
    const isNight = this.resolvedTime === 'night';
    for (let seg = 0; seg < w.height; seg += 2) {
      const sway = Math.round(Math.sin(this.elapsed * 1.7 + w.phase + seg * 0.14) * (seg / 11));
      const x = Math.round(w.x + sway);
      const y = Math.round(w.baseY - seg);
      ctx.fillStyle =
        seg > w.height - 8
          ? isNight
            ? '#285e4d'
            : w.tipColor
          : isNight
            ? '#153b31'
            : w.color;
      ctx.fillRect(x, y, 2, 2);
      if (seg % 8 === 0 && seg > 4) {
        ctx.fillRect(x + (seg % 16 === 0 ? -2 : 2), y, 2, 1);
      }
    }
  }

  private drawLilyPad(ctx: CanvasRenderingContext2D, pad: LilyPad) {
    const bob = Math.round(Math.sin(this.elapsed * 1.8 + pad.bobPhase) * 0.6);
    const cx = Math.round(pad.x);
    const cy = Math.round(pad.y + bob);
    const isNight = this.resolvedTime === 'night';
    const padColor = isNight ? '#1d543e' : '#3d8f52';
    const padHi = isNight ? '#2d7556' : '#65b867';
    const shadow = 'rgba(0, 0, 0, 0.22)';

    ctx.fillStyle = shadow;
    ctx.fillRect(cx - pad.rx + 2, cy + 2, pad.rx * 2 - 4, 2);

    ctx.fillStyle = padColor;
    ctx.fillRect(cx - pad.rx + 2, cy - 2, pad.rx * 2 - 4, 5);
    ctx.fillRect(cx - pad.rx, cy - 1, pad.rx * 2, 3);
    ctx.fillStyle = padHi;
    ctx.fillRect(cx - pad.rx + 4, cy - 1, pad.rx - 2, 1);

    ctx.fillStyle = PALETTES[this.resolvedTime].waterTop;
    ctx.fillRect(cx + Math.round(pad.rx * 0.45), cy, 3, 2);

    if (pad.hasLotus) {
      const bloom = pad.lotusBloom;
      const petalOuter = isNight ? '#c08497' : '#f472b6';
      const petalInner = isNight ? '#e9b8c8' : '#fbcfe8';
      const center = '#fde047';

      if (bloom > 0.55) {
        ctx.fillStyle = petalOuter;
        ctx.fillRect(cx - 5, cy - 4, 10, 3);
        ctx.fillRect(cx - 4, cy - 6, 8, 2);
        ctx.fillStyle = petalInner;
        ctx.fillRect(cx - 3, cy - 5, 6, 3);
        ctx.fillRect(cx - 1, cy - 7, 2, 2);
        ctx.fillStyle = center;
        ctx.fillRect(cx - 1, cy - 4, 2, 2);
      } else {
        ctx.fillStyle = petalOuter;
        ctx.fillRect(cx - 2, cy - 5, 4, 4);
        ctx.fillStyle = petalInner;
        ctx.fillRect(cx - 1, cy - 6, 2, 3);
      }
    }
  }

  private drawPixelEllipseOutline(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: string,
    alpha: number,
  ) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const steps = Math.max(12, rx * 3);
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const px = Math.round(cx + Math.cos(angle) * rx);
      const py = Math.round(cy + Math.sin(angle) * ry);
      ctx.fillRect(px, py, 1, 1);
    }
    ctx.restore();
  }
}
