import type { DecorTypeId, ResolvedTimeOfDay } from '../types/pond';

export interface DecorDrawParams {
  ctx: CanvasRenderingContext2D;
  typeId: DecorTypeId;
  x: number;
  y: number;
  elapsed: number;
  isActive: boolean;
  isSelected?: boolean;
  timeOfDay: ResolvedTimeOfDay;
}

export function drawDecorSprite(params: DecorDrawParams) {
  const { ctx, typeId, x, y, elapsed, isActive, isSelected, timeOfDay } = params;
  const cx = Math.round(x);
  const cy = Math.round(y);
  const isNight = timeOfDay === 'night';
  const isDusk = timeOfDay === 'dusk';

  switch (typeId) {
    case 'treasure_chest': {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(cx - 9, cy + 1, 18, 2);

      // Chest base box (warm oak + gold trim)
      const wood = isNight ? '#5c3b23' : '#85522d';
      const woodDark = isNight ? '#3d2515' : '#5e381e';
      const gold = isNight ? '#ca8a04' : '#facc15';
      const goldHi = '#fef08a';

      ctx.fillStyle = wood;
      ctx.fillRect(cx - 8, cy - 5, 16, 6);
      ctx.fillStyle = woodDark;
      ctx.fillRect(cx - 8, cy - 1, 16, 2);
      // Side metal bands
      ctx.fillStyle = gold;
      ctx.fillRect(cx - 7, cy - 5, 2, 6);
      ctx.fillRect(cx + 5, cy - 5, 2, 6);

      if (isActive) {
        // Open lid revealing gleaming treasure pile!
        ctx.fillStyle = woodDark;
        ctx.fillRect(cx - 8, cy - 12, 16, 4);
        ctx.fillStyle = wood;
        ctx.fillRect(cx - 7, cy - 13, 14, 2);
        ctx.fillStyle = gold;
        ctx.fillRect(cx - 7, cy - 12, 2, 4);
        ctx.fillRect(cx + 5, cy - 12, 2, 4);
        // Inside dark cavity + shimmering coins & ruby
        ctx.fillStyle = '#29170b';
        ctx.fillRect(cx - 6, cy - 8, 12, 3);
        ctx.fillStyle = gold;
        ctx.fillRect(cx - 5, cy - 7, 10, 2);
        ctx.fillStyle = goldHi;
        ctx.fillRect(cx - 3, cy - 8, 2, 1);
        ctx.fillRect(cx + 2, cy - 8, 2, 1);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx, cy - 7, 2, 1);
        // Subtle warm treasure glow
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.fillRect(cx - 7, cy - 14, 14, 6);
      } else {
        // Closed domed lid
        ctx.fillStyle = wood;
        ctx.fillRect(cx - 8, cy - 9, 16, 4);
        ctx.fillRect(cx - 7, cy - 10, 14, 1);
        ctx.fillStyle = woodDark;
        ctx.fillRect(cx - 8, cy - 6, 16, 1);
        ctx.fillStyle = gold;
        ctx.fillRect(cx - 7, cy - 9, 2, 4);
        ctx.fillRect(cx + 5, cy - 9, 2, 4);
        // Center lock clasp
        ctx.fillStyle = goldHi;
        ctx.fillRect(cx - 1, cy - 6, 2, 3);
      }
      break;
    }

    case 'ceramic_vase': {
      // Tilted resting celadon / blue-and-white porcelain vase
      const body = isNight ? '#7c9eb0' : '#d8ecee';
      const shade = isNight ? '#506f80' : '#9cc2cb';
      const blue = isNight ? '#2563eb' : '#2b6cb0';
      const mouth = '#132238';

      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(cx - 7, cy + 1, 15, 2);

      // Rounded tilted belly
      ctx.fillStyle = body;
      ctx.fillRect(cx - 7, cy - 8, 11, 8);
      ctx.fillRect(cx - 8, cy - 6, 13, 5);
      ctx.fillRect(cx - 5, cy - 9, 7, 1);
      // Bottom shade
      ctx.fillStyle = shade;
      ctx.fillRect(cx - 7, cy - 2, 11, 2);
      // Blue porcelain wave stripe pattern
      ctx.fillStyle = blue;
      ctx.fillRect(cx - 6, cy - 6, 2, 2);
      ctx.fillRect(cx - 3, cy - 5, 2, 2);
      ctx.fillRect(cx, cy - 6, 2, 2);
      // Neck & flared mouth angled to right so cuttlefish can peek!
      ctx.fillStyle = body;
      ctx.fillRect(cx + 3, cy - 9, 4, 5);
      ctx.fillRect(cx + 6, cy - 10, 2, 7);
      ctx.fillStyle = blue;
      ctx.fillRect(cx + 4, cy - 9, 1, 5);
      // Dark interior opening
      ctx.fillStyle = mouth;
      ctx.fillRect(cx + 6, cy - 9, 2, 5);
      // Soft highlight
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 5, cy - 8, 3, 1);
      break;
    }

    case 'coral_reef': {
      // Branching pink staghorn coral + turquoise sea fan
      const coral = isNight ? '#9d3c56' : '#f45b79';
      const hi = isNight ? '#c8607a' : '#fda4af';
      const dark = isNight ? '#6e253b' : '#be123c';
      const fan = isNight ? '#1b6d6c' : '#2dd4bf';
      const rock = isNight ? '#3a464b' : '#64726e';

      // Base rock
      ctx.fillStyle = rock;
      ctx.fillRect(cx - 9, cy - 2, 18, 4);
      ctx.fillRect(cx - 7, cy - 3, 14, 1);

      // Main pink staghorn branches
      ctx.fillStyle = dark;
      ctx.fillRect(cx - 2, cy - 10, 4, 8);
      ctx.fillStyle = coral;
      // Center trunk & fork
      ctx.fillRect(cx - 1, cy - 16, 3, 13);
      ctx.fillRect(cx - 4, cy - 18, 2, 5);
      ctx.fillRect(cx + 2, cy - 19, 2, 6);
      // Left sweeping branch
      ctx.fillRect(cx - 7, cy - 12, 6, 2);
      ctx.fillRect(cx - 8, cy - 16, 2, 5);
      ctx.fillRect(cx - 5, cy - 14, 2, 3);
      // Right sweeping branch
      ctx.fillRect(cx + 2, cy - 11, 6, 2);
      ctx.fillRect(cx + 7, cy - 16, 2, 6);
      ctx.fillRect(cx + 4, cy - 14, 2, 3);
      // Coral bright tips
      ctx.fillStyle = hi;
      ctx.fillRect(cx - 4, cy - 19, 2, 2);
      ctx.fillRect(cx + 2, cy - 20, 2, 2);
      ctx.fillRect(cx - 8, cy - 17, 2, 2);
      ctx.fillRect(cx + 7, cy - 17, 2, 2);
      // Secondary turquoise sea fan accent on right base
      ctx.fillStyle = fan;
      ctx.fillRect(cx + 4, cy - 7, 5, 4);
      ctx.fillRect(cx + 5, cy - 9, 3, 2);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(cx + 6, cy - 8, 1, 2);
      break;
    }

    case 'bubble_stone': {
      const stone = isNight ? '#354545' : '#566964';
      const hi = isNight ? '#4f6664' : '#7b948b';
      const moss = isNight ? '#245940' : '#4fa363';
      const vent = isActive ? '#a5f3fc' : '#67e8f9';

      // Porous mossy air diffuser stone
      ctx.fillStyle = stone;
      ctx.fillRect(cx - 8, cy - 5, 16, 7);
      ctx.fillRect(cx - 6, cy - 7, 12, 2);
      ctx.fillStyle = hi;
      ctx.fillRect(cx - 5, cy - 6, 9, 2);
      // Moss patches
      ctx.fillStyle = moss;
      ctx.fillRect(cx - 7, cy - 5, 4, 2);
      ctx.fillRect(cx + 3, cy - 4, 4, 2);
      // Bubbler vent shimmer
      const pulse = Math.sin(elapsed * 8) > 0;
      ctx.fillStyle = vent;
      ctx.fillRect(cx - 2, cy - 6, 4, 1);
      if (pulse || isActive) {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(cx - 1, cy - 8, 2, 2);
      }
      break;
    }

    case 'emerald_kelp': {
      const blades = [
        { dx: -6, h: 24, ph: 0.2, c: '#276749', t: '#48bb78' },
        { dx: -2, h: 32, ph: 1.1, c: '#2f855a', t: '#68d391' },
        { dx: 3, h: 28, ph: 2.0, c: '#22543d', t: '#38a169' },
        { dx: 7, h: 20, ph: 2.8, c: '#276749', t: '#48bb78' },
      ];
      for (const b of blades) {
        for (let seg = 0; seg < b.h; seg += 2) {
          const sway = Math.round(Math.sin(elapsed * 1.9 + b.ph + seg * 0.14) * (seg / 10));
          ctx.fillStyle =
            seg > b.h - 7
              ? isNight
                ? '#2d6a54'
                : b.t
              : isNight
                ? '#153b31'
                : b.c;
          ctx.fillRect(cx + b.dx + sway, cy - seg, 2, 2);
          if (seg % 6 === 0 && seg > 4) {
            ctx.fillRect(cx + b.dx + sway + (seg % 12 === 0 ? -2 : 2), cy - seg, 2, 1);
          }
        }
      }
      break;
    }

    case 'red_anubias': {
      // Broad ruby-green aquatic plant anchored to small pebble
      const stem = isNight ? '#3d2432' : '#6b2740';
      const leaf = isNight ? '#7a2c48' : '#be3455';
      const leafHi = isNight ? '#9d4363' : '#f472b6';
      const sway = Math.round(Math.sin(elapsed * 1.4 + x * 0.1) * 1);

      ctx.fillStyle = isNight ? '#384145' : '#5f6965';
      ctx.fillRect(cx - 6, cy - 2, 12, 4);

      // Stems
      ctx.fillStyle = stem;
      ctx.fillRect(cx - 1, cy - 10, 2, 8);
      ctx.fillRect(cx - 5, cy - 8, 2, 6);
      ctx.fillRect(cx + 3, cy - 8, 2, 6);

      // Broad oval ruby leaves (great bed for axolotl & betta!)
      ctx.fillStyle = leaf;
      ctx.fillRect(cx - 9 + sway, cy - 12, 7, 4);
      ctx.fillRect(cx - 8 + sway, cy - 13, 5, 1);
      ctx.fillRect(cx + 2 + sway, cy - 12, 7, 4);
      ctx.fillRect(cx + 3 + sway, cy - 13, 5, 1);
      ctx.fillRect(cx - 4 + sway, cy - 17, 8, 5);
      ctx.fillRect(cx - 3 + sway, cy - 18, 6, 1);
      // Leaf veins
      ctx.fillStyle = leafHi;
      ctx.fillRect(cx - 7 + sway, cy - 11, 4, 1);
      ctx.fillRect(cx + 4 + sway, cy - 11, 4, 1);
      ctx.fillRect(cx - 2 + sway, cy - 16, 4, 1);
      break;
    }

    case 'mossy_driftwood': {
      const wood = isNight ? '#443023' : '#6e4c34';
      const woodHi = isNight ? '#5c4230' : '#8c6244';
      const moss = isNight ? '#265c42' : '#53a65e';
      const mossHi = isNight ? '#397d5a' : '#86efac';

      // Cozy archway sunken log
      ctx.fillStyle = wood;
      ctx.fillRect(cx - 12, cy - 6, 5, 8);
      ctx.fillRect(cx + 7, cy - 6, 5, 8);
      ctx.fillRect(cx - 10, cy - 11, 20, 5);
      ctx.fillRect(cx - 7, cy - 13, 14, 3);
      ctx.fillStyle = woodHi;
      ctx.fillRect(cx - 8, cy - 11, 14, 2);
      // Moss blanket along top of arch
      ctx.fillStyle = moss;
      ctx.fillRect(cx - 8, cy - 13, 11, 3);
      ctx.fillRect(cx + 3, cy - 11, 5, 2);
      ctx.fillStyle = mossHi;
      ctx.fillRect(cx - 6, cy - 13, 5, 1);
      break;
    }

    case 'lotus_lantern': {
      const bob = Math.round(Math.sin(elapsed * 2 + x * 0.1) * 0.7);
      const ly = cy + bob;
      const glowAlpha = isNight ? 0.34 : isDusk ? 0.24 : 0.12;

      // Soft golden glow on water & air
      ctx.fillStyle = `rgba(253, 224, 71, ${glowAlpha})`;
      ctx.fillRect(cx - 9, ly - 9, 18, 11);
      ctx.fillRect(cx - 6, ly + 3, 12, 4);

      // Wooden float raft
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(cx - 6, ly, 12, 3);
      // Pink-amber lotus lantern petals
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(cx - 5, ly - 3, 10, 3);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(cx - 4, ly - 6, 8, 4);
      // Glowing warm candle core
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - 2, ly - 5, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, ly - 5, 2, 2);
      break;
    }
  }

  // Crisp selection bracket when rearranging in Decor mode
  if (isSelected) {
    ctx.fillStyle = '#86efac';
    ctx.fillRect(cx - 12, cy - 18, 3, 1);
    ctx.fillRect(cx - 12, cy - 18, 1, 3);
    ctx.fillRect(cx + 9, cy - 18, 3, 1);
    ctx.fillRect(cx + 11, cy - 18, 1, 3);
    ctx.fillRect(cx - 12, cy + 3, 3, 1);
    ctx.fillRect(cx - 12, cy + 1, 1, 3);
    ctx.fillRect(cx + 9, cy + 3, 3, 1);
    ctx.fillRect(cx + 11, cy + 1, 1, 3);
  }
}
