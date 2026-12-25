import { SPECIES_MAP } from '../data/species';
import type { AdoptedCreature, ResolvedTimeOfDay, TimeOfDay } from '../types/pond';
import { drawCreatureSprite } from './pixelSprites';
import { resolveTimeOfDay } from './pondEngine';

export const BUBBLE_RES = 64;

export interface BubbleCameoInfo {
  uid: string;
  name: string;
  speciesName: string;
  actionText: string;
}

interface AmbientBubble {
  x: number;
  y: number;
  vy: number;
  size: number;
}

interface LensParticle {
  kind: 'bubble' | 'heart' | 'sparkle' | 'ink' | 'splash' | 'note' | 'qmark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ActiveCameo {
  creature: AdoptedCreature;
  elapsed: number;
  duration: number;
  dir: 1 | -1;
  sfxPlayed: boolean;
  actionText: string;
}

const LENS_PALETTES: Record<
  ResolvedTimeOfDay,
  { top: string; mid: string; deep: string; caustic: string; rim: string }
> = {
  dawn: {
    top: '#4e9694',
    mid: '#2d6b73',
    deep: '#19434f',
    caustic: 'rgba(254, 232, 186, 0.16)',
    rim: '#fcecd2',
  },
  day: {
    top: '#3da0a3',
    mid: '#24727d',
    deep: '#144957',
    caustic: 'rgba(218, 255, 250, 0.17)',
    rim: '#dcfaf6',
  },
  dusk: {
    top: '#4a6b7d',
    mid: '#2c495e',
    deep: '#172b3b',
    caustic: 'rgba(248, 188, 150, 0.13)',
    rim: '#f5ccb8',
  },
  night: {
    top: '#1b3e54',
    mid: '#112a3d',
    deep: '#081726',
    caustic: 'rgba(170, 220, 255, 0.11)',
    rim: '#9ad0eb',
  },
};

function getCameoMeta(creature: AdoptedCreature): { duration: number; actionText: string } {
  switch (creature.speciesId) {
    case 'duckling':
      return { duration: 4.4, actionText: '怼镜头呆萌好奇地看你' };
    case 'crab':
      return { duration: 4.2, actionText: '从底部探头挥挥小钳子' };
    case 'tadpole':
      return { duration: 2.0, actionText: '嗖地一下飞快游过镜头' };
    case 'frog':
      return { duration: 2.8, actionText: '扑通一声跃过潜水镜！' };
    case 'snail':
      return { duration: 6.4, actionText: '贴着玻璃慢悠悠爬过' };
    case 'pufferfish':
      return { duration: 4.2, actionText: '吓一跳鼓成刺球气球！' };
    case 'octopus':
      return { duration: 4.5, actionText: '触手扒着玻璃好奇张望' };
    case 'axolotl':
      return { duration: 4.4, actionText: '贴近镜头微笑挥挥小手' };
    case 'cuttlefish':
      return { duration: 3.8, actionText: '闪彩停驻后噗地喷小墨团' };
    case 'jellyfish':
      return { duration: 4.6, actionText: '像月亮一样轻柔浮过' };
    case 'turtle':
      return { duration: 4.8, actionText: '探头打量一眼又害羞缩壳' };
    case 'betta':
      return { duration: 4.2, actionText: '在镜头前华丽展开半月尾' };
    case 'koi':
      return { duration: 4.0, actionText: '优雅摆尾划过水镜' };
    case 'goldfish':
      return { duration: 4.0, actionText: '游到镜前吐出一串泡泡' };
    case 'neon_tetra':
      return { duration: 2.6, actionText: '闪着电光蓝灵巧穿梭' };
    case 'seahorse':
      return { duration: 4.4, actionText: '直立摇摆好奇地绕圈' };
    case 'damselfly':
      return { duration: 2.8, actionText: '贴着镜顶水光轻盈掠过' };
    case 'strider':
      return { duration: 2.6, actionText: '踩着水面滑过涟漪' };
    case 'crayfish':
      return { duration: 4.2, actionText: '在镜底横行高举双钳' };
    case 'cherry_shrimp':
      return { duration: 3.2, actionText: '弹着小尾巴欢快跳过去' };
    case 'loach':
      return { duration: 3.0, actionText: '扭动长身灵巧钻过镜底' };
  }
}

export class BubbleLensEngine {
  private creatures: AdoptedCreature[] = [];
  private activeCameo: ActiveCameo | null = null;
  private lastCameoUid: string | null = null;
  private cooldown = 0.7;
  private elapsed = 0;
  private timeSetting: TimeOfDay = 'auto';
  private resolvedTime: ResolvedTimeOfDay = 'day';
  private ambientBubbles: AmbientBubble[] = [];
  private particles: LensParticle[] = [];
  private lensRippleRadius = 0;
  private lensRippleAlpha = 0;

  private onSfx: (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => void;
  private onCameoChange: (info: BubbleCameoInfo | null) => void;

  constructor(
    onSfx: (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => void,
    onCameoChange: (info: BubbleCameoInfo | null) => void,
  ) {
    this.onSfx = onSfx;
    this.onCameoChange = onCameoChange;
    this.resolvedTime = resolveTimeOfDay(this.timeSetting);
    this.ambientBubbles = Array.from({ length: 7 }, (_, i) => ({
      x: 12 + ((i * 11) % 40),
      y: 10 + ((i * 17) % 48),
      vy: 6 + (i % 3) * 3,
      size: i % 3 === 0 ? 2 : 1,
    }));
  }

  public setCreatures(list: AdoptedCreature[]) {
    this.creatures = list;
    if (this.activeCameo && !list.some((c) => c.uid === this.activeCameo!.creature.uid)) {
      this.activeCameo = null;
      this.onCameoChange(null);
    }
  }

  public setTimeOfDay(timeOfDay: TimeOfDay) {
    this.timeSetting = timeOfDay;
    this.resolvedTime = resolveTimeOfDay(timeOfDay);
  }

  public triggerTapRippleAndCameo() {
    this.lensRippleRadius = 3;
    this.lensRippleAlpha = 0.85;
    this.onSfx('plop');
    this.spawnNextCameo(true);
  }

  public spawnNextCameo(force = false) {
    if (this.creatures.length === 0) return;
    if (!force && this.activeCameo) return;

    let pool = this.creatures;
    if (pool.length > 1 && this.lastCameoUid) {
      pool = pool.filter((c) => c.uid !== this.lastCameoUid);
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const meta = getCameoMeta(picked);

    this.lastCameoUid = picked.uid;
    this.activeCameo = {
      creature: picked,
      elapsed: 0,
      duration: meta.duration,
      dir: Math.random() > 0.5 ? 1 : -1,
      sfxPlayed: false,
      actionText: meta.actionText,
    };

    const spec = SPECIES_MAP[picked.speciesId];
    this.onCameoChange({
      uid: picked.uid,
      name: picked.name,
      speciesName: spec.name,
      actionText: meta.actionText,
    });
  }

  private spawnParticle(
    kind: LensParticle['kind'],
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    maxLife: number,
  ) {
    if (this.particles.length >= 24) this.particles.shift();
    this.particles.push({ kind, x, y, vx, vy, life: maxLife, maxLife, color });
  }

  public step(dt: number) {
    const safeDt = Math.min(dt, 0.06);
    this.elapsed += safeDt;

    if (this.timeSetting === 'auto' && Math.floor(this.elapsed) % 30 === 0) {
      this.resolvedTime = resolveTimeOfDay('auto');
    }

    // Ambient tiny rising bubbles
    for (const b of this.ambientBubbles) {
      b.y -= b.vy * safeDt;
      b.x += Math.sin(this.elapsed * 2 + b.y * 0.2) * 3 * safeDt;
      if (b.y < 6) {
        b.y = BUBBLE_RES - 4;
        b.x = 12 + Math.random() * 40;
      }
    }

    // Tap ripple expansion
    if (this.lensRippleAlpha > 0) {
      this.lensRippleRadius += 28 * safeDt;
      this.lensRippleAlpha -= 1.2 * safeDt;
      if (this.lensRippleAlpha < 0) this.lensRippleAlpha = 0;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (p.kind === 'splash') p.vy += 40 * safeDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Cameo lifecycle
    if (this.activeCameo) {
      const c = this.activeCameo;
      c.elapsed += safeDt;
      const t = c.elapsed / c.duration;

      // Trigger signature midpoint SFX & particles once
      if (!c.sfxPlayed && t >= 0.34) {
        c.sfxPlayed = true;
        this.emitCameoCue(c);
      }

      // Continuous trail bubbles for fast swimmers
      if (
        (c.creature.speciesId === 'tadpole' || c.creature.speciesId === 'neon_tetra') &&
        Math.random() < safeDt * 14
      ) {
        const x = c.dir === 1 ? t * 76 - 6 : 70 - t * 76;
        this.spawnParticle('bubble', x - c.dir * 5, 32 + Math.sin(t * 14) * 6, 0, -10, '#e0f2fe', 0.8);
      }

      if (c.elapsed >= c.duration) {
        this.activeCameo = null;
        this.cooldown = 1.1 + Math.random() * 1.9;
        this.onCameoChange(null);
      }
    } else if (this.creatures.length > 0) {
      this.cooldown -= safeDt;
      if (this.cooldown <= 0) {
        this.spawnNextCameo(false);
      }
    }
  }

  private emitCameoCue(c: ActiveCameo) {
    switch (c.creature.speciesId) {
      case 'duckling':
        this.onSfx('quack');
        this.spawnParticle('qmark', 45, 22, 2, -6, '#fef08a', 1.3);
        break;
      case 'pufferfish':
        this.onSfx('puff');
        this.spawnParticle('bubble', 32, 20, -4, -12, '#fef08a', 1.0);
        this.spawnParticle('bubble', 38, 22, 4, -12, '#e0f2fe', 1.0);
        break;
      case 'frog':
        this.onSfx('splash');
        this.spawnParticle('splash', 32, 30, -10, -14, '#e0f7fa', 0.6);
        this.spawnParticle('splash', 32, 30, 10, -14, '#e0f7fa', 0.6);
        break;
      case 'cuttlefish':
        this.onSfx('bubble');
        for (let i = 0; i < 4; i++) {
          this.spawnParticle(
            'ink',
            32 + (Math.random() - 0.5) * 8,
            34 + (Math.random() - 0.5) * 6,
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 6,
            '#312e81',
            1.4,
          );
        }
        break;
      case 'axolotl':
        this.onSfx('chime');
        this.spawnParticle('heart', 32, 20, 0, -9, '#fb7185', 1.4);
        break;
      case 'crab':
      case 'octopus':
        this.onSfx('bubble');
        this.spawnParticle('bubble', 24, 34, -2, -12, '#e0f7fa', 1.1);
        this.spawnParticle('bubble', 40, 34, 2, -12, '#e0f7fa', 1.1);
        break;
      case 'goldfish':
      case 'koi':
        this.onSfx('bubble');
        this.spawnParticle('bubble', 32, 28, 0, -14, '#e0f2fe', 1.1);
        this.spawnParticle('bubble', 35, 25, 2, -16, '#ffffff', 1.0);
        break;
      default:
        this.spawnParticle('sparkle', 32, 26, 0, -8, '#e0f2fe', 0.9);
        break;
    }
  }

  public render(ctx: CanvasRenderingContext2D) {
    const pal = LENS_PALETTES[this.resolvedTime];
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, BUBBLE_RES, BUBBLE_RES);

    ctx.save();
    // Circular diving-lens clipping mask
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.clip();

    // 1. Layered pixel underwater backdrop
    ctx.fillStyle = pal.top;
    ctx.fillRect(0, 0, BUBBLE_RES, 22);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(0, 22, BUBBLE_RES, 22);
    ctx.fillStyle = pal.deep;
    ctx.fillRect(0, 44, BUBBLE_RES, 20);

    // Subtle pixel dithering seams
    ctx.fillStyle = pal.top;
    for (let x = 0; x < BUBBLE_RES; x += 4) ctx.fillRect(x, 22, 2, 1);
    ctx.fillStyle = pal.mid;
    for (let x = 2; x < BUBBLE_RES; x += 4) ctx.fillRect(x, 44, 2, 1);

    // Drifting sunlit/moonlit caustic rays
    ctx.fillStyle = pal.caustic;
    const shift = Math.sin(this.elapsed * 0.7) * 5;
    for (let r = 0; r < 42; r += 2) {
      ctx.fillRect(Math.round(14 + shift - r * 0.2), 4 + r, 7, 2);
      ctx.fillRect(Math.round(38 - shift * 0.7 - r * 0.2), 2 + r, 9, 2);
    }

    // Mini sand curve & swaying background kelp silhouettes at bottom edge
    ctx.fillStyle = this.resolvedTime === 'night' ? '#1c2833' : '#325a52';
    ctx.fillRect(0, 56, BUBBLE_RES, 8);
    ctx.fillStyle = this.resolvedTime === 'night' ? '#1b473a' : '#2d7a59';
    for (let seg = 0; seg < 16; seg += 2) {
      const sw = Math.round(Math.sin(this.elapsed * 2 + seg * 0.25) * 1.2);
      ctx.fillRect(10 + sw, 58 - seg, 2, 2);
      ctx.fillRect(52 - sw, 59 - seg, 2, 2);
    }

    // Ambient tiny micro-bubbles
    for (const b of this.ambientBubbles) {
      ctx.fillStyle = 'rgba(224, 247, 250, 0.55)';
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }

    // 2. Active Close-Up Creature Cameo!
    if (this.activeCameo) {
      this.renderCameo(ctx, this.activeCameo);
    }

    // 3. Cameo Particles (hearts, bubbles, ink, ?, splashes)
    for (const p of this.particles) {
      const px = Math.round(p.x);
      const py = Math.round(p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      if (p.kind === 'heart') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - 2, py - 1, 2, 2);
        ctx.fillRect(px + 1, py - 1, 2, 2);
        ctx.fillRect(px - 1, py, 3, 2);
        ctx.fillRect(px, py + 2, 1, 1);
      } else if (p.kind === 'qmark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py - 5, 3, 1);
        ctx.fillRect(px + 2, py - 4, 1, 2);
        ctx.fillRect(px + 1, py - 2, 1, 1);
        ctx.fillRect(px + 1, py, 1, 1);
      } else if (p.kind === 'ink') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(px - 1, py - 1, 3, 3);
      } else if (p.kind === 'bubble') {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // 4. Tap ripple ring on lens
    if (this.lensRippleAlpha > 0) {
      ctx.strokeStyle = pal.rim;
      ctx.globalAlpha = this.lensRippleAlpha;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(32, 32, Math.round(this.lensRippleRadius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5. Diving-Bubble Glass Specular Glint & Rim Shading
    // Top-left crisp curved bubble reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.fillRect(14, 10, 6, 2);
    ctx.fillRect(11, 12, 4, 2);
    ctx.fillRect(10, 14, 2, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(21, 9, 2, 1);
    // Subtle lower-right glass bounce glow
    ctx.fillStyle = 'rgba(186, 245, 240, 0.25)';
    ctx.fillRect(45, 49, 5, 2);
    ctx.fillRect(49, 45, 2, 4);

    ctx.restore();

    // Crisp outer pixel bubble rim ring
    ctx.strokeStyle = 'rgba(196, 241, 236, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** Smooth ease-in-out rise/hold/dip curve (0 -> 1 -> 1 -> 0) */
  private peekCurve(t: number): number {
    if (t < 0.24) return Math.sin((t / 0.24) * (Math.PI / 2));
    if (t > 0.76) return Math.sin(((1 - t) / 0.24) * (Math.PI / 2));
    return 1;
  }

  private renderCameo(ctx: CanvasRenderingContext2D, c: ActiveCameo) {
    const t = Math.min(1, c.elapsed / c.duration);
    const id = c.creature.speciesId;
    const phase = this.elapsed * 2.2;

    // === ICONIC CLOSE-UP 1: Duckling pressing face right against the lens! ===
    if (id === 'duckling') {
      const peek = this.peekCurve(t);
      const yOff = Math.round((1 - peek) * 34);
      const tilt = t > 0.35 && t < 0.65 ? Math.round(Math.sin((t - 0.35) * 10) * 1.2) : 0;
      const blink = t > 0.48 && t < 0.54;
      const cx = 32 + tilt;
      const cy = 36 + yOff;

      // Big adorable front-facing pixel duckling head filling the diving lens!
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cx - 14, cy + 4, 28, 18); // fluffy chest
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 12, cy - 12, 24, 20);
      ctx.fillRect(cx - 10, cy - 15, 20, 4);
      ctx.fillRect(cx - 6, cy - 17, 12, 2);
      // Little tuft on top
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - 2, cy - 19, 3, 2);
      ctx.fillRect(cx + 1, cy - 18, 2, 2);
      // Forehead sheen
      ctx.fillRect(cx - 8, cy - 12, 10, 3);
      // Huge curious derpy-cute eyes pressed near the lens!
      if (blink) {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(cx - 8, cy - 5, 4, 1);
        ctx.fillRect(cx + 4, cy - 5, 4, 1);
      } else {
        ctx.fillStyle = '#111827';
        ctx.fillRect(cx - 8, cy - 7, 4, 4);
        ctx.fillRect(cx + 4, cy - 7, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 7, cy - 7, 2, 2);
        ctx.fillRect(cx + 5, cy - 7, 2, 2);
      }
      // Rosy cheeks
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(cx - 11, cy - 2, 3, 2);
      ctx.fillRect(cx + 8, cy - 2, 3, 2);
      // Plump front-facing orange beak squished gently against glass!
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx - 5, cy - 2, 10, 5);
      ctx.fillRect(cx - 3, cy - 3, 6, 1);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(cx - 4, cy - 2, 8, 2);
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(cx - 4, cy + 1, 8, 1);
      return;
    }

    // === ICONIC CLOSE-UP 2: Crab peeking up from the bottom rim waving claws! ===
    if (id === 'crab') {
      const peek = this.peekCurve(t);
      const y = 66 - peek * 22;
      const sway = Math.sin(this.elapsed * 5) * 3;
      ctx.save();
      ctx.translate(Math.round(32 + sway), Math.round(y));
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'crab',
        x: 0,
        y: 0,
        facing: 1,
        phase,
        variant: c.creature.variant,
        reactKind: t > 0.28 && t < 0.72 ? 'happy' : 'none',
        reactTimer: 1,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 3: Octopus hugging the glass with curious eyes & suction dots! ===
    if (id === 'octopus') {
      const peek = this.peekCurve(t);
      const cy = Math.round(64 - peek * 28);
      // Cute pink suction dots stuck to the glass near rim
      if (peek > 0.65) {
        ctx.fillStyle = 'rgba(253, 164, 175, 0.85)';
        ctx.fillRect(16, cy + 6, 3, 3);
        ctx.fillRect(45, cy + 5, 3, 3);
        ctx.fillRect(22, cy + 12, 2, 2);
        ctx.fillRect(40, cy + 12, 2, 2);
      }
      ctx.save();
      ctx.translate(32, cy);
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'octopus',
        x: 0,
        y: 0,
        facing: 1,
        phase,
        variant: c.creature.variant,
        reactKind: 'happy',
        reactTimer: 1,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 4: Axolotl rising up to smile & wave right at the lens! ===
    if (id === 'axolotl') {
      const peek = this.peekCurve(t);
      const cy = Math.round(62 - peek * 26);
      const cx = 32;
      const gillWag = Math.round(Math.sin(this.elapsed * 6));
      // Close-up front-facing smiling pink axolotl!
      ctx.fillStyle = '#f43f5e';
      // 3 coral gill fronds on each side
      ctx.fillRect(cx - 16, cy - 6 + gillWag, 6, 2);
      ctx.fillRect(cx - 17, cy - 2 - gillWag, 7, 2);
      ctx.fillRect(cx - 15, cy + 2 + gillWag, 5, 2);
      ctx.fillRect(cx + 10, cy - 6 - gillWag, 6, 2);
      ctx.fillRect(cx + 10, cy - 2 + gillWag, 7, 2);
      ctx.fillRect(cx + 10, cy + 2 - gillWag, 5, 2);
      // Soft blush-pink rounded head
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(cx - 10, cy - 8, 20, 14);
      ctx.fillRect(cx - 8, cy - 10, 16, 18);
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(cx - 8, cy + 5, 16, 6);
      // Cute dark button eyes + gentle wide smile
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(cx - 6, cy - 4, 2, 2);
      ctx.fillRect(cx + 4, cy - 4, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 6, cy - 4, 1, 1);
      ctx.fillRect(cx + 4, cy - 4, 1, 1);
      ctx.fillStyle = '#be185d';
      ctx.fillRect(cx - 4, cy + 1, 8, 1);
      ctx.fillRect(cx - 5, cy, 1, 1);
      ctx.fillRect(cx + 4, cy, 1, 1);
      // Tiny waving paw!
      const pawY = cy + 6 - Math.abs(Math.round(Math.sin(this.elapsed * 9) * 2));
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(cx + 8, pawY, 3, 4);
      return;
    }

    // === ICONIC CLOSE-UP 5: Tadpole zipping super fast diagonally across the lens! ===
    if (id === 'tadpole') {
      const x = c.dir === 1 ? -10 + t * 84 : 74 - t * 84;
      const y = 36 + Math.sin(t * Math.PI * 3) * 8 - (t - 0.5) * 14;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'tadpole',
        x: 0,
        y: 0,
        facing: c.dir,
        phase: this.elapsed * 5.5,
        variant: c.creature.variant,
        reactKind: 'happy',
        reactTimer: 1,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 6: Frog leaping in a dynamic arc right across the diving glass! ===
    if (id === 'frog') {
      const x = c.dir === 1 ? -8 + t * 80 : 72 - t * 80;
      const arc = Math.sin(t * Math.PI);
      const y = 56 - arc * 36;
      const scale = 1.6 + arc * 0.7;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(scale, scale);
      drawCreatureSprite({
        ctx,
        speciesId: 'frog',
        x: 0,
        y: 0,
        facing: c.dir,
        phase,
        variant: c.creature.variant,
        reactKind: 'hop',
        reactTimer: 1,
        hopZ: arc > 0.15 ? 4 : 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 7: Snail slowly crawling right across the lens glass! ===
    if (id === 'snail') {
      const x = c.dir === 1 ? -8 + t * 80 : 72 - t * 80;
      const curveY = 47 + Math.pow((x - 32) / 28, 2) * 5;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(curveY));
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'snail',
        x: 0,
        y: 0,
        facing: c.dir,
        phase: this.elapsed * 1.1,
        variant: c.creature.variant,
        reactKind: 'none',
        reactTimer: 0,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 8: Pufferfish swims in, spots you, inflates into huge spiky ball! ===
    if (id === 'pufferfish') {
      const inCenter = t > 0.25 && t < 0.75;
      let x = 32;
      if (t <= 0.25) {
        const p = t / 0.25;
        x = c.dir === 1 ? -8 + p * 40 : 72 - p * 40;
      } else if (t >= 0.75) {
        const p = (t - 0.75) / 0.25;
        x = c.dir === 1 ? 32 + p * 44 : 32 - p * 44;
      }
      const y = 32 + Math.sin(this.elapsed * 4) * 2;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'pufferfish',
        x: 0,
        y: 0,
        facing: c.dir,
        phase,
        variant: c.creature.variant,
        reactKind: inCenter ? 'puff' : 'none',
        reactTimer: inCenter ? 1 : 0,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === ICONIC CLOSE-UP 9: Jellyfish drifting gracefully upward from bottom to top ===
    if (id === 'jellyfish') {
      const y = 72 - t * 84;
      const x = 32 + Math.sin(t * Math.PI * 2.5) * 9;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(2, 2);
      drawCreatureSprite({
        ctx,
        speciesId: 'jellyfish',
        x: 0,
        y: 0,
        facing: 1,
        phase,
        variant: c.creature.variant,
        reactKind: 'happy',
        reactTimer: 1,
        hopZ: 0,
        timeOfDay: this.resolvedTime,
      });
      ctx.restore();
      return;
    }

    // === GENERAL EXPRESSIVE CHOREOGRAPHY FOR REMAINING SPECIES ===
    // Pause slightly in center for turtle, cuttlefish, betta, goldfish; swift glide for others
    const pausesMid =
      id === 'turtle' || id === 'cuttlefish' || id === 'betta' || id === 'goldfish' || id === 'seahorse';
    let x: number;
    let reactKind: 'none' | 'happy' | 'shy' | 'flare' | 'ink' = 'none';

    if (pausesMid) {
      if (t < 0.28) {
        const p = t / 0.28;
        x = c.dir === 1 ? -12 + p * 44 : 76 - p * 44;
      } else if (t < 0.72) {
        x = 32 + Math.sin((t - 0.28) * 8) * 3;
        if (id === 'turtle' && t > 0.45 && t < 0.62) reactKind = 'shy';
        else if (id === 'betta') reactKind = 'flare';
        else if (id === 'cuttlefish' && t > 0.36) reactKind = 'ink';
        else reactKind = 'happy';
      } else {
        const p = (t - 0.72) / 0.28;
        x = c.dir === 1 ? 32 + p * 46 : 32 - p * 46;
      }
    } else {
      x = c.dir === 1 ? -12 + t * 88 : 76 - t * 88;
      if (id === 'crayfish') reactKind = 'flare';
    }

    const baseY =
      id === 'damselfly' || id === 'strider'
        ? 18
        : id === 'crayfish' || id === 'cherry_shrimp' || id === 'loach'
          ? 48
          : 33;
    const waveAmp = id === 'cherry_shrimp' ? 6 : id === 'koi' ? 7 : 4;
    const y = baseY + Math.sin(t * Math.PI * 3) * waveAmp;
    const scale = id === 'koi' ? 1.65 : 1.9;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(scale, scale);
    drawCreatureSprite({
      ctx,
      speciesId: id,
      x: 0,
      y: 0,
      facing: c.dir,
      phase,
      variant: c.creature.variant,
      reactKind,
      reactTimer: reactKind === 'none' ? 0 : 1,
      hopZ: 0,
      timeOfDay: this.resolvedTime,
    });
    ctx.restore();
  }
}
