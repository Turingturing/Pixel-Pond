import type { ResolvedTimeOfDay, SpeciesId } from '../types/pond';

export interface SpriteDrawParams {
  ctx: CanvasRenderingContext2D;
  speciesId: SpeciesId;
  x: number;
  y: number;
  facing: 1 | -1;
  phase: number;
  variant: number;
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
  reactTimer: number;
  hopZ: number;
  timeOfDay: ResolvedTimeOfDay;
}

/**
 * Draws an integer-aligned pixel rectangle relative to (cx, cy), respecting horizontal facing.
 * When facing === 1, positive local x points right (head faces right).
 */
function px(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  lx: number,
  ly: number,
  w: number,
  h: number,
  color: string,
  facing: 1 | -1,
) {
  ctx.fillStyle = color;
  const rx = facing === 1 ? Math.round(cx + lx) : Math.round(cx - lx - w);
  const ry = Math.round(cy + ly);
  ctx.fillRect(rx, ry, w, h);
}

export function drawCreatureSprite(params: SpriteDrawParams) {
  const { ctx, speciesId, x, y, facing, phase, variant, reactKind, hopZ, timeOfDay } = params;
  const cx = Math.round(x);
  const cy = Math.round(y - hopZ);
  const wag = Math.round(Math.sin(phase * 6));
  const slowWag = Math.round(Math.sin(phase * 3));
  const fastWag = Math.round(Math.sin(phase * 12));
  const isNight = timeOfDay === 'night';

  switch (speciesId) {
    case 'koi': {
      // Elegant kohaku / sanke / yamabuki koi variants
      const base = variant % 3 === 2 ? '#fde047' : '#f8f5ec';
      const shade = variant % 3 === 2 ? '#eab308' : '#d6d0c0';
      const spot = variant % 3 === 1 ? '#f97316' : '#e64532';
      const accent = variant % 3 === 1 ? '#1e293b' : '#b91c1c';
      // Flowing tail
      px(ctx, cx, cy, -9, -1 + wag, 3, 2, base, facing);
      px(ctx, cx, cy, -10, -2 + wag, 2, 1, shade, facing);
      px(ctx, cx, cy, -10, 1 + wag, 2, 1, shade, facing);
      // Pectoral fins
      px(ctx, cx, cy, 0, -4, 3, 1, shade, facing);
      px(ctx, cx, cy, 0, 3, 3, 1, shade, facing);
      // Main body
      px(ctx, cx, cy, -6, -2, 12, 4, base, facing);
      px(ctx, cx, cy, -4, -3, 8, 6, base, facing);
      px(ctx, cx, cy, 5, -2, 3, 4, base, facing);
      // Belly shading
      px(ctx, cx, cy, -4, 2, 8, 1, shade, facing);
      // Koi dorsal spots
      px(ctx, cx, cy, 1, -3, 4, 3, spot, facing);
      px(ctx, cx, cy, -4, -2, 3, 3, spot, facing);
      if (variant % 2 === 1) {
        px(ctx, cx, cy, -1, 0, 2, 2, accent, facing);
      }
      // Head sheen & whiskers
      px(ctx, cx, cy, 7, -1, 1, 2, '#fffdf7', facing);
      px(ctx, cx, cy, 8, 1, 1, 1, shade, facing);
      // Eyes
      px(ctx, cx, cy, 5, -2, 1, 1, '#111827', facing);
      px(ctx, cx, cy, 5, 1, 1, 1, '#111827', facing);
      break;
    }

    case 'goldfish': {
      const body = variant % 2 === 0 ? '#f97316' : '#fb923c';
      const hi = variant % 2 === 0 ? '#fdba74' : '#fef08a';
      const fin = '#fed7aa';
      // Veil tail
      px(ctx, cx, cy, -7, -2 + wag, 3, 4, fin, facing);
      px(ctx, cx, cy, -9, -3 + wag, 2, 2, '#ffedd5', facing);
      px(ctx, cx, cy, -9, 1 + wag, 2, 2, '#ffedd5', facing);
      // Plump round body
      px(ctx, cx, cy, -4, -3, 8, 6, body, facing);
      px(ctx, cx, cy, -3, -4, 6, 8, body, facing);
      px(ctx, cx, cy, -2, -3, 4, 2, hi, facing);
      // Dorsal fin
      px(ctx, cx, cy, -2, -5, 3, 1, fin, facing);
      // Little cheek & eye
      px(ctx, cx, cy, 2, -1, 2, 2, '#111827', facing);
      px(ctx, cx, cy, 3, -1, 1, 1, '#ffffff', facing);
      // Belly glint
      px(ctx, cx, cy, -1, 3, 3, 1, '#fef3c7', facing);
      break;
    }

    case 'frog': {
      const green = variant % 2 === 0 ? '#4ea845' : '#65a30d';
      const light = variant % 2 === 0 ? '#86efac' : '#bef264';
      const dark = '#265c29';
      const isHopping = hopZ > 1;
      const isPuff = reactKind === 'happy' || reactKind === 'hop';
      const blink = Math.sin(phase * 1.4) > 0.96;

      // Hind legs
      if (isHopping) {
        px(ctx, cx, cy, -6, 2, 3, 3, dark, facing);
        px(ctx, cx, cy, -8, 4, 2, 2, green, facing);
      } else {
        px(ctx, cx, cy, -5, 0, 3, 3, dark, facing);
        px(ctx, cx, cy, -4, 2, 4, 1, green, facing);
      }
      // Body
      px(ctx, cx, cy, -3, -2, 7, 5, green, facing);
      px(ctx, cx, cy, -2, -3, 5, 1, green, facing);
      // Belly / vocal sac puff
      px(ctx, cx, cy, 0, 1, 4, 2, light, facing);
      if (isPuff) {
        px(ctx, cx, cy, 3, 1, 2, 2, '#dcfce7', facing);
      }
      // Front feet
      px(ctx, cx, cy, 2, 2, 2, 2, dark, facing);
      // Cute perched eyes
      px(ctx, cx, cy, 1, -4, 2, 2, green, facing);
      px(ctx, cx, cy, -1, -4, 2, 2, green, facing);
      if (!blink) {
        px(ctx, cx, cy, 2, -4, 1, 1, '#fef08a', facing);
        px(ctx, cx, cy, 0, -4, 1, 1, '#fef08a', facing);
        px(ctx, cx, cy, 2, -3, 1, 1, '#111827', facing);
      } else {
        px(ctx, cx, cy, 1, -3, 2, 1, dark, facing);
      }
      // Rosy cheek
      px(ctx, cx, cy, 3, -1, 1, 1, '#fca5a5', facing);
      break;
    }

    case 'duckling': {
      const yellow = variant % 2 === 0 ? '#facc15' : '#fef08a';
      const shade = variant % 2 === 0 ? '#eab308' : '#facc15';
      const bob = slowWag > 0 ? 0 : 1;
      // Waterline ripple shimmer
      px(ctx, cx, cy, -5, 3, 10, 1, 'rgba(255,255,255,0.45)', facing);
      // Body
      px(ctx, cx, cy, -5, -1 + bob, 9, 4, yellow, facing);
      px(ctx, cx, cy, -6, -2 + bob, 2, 2, yellow, facing); // tail tuft
      // Wing (flaps when reacting)
      const wingY = reactKind === 'happy' ? -2 + bob : 0 + bob;
      px(ctx, cx, cy, -3, wingY, 4, 2, shade, facing);
      // Head
      px(ctx, cx, cy, 1, -5 + bob, 5, 5, yellow, facing);
      px(ctx, cx, cy, 2, -6 + bob, 3, 1, yellow, facing);
      // Cute orange beak
      px(ctx, cx, cy, 6, -3 + bob, 2, 2, '#f97316', facing);
      px(ctx, cx, cy, 7, -3 + bob, 1, 1, '#fb923c', facing);
      // Eye & cheek
      px(ctx, cx, cy, 4, -4 + bob, 1, 1, '#111827', facing);
      px(ctx, cx, cy, 3, -2 + bob, 1, 1, '#fda4af', facing);
      break;
    }

    case 'turtle': {
      const shell = '#3d6b47';
      const shellHi = '#6da365';
      const shellRim = '#24422c';
      const skin = '#76a85a';
      const shy = reactKind === 'shy';
      // Shell dome
      px(ctx, cx, cy, -5, -2, 9, 4, shell, facing);
      px(ctx, cx, cy, -4, -3, 7, 1, shell, facing);
      px(ctx, cx, cy, -3, -2, 2, 2, shellHi, facing);
      px(ctx, cx, cy, 0, -2, 2, 2, shellHi, facing);
      px(ctx, cx, cy, -5, 1, 9, 1, shellRim, facing);
      // Flippers paddling
      const legShift = slowWag;
      px(ctx, cx, cy, -4 + legShift, 2, 2, 2, skin, facing);
      px(ctx, cx, cy, 1 - legShift, 2, 2, 2, skin, facing);
      // Little tail
      px(ctx, cx, cy, -6, 1, 1, 1, skin, facing);
      // Head (tucks in if shy!)
      if (!shy) {
        px(ctx, cx, cy, 4, -1, 3, 2, skin, facing);
        px(ctx, cx, cy, 5, -2, 2, 2, skin, facing);
        px(ctx, cx, cy, 6, -2, 1, 1, '#111827', facing);
        // Red-eared slider little red stripe!
        px(ctx, cx, cy, 4, -1, 1, 1, '#ef4444', facing);
      }
      break;
    }

    case 'damselfly': {
      const blue = variant % 2 === 0 ? '#38bdf8' : '#2dd4bf';
      const dark = '#0284c7';
      const wingUp = fastWag >= 0;
      // Slender segmented abdomen
      px(ctx, cx, cy, -6, 0, 6, 1, blue, facing);
      px(ctx, cx, cy, -4, 0, 1, 1, dark, facing);
      px(ctx, cx, cy, -2, 0, 1, 1, dark, facing);
      // Thorax & head
      px(ctx, cx, cy, 0, -1, 3, 2, blue, facing);
      px(ctx, cx, cy, 3, -1, 2, 2, dark, facing);
      px(ctx, cx, cy, 4, -1, 1, 1, '#0f172a', facing);
      // Translucent fluttering wings
      const wingColor = 'rgba(224, 242, 254, 0.72)';
      if (wingUp) {
        px(ctx, cx, cy, -2, -4, 4, 2, wingColor, facing);
        px(ctx, cx, cy, -4, -3, 3, 1, wingColor, facing);
      } else {
        px(ctx, cx, cy, -2, -2, 4, 1, wingColor, facing);
        px(ctx, cx, cy, -3, 1, 4, 1, wingColor, facing);
      }
      break;
    }

    case 'strider': {
      const body = '#334155';
      const leg = '#475569';
      // Delicate water-surface dimples
      px(ctx, cx, cy, -6, 2, 2, 1, 'rgba(255,255,255,0.45)', facing);
      px(ctx, cx, cy, 4, 2, 2, 1, 'rgba(255,255,255,0.45)', facing);
      // Legs angled out
      px(ctx, cx, cy, -5, 1, 3, 1, leg, facing);
      px(ctx, cx, cy, 2, 1, 3, 1, leg, facing);
      px(ctx, cx, cy, -2, 1, 1, 2, leg, facing);
      px(ctx, cx, cy, 1, 1, 1, 2, leg, facing);
      // Slim torso
      px(ctx, cx, cy, -3, -1, 6, 2, body, facing);
      px(ctx, cx, cy, 3, -1, 2, 1, '#64748b', facing);
      break;
    }

    case 'axolotl': {
      const pink = variant % 2 === 0 ? '#fbcfe8' : '#fef3c7';
      const mid = variant % 2 === 0 ? '#f472b6' : '#f9a8d4';
      const gill = '#f43f5e';
      // Undulating dorsal tail fin
      px(ctx, cx, cy, -8, -1 + wag, 4, 3, mid, facing);
      px(ctx, cx, cy, -10, 0 + wag, 2, 1, pink, facing);
      // Body
      px(ctx, cx, cy, -4, -2, 8, 4, pink, facing);
      px(ctx, cx, cy, -3, -3, 6, 1, mid, facing);
      // Tiny legs (wave front paw on hover!)
      px(ctx, cx, cy, -2, 2, 1, 2, pink, facing);
      const pawY = reactKind === 'happy' ? 1 - Math.abs(fastWag) : 2;
      px(ctx, cx, cy, 2, pawY, 1, 2, pink, facing);
      // Head
      px(ctx, cx, cy, 3, -2, 4, 4, pink, facing);
      // Iconic 3-branch fluffy external gills!
      const gillShift = slowWag;
      px(ctx, cx, cy, 1, -4, 2, 1, gill, facing);
      px(ctx, cx, cy, 2, -5 + (gillShift > 0 ? 1 : 0), 1, 2, gill, facing);
      px(ctx, cx, cy, 3, -4, 1, 1, gill, facing);
      px(ctx, cx, cy, 2, 2, 2, 1, gill, facing);
      // Cute dark eyes & tiny smile
      px(ctx, cx, cy, 5, -1, 1, 1, '#1f2937', facing);
      px(ctx, cx, cy, 6, 1, 1, 1, '#be185d', facing);
      break;
    }

    case 'betta': {
      const body = variant % 2 === 0 ? '#3b82f6' : '#6366f1';
      const fin1 = variant % 2 === 0 ? '#7c3aed' : '#ec4899';
      const fin2 = variant % 2 === 0 ? '#38bdf8' : '#a855f7';
      const flaring = reactKind === 'flare' || reactKind === 'happy';
      const spread = flaring ? 2 : 0;
      // Luxurious half-moon flowing tail
      px(ctx, cx, cy, -7 - spread, -4 - spread + wag, 5 + spread, 8 + spread * 2, fin1, facing);
      px(ctx, cx, cy, -8 - spread, -3 + wag, 2, 6, fin2, facing);
      // Flowing dorsal & anal fins
      px(ctx, cx, cy, -3, -5 - spread, 5, 3 + spread, fin2, facing);
      px(ctx, cx, cy, -3, 2, 5, 3 + spread, fin1, facing);
      // Sleek body
      px(ctx, cx, cy, -3, -2, 8, 4, body, facing);
      px(ctx, cx, cy, 4, -1, 2, 2, '#1d4ed8', facing);
      // Eye
      px(ctx, cx, cy, 4, -1, 1, 1, '#f8fafc', facing);
      px(ctx, cx, cy, 5, -1, 1, 1, '#0f172a', facing);
      break;
    }

    case 'neon_tetra': {
      // Iconic glowing cyan top + ruby rear belly
      px(ctx, cx, cy, -5, -1 + wag, 2, 2, 'rgba(203, 213, 225, 0.7)', facing);
      px(ctx, cx, cy, -3, -1, 6, 2, '#e2e8f0', facing);
      // Electric neon cyan dorsal stripe
      px(ctx, cx, cy, -2, -2, 5, 1, '#22d3ee', facing);
      if (isNight) {
        px(ctx, cx, cy, -1, -2, 3, 1, '#a5f3fc', facing);
      }
      // Vivid crimson rear belly
      px(ctx, cx, cy, -3, 0, 3, 1, '#f43f5e', facing);
      // Eye
      px(ctx, cx, cy, 2, -1, 1, 1, '#0f172a', facing);
      break;
    }

    case 'jellyfish': {
      const pulse = Math.sin(phase * 3.5);
      const wide = pulse > 0 ? 1 : 0;
      const bell = isNight ? 'rgba(196, 181, 253, 0.85)' : 'rgba(224, 231, 255, 0.72)';
      const core = isNight ? '#f0abfc' : '#a5b4fc';
      const tentacle = isNight ? 'rgba(216, 180, 254, 0.75)' : 'rgba(199, 210, 254, 0.65)';
      // Night glow aura
      if (isNight) {
        px(ctx, cx, cy, -5, -5, 10, 8, 'rgba(192, 132, 252, 0.16)', 1);
      }
      // Bell dome
      px(ctx, cx, cy, -3 - wide, -4, 6 + wide * 2, 4, bell, 1);
      px(ctx, cx, cy, -2, -5, 4, 1, bell, 1);
      px(ctx, cx, cy, -1, -3, 2, 2, core, 1);
      // Trailing wavy tentacles
      const t1 = Math.round(Math.sin(phase * 4));
      const t2 = Math.round(Math.cos(phase * 4));
      px(ctx, cx, cy, -3 + t1, 0, 1, 5, tentacle, 1);
      px(ctx, cx, cy, -1 + t2, 0, 1, 6, tentacle, 1);
      px(ctx, cx, cy, 1 + t1, 0, 1, 5, tentacle, 1);
      px(ctx, cx, cy, 3 + t2, 0, 1, 4, tentacle, 1);
      break;
    }

    case 'seahorse': {
      const gold = variant % 2 === 0 ? '#fbbf24' : '#fb923c';
      const hi = '#fef08a';
      const dark = '#b45309';
      const bob = slowWag;
      // Upright curved body
      px(ctx, cx, cy, -1, -5 + bob, 3, 3, gold, facing); // head
      px(ctx, cx, cy, 2, -4 + bob, 3, 1, gold, facing); // snout
      px(ctx, cx, cy, -2, -2 + bob, 4, 5, gold, facing); // belly
      px(ctx, cx, cy, 0, -1 + bob, 2, 3, hi, facing); // belly highlight
      // Dorsal tiny fluttering fin
      px(ctx, cx, cy, -3 - Math.abs(fastWag), -1 + bob, 1, 2, '#fde68a', facing);
      // Curled tail
      px(ctx, cx, cy, -1, 3 + bob, 2, 2, gold, facing);
      px(ctx, cx, cy, 0, 5 + bob, 2, 1, dark, facing);
      px(ctx, cx, cy, 1, 4 + bob, 1, 1, dark, facing);
      // Crown ridge & eye
      px(ctx, cx, cy, -1, -6 + bob, 2, 1, dark, facing);
      px(ctx, cx, cy, 1, -4 + bob, 1, 1, '#111827', facing);
      break;
    }

    case 'pufferfish': {
      const top = '#eab308';
      const belly = '#fef9c3';
      const spot = '#854d0e';
      const puffed = reactKind === 'puff';
      if (puffed) {
        // Inflated spiky pixel sphere!
        px(ctx, cx, cy, -5, -5, 10, 10, top, facing);
        px(ctx, cx, cy, -6, -3, 12, 6, top, facing);
        px(ctx, cx, cy, -3, -6, 6, 12, top, facing);
        px(ctx, cx, cy, -4, 0, 8, 5, belly, facing);
        // Radiating spikes!
        const sp = '#fef08a';
        px(ctx, cx, cy, 0, -7, 1, 1, sp, facing);
        px(ctx, cx, cy, 0, 6, 1, 1, sp, facing);
        px(ctx, cx, cy, -7, 0, 1, 1, sp, facing);
        px(ctx, cx, cy, 6, 0, 1, 1, sp, facing);
        px(ctx, cx, cy, -5, -6, 1, 1, sp, facing);
        px(ctx, cx, cy, 5, -6, 1, 1, sp, facing);
        px(ctx, cx, cy, -5, 5, 1, 1, sp, facing);
        px(ctx, cx, cy, 5, 5, 1, 1, sp, facing);
        // Wide surprised eyes & tiny O mouth
        px(ctx, cx, cy, 2, -2, 2, 2, '#ffffff', facing);
        px(ctx, cx, cy, 3, -2, 1, 1, '#111827', facing);
        px(ctx, cx, cy, 5, 1, 1, 1, '#b45309', facing);
        // Spots
        px(ctx, cx, cy, -3, -3, 2, 1, spot, facing);
        px(ctx, cx, cy, -1, -4, 1, 1, spot, facing);
      } else {
        // Cute sleek normal puffer
        px(ctx, cx, cy, -6, -1 + wag, 2, 2, '#fde047', facing);
        px(ctx, cx, cy, -4, -3, 8, 5, top, facing);
        px(ctx, cx, cy, -3, 0, 6, 3, belly, facing);
        px(ctx, cx, cy, -2, -2, 2, 1, spot, facing);
        px(ctx, cx, cy, 0, -3, 1, 1, spot, facing);
        px(ctx, cx, cy, 2, -1, 1, 1, '#111827', facing);
        px(ctx, cx, cy, 4, 0, 1, 1, '#b45309', facing);
      }
      break;
    }

    case 'tadpole': {
      const dark = '#1e293b';
      const body = '#334155';
      // Wiggling tail
      px(ctx, cx, cy, -4, 0 + wag, 2, 1, '#475569', facing);
      px(ctx, cx, cy, -6, 0 - wag, 2, 1, '#64748b', facing);
      // Round little head
      px(ctx, cx, cy, -2, -2, 5, 4, body, facing);
      px(ctx, cx, cy, -1, -2, 3, 1, dark, facing);
      px(ctx, cx, cy, 1, -1, 1, 1, '#f8fafc', facing);
      break;
    }

    case 'crayfish': {
      const red = '#dc2626';
      const hi = '#f87171';
      const dark = '#991b1b';
      const raised = reactKind === 'flare' || reactKind === 'happy';
      // Tail fan & segmented abdomen
      px(ctx, cx, cy, -7, 0, 2, 2, dark, facing);
      px(ctx, cx, cy, -5, -1, 4, 3, red, facing);
      px(ctx, cx, cy, -3, -1, 1, 3, dark, facing);
      // Carapace
      px(ctx, cx, cy, -1, -2, 5, 4, red, facing);
      px(ctx, cx, cy, 0, -2, 3, 1, hi, facing);
      // Walking legs
      const step = slowWag;
      px(ctx, cx, cy, -2 + step, 2, 1, 2, dark, facing);
      px(ctx, cx, cy, 0 - step, 2, 1, 2, dark, facing);
      px(ctx, cx, cy, 2 + step, 2, 1, 2, dark, facing);
      // Big front pincers (raised up proudly on hover!)
      if (raised) {
        px(ctx, cx, cy, 4, -4, 2, 3, red, facing);
        px(ctx, cx, cy, 5, -5, 2, 2, hi, facing);
        px(ctx, cx, cy, 4, -5, 1, 1, dark, facing);
      } else {
        px(ctx, cx, cy, 4, -1, 3, 2, red, facing);
        px(ctx, cx, cy, 6, -2, 2, 1, hi, facing);
        px(ctx, cx, cy, 6, 0, 2, 1, hi, facing);
      }
      // Eye & feeler
      px(ctx, cx, cy, 3, -2, 1, 1, '#111827', facing);
      px(ctx, cx, cy, 5, -3, 2, 1, 'rgba(252,165,165,0.6)', facing);
      break;
    }

    case 'cherry_shrimp': {
      const ruby = '#f43f5e';
      const soft = '#fda4af';
      const step = fastWag > 0 ? 1 : 0;
      // Curved translucent shrimp back
      px(ctx, cx, cy, -4, 0, 2, 2, soft, facing);
      px(ctx, cx, cy, -2, -2, 4, 3, ruby, facing);
      px(ctx, cx, cy, 1, -1, 3, 2, ruby, facing);
      px(ctx, cx, cy, -1, -2, 2, 1, soft, facing);
      // Tiny legs
      px(ctx, cx, cy, -1 + step, 1, 1, 1, soft, facing);
      px(ctx, cx, cy, 1 - step, 1, 1, 1, soft, facing);
      // Eye & white whisker
      px(ctx, cx, cy, 3, -1, 1, 1, '#111827', facing);
      px(ctx, cx, cy, 4, -2, 2, 1, 'rgba(255,255,255,0.65)', facing);
      break;
    }

    case 'snail': {
      const foot = '#fde68a';
      const shell = '#f59e0b';
      const spiral = '#b45309';
      const hi = '#fef08a';
      const shy = reactKind === 'shy';
      // Soft gliding foot
      px(ctx, cx, cy, -4, 1, 9, 2, foot, facing);
      // Spiral shell
      px(ctx, cx, cy, -4, -4, 6, 5, shell, facing);
      px(ctx, cx, cy, -3, -5, 4, 1, shell, facing);
      px(ctx, cx, cy, -2, -3, 2, 2, spiral, facing);
      px(ctx, cx, cy, -3, -4, 1, 1, hi, facing);
      // Cute antennae (tuck in if shy)
      if (!shy) {
        px(ctx, cx, cy, 4, -1, 1, 2, foot, facing);
        px(ctx, cx, cy, 5, -2, 1, 1, '#78350f', facing);
        px(ctx, cx, cy, 3, -1, 1, 1, '#78350f', facing);
      }
      break;
    }

    case 'loach': {
      const body = '#d97706';
      const stripe = '#78350f';
      const belly = '#fde68a';
      const w1 = Math.round(Math.sin(phase * 8));
      const w2 = Math.round(Math.sin(phase * 8 + 1.4));
      // 3-segment sinuous ribbon body
      px(ctx, cx, cy, -7, w2, 3, 2, body, facing);
      px(ctx, cx, cy, -4, w1, 4, 2, body, facing);
      px(ctx, cx, cy, 0, 0, 5, 3, body, facing);
      px(ctx, cx, cy, 5, 0, 2, 2, body, facing);
      // Zebra stripes
      px(ctx, cx, cy, -5, w2, 1, 2, stripe, facing);
      px(ctx, cx, cy, -2, w1, 1, 2, stripe, facing);
      px(ctx, cx, cy, 1, 0, 1, 2, stripe, facing);
      px(ctx, cx, cy, 3, 0, 1, 2, stripe, facing);
      // Belly & cute whiskers
      px(ctx, cx, cy, 0, 2, 4, 1, belly, facing);
      px(ctx, cx, cy, 5, 0, 1, 1, '#111827', facing);
      px(ctx, cx, cy, 7, 1, 1, 1, belly, facing);
      break;
    }

    case 'octopus': {
      const main = variant % 2 === 0 ? '#f97316' : '#fb7185';
      const hi = variant % 2 === 0 ? '#fdba74' : '#fda4af';
      const dark = variant % 2 === 0 ? '#c2410c' : '#be123c';
      const wave = Math.round(Math.sin(phase * 5));
      const excited = reactKind === 'happy' || reactKind === 'cozy';

      // Bulbous cute head dome
      px(ctx, cx, cy, -4, -6, 8, 6, main, facing);
      px(ctx, cx, cy, -3, -7, 6, 1, main, facing);
      px(ctx, cx, cy, -2, -6, 3, 2, hi, facing);
      // Big expressive eyes & blush
      px(ctx, cx, cy, -2, -3, 2, 2, '#111827', facing);
      px(ctx, cx, cy, 2, -3, 2, 2, '#111827', facing);
      px(ctx, cx, cy, -2, -3, 1, 1, '#ffffff', facing);
      px(ctx, cx, cy, 2, -3, 1, 1, '#ffffff', facing);
      px(ctx, cx, cy, 0, -2, 1, 1, '#fecdd3', facing);

      // 6 lively pixel tentacles
      const lift = excited ? -1 : 0;
      px(ctx, cx, cy, -6, -1 + wave + lift, 2, 2, dark, facing);
      px(ctx, cx, cy, -5, 1 + wave, 2, 2, main, facing);
      px(ctx, cx, cy, -3, 0 - wave, 2, 3, main, facing);
      px(ctx, cx, cy, -1, 0 + wave, 2, 3, dark, facing);
      px(ctx, cx, cy, 1, 0 - wave, 2, 3, main, facing);
      px(ctx, cx, cy, 4, -1 - wave + lift, 2, 2, main, facing);
      px(ctx, cx, cy, 5, 1 - wave, 2, 2, dark, facing);
      break;
    }

    case 'cuttlefish': {
      // Gently shifting iridescent violet/cyan/pink pixel camo
      const shift = Math.sin(phase * 2.4);
      const body =
        reactKind === 'ink'
          ? '#6366f1'
          : shift > 0.35
            ? '#a78bfa'
            : shift < -0.35
              ? '#f472b6'
              : '#818cf8';
      const stripe = isNight ? '#67e8f9' : '#e0e7ff';
      const skirt = 'rgba(224, 231, 255, 0.72)';

      // Rippling undulating fin skirt along mantle edge
      px(ctx, cx, cy, -6, -3 + wag, 7, 1, skirt, facing);
      px(ctx, cx, cy, -6, 2 - wag, 7, 1, skirt, facing);
      // Oval mantle body
      px(ctx, cx, cy, -6, -2, 9, 4, body, facing);
      px(ctx, cx, cy, -5, -3, 6, 1, body, facing);
      // Iridescent shimmer stripes
      px(ctx, cx, cy, -4, -1, 1, 2, stripe, facing);
      px(ctx, cx, cy, -2, -2, 1, 3, stripe, facing);
      px(ctx, cx, cy, 0, -1, 1, 2, stripe, facing);
      // Head & front tentacle cluster
      px(ctx, cx, cy, 2, -2, 3, 4, body, facing);
      px(ctx, cx, cy, 5, -1 + slowWag, 3, 1, '#c4b5fd', facing);
      px(ctx, cx, cy, 5, 1 - slowWag, 3, 1, '#c4b5fd', facing);
      // Iconic cuttlefish eye
      px(ctx, cx, cy, 3, -1, 2, 2, '#fef08a', facing);
      px(ctx, cx, cy, 4, -1, 1, 1, '#111827', facing);
      break;
    }

    case 'crab': {
      const shell = variant % 2 === 0 ? '#ea580c' : '#ef4444';
      const hi = '#fb923c';
      const dark = '#9a3412';
      const riding = reactKind === 'bubble_ride';
      const falling = reactKind === 'bubble_fall';
      const clawsUp = riding || falling || reactKind === 'happy' || reactKind === 'flare';
      const step = riding ? fastWag : slowWag;

      // Translucent shimmering bubble cradling the crab when riding the bubble column!
      if (riding) {
        px(ctx, cx, cy, -7, -6, 14, 12, 'rgba(186, 230, 253, 0.24)', 1);
        px(ctx, cx, cy, -6, -7, 12, 1, 'rgba(224, 242, 254, 0.72)', 1);
        px(ctx, cx, cy, -6, 6, 12, 1, 'rgba(224, 242, 254, 0.55)', 1);
        px(ctx, cx, cy, -7, -5, 1, 10, 'rgba(224, 242, 254, 0.6)', 1);
        px(ctx, cx, cy, 6, -5, 1, 10, 'rgba(224, 242, 254, 0.6)', 1);
        px(ctx, cx, cy, -4, -5, 2, 1, '#ffffff', 1);
      }

      // Rounded oval carapace
      px(ctx, cx, cy, -4, -2, 8, 5, shell, 1);
      px(ctx, cx, cy, -5, -1, 10, 3, shell, 1);
      px(ctx, cx, cy, -3, -2, 6, 2, hi, 1);
      // Stalk eyes on top
      px(ctx, cx, cy, -3, -4, 1, 2, shell, 1);
      px(ctx, cx, cy, 2, -4, 1, 2, shell, 1);
      px(ctx, cx, cy, -3, -5, 1, 1, '#111827', 1);
      px(ctx, cx, cy, 2, -5, 1, 1, '#111827', 1);

      // Cute scuttling side legs (wiggling wildly while floating!)
      px(ctx, cx, cy, -6, 1 + (step > 0 ? 1 : 0), 2, 1, dark, 1);
      px(ctx, cx, cy, -5, 3 - (step > 0 ? 1 : 0), 2, 1, dark, 1);
      px(ctx, cx, cy, 4, 1 - (step > 0 ? 1 : 0), 2, 1, dark, 1);
      px(ctx, cx, cy, 3, 3 + (step > 0 ? 1 : 0), 2, 1, dark, 1);

      // Twin big snapping claws (raised joyfully when riding bubbles or parachuting!)
      if (clawsUp) {
        const cheer = riding ? Math.abs(fastWag) : 0;
        px(ctx, cx, cy, -7, -4 - cheer, 2, 3, shell, 1);
        px(ctx, cx, cy, -8, -5 - cheer, 2, 2, hi, 1);
        px(ctx, cx, cy, 5, -4 - cheer, 2, 3, shell, 1);
        px(ctx, cx, cy, 6, -5 - cheer, 2, 2, hi, 1);
      } else {
        px(ctx, cx, cy, -7, -1, 2, 2, shell, 1);
        px(ctx, cx, cy, -8, -2, 2, 2, hi, 1);
        px(ctx, cx, cy, 5, -1, 2, 2, shell, 1);
        px(ctx, cx, cy, 6, -2, 2, 2, hi, 1);
      }
      break;
    }
  }
}

