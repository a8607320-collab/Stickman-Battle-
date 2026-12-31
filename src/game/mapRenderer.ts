import type { MapDef, PlatformDef } from '../types/game';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../types/game';

export function getPlatformPos(pl: PlatformDef, elapsedSec: number): { x: number; y: number } {
  if (!pl.moving) return { x: pl.x, y: pl.y };
  const offset = Math.sin(elapsedSec * pl.moving.speed + pl.moving.phase) * pl.moving.amp;
  return {
    x: pl.moving.axis === 'x' ? pl.x + offset : pl.x,
    y: pl.moving.axis === 'y' ? pl.y + offset : pl.y,
  };
}

function drawPixelClouds(ctx: CanvasRenderingContext2D, time: number, color: string, alpha = 0.22) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  const clouds = [
    { x: 100, y: 110, w: 120 },
    { x: 460, y: 78, w: 150 },
    { x: 860, y: 130, w: 130 },
    { x: 1120, y: 90, w: 100 },
  ];
  for (const c of clouds) {
    const cx = ((c.x + time * 8) % (WORLD_WIDTH + 220)) - 110;
    ctx.fillRect(cx, c.y, c.w, 22);
    ctx.fillRect(cx + 18, c.y - 16, c.w * 0.65, 18);
    ctx.fillRect(cx + 38, c.y - 28, c.w * 0.35, 14);
  }
  ctx.restore();
}

function drawHazardStripes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#ffc11a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#151722';
  for (let i = -h; i < w + h; i += 24) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + 12, y + h);
    ctx.lineTo(x + i + 22, y);
    ctx.lineTo(x + i + 10, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDecoration(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, scale = 1, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (kind === 'tree') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-13, -72, 26, 72);
    ctx.fillStyle = '#6e3d1a';
    ctx.fillRect(-9, -68, 18, 68);
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-40, -124, 80, 62);
    ctx.fillRect(-28, -144, 56, 26);
    ctx.fillStyle = '#158f23';
    ctx.fillRect(-36, -120, 72, 54);
    ctx.fillStyle = '#2ad92e';
    ctx.fillRect(-24, -140, 48, 22);
    ctx.fillRect(-32, -118, 64, 18);
  } else if (kind === 'bush') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-28, -22, 56, 22);
    ctx.fillStyle = '#1ca624';
    ctx.fillRect(-24, -18, 48, 18);
    ctx.fillStyle = '#3ef044';
    ctx.fillRect(-18, -22, 36, 10);
  } else if (kind === 'crate') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-24, -48, 48, 48);
    ctx.fillStyle = '#a86524';
    ctx.fillRect(-20, -44, 40, 40);
    ctx.fillStyle = '#733f10';
    ctx.fillRect(-14, -38, 28, 28);
    ctx.strokeStyle = '#c98236';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -38);
    ctx.lineTo(14, -10);
    ctx.moveTo(14, -38);
    ctx.lineTo(-14, -10);
    ctx.stroke();
  } else if (kind === 'torch') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-6, -44, 12, 44);
    ctx.fillStyle = '#5c4b3b';
    ctx.fillRect(-3, -40, 6, 40);
    const flicker = Math.sin(time * 18 + x) * 3;
    ctx.fillStyle = '#ff6a00';
    ctx.fillRect(-9, -62 + flicker, 18, 20);
    ctx.fillStyle = '#fff05e';
    ctx.fillRect(-5, -56 + flicker, 10, 12);
  } else if (kind === 'cactus') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-11, -64, 22, 64);
    ctx.fillRect(-26, -46, 18, 16);
    ctx.fillRect(-26, -58, 12, 22);
    ctx.fillRect(8, -38, 18, 16);
    ctx.fillRect(14, -52, 12, 24);
    ctx.fillStyle = '#25a344';
    ctx.fillRect(-8, -60, 16, 60);
    ctx.fillRect(-23, -55, 8, 22);
    ctx.fillRect(16, -49, 8, 22);
  } else if (kind === 'pillar' || kind === 'ruin') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-18, -76, 36, 76);
    ctx.fillStyle = kind === 'ruin' ? '#636e5d' : '#c99c57';
    ctx.fillRect(-14, -72, 28, 72);
    ctx.fillStyle = kind === 'ruin' ? '#38b54c' : '#e8be76';
    ctx.fillRect(-18, -76, 36, 12);
  } else if (kind === 'crystal') {
    ctx.fillStyle = '#090a10';
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(18, -14);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#53e5ff';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(13, -15);
    ctx.lineTo(7, -2);
    ctx.lineTo(-7, -2);
    ctx.lineTo(-13, -15);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'barrel') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-16, -40, 32, 40);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-12, -36, 24, 32);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-12, -26, 24, 6);
    ctx.fillRect(-12, -12, 24, 6);
  } else if (kind === 'tomb') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-16, -40, 32, 40);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-12, -36, 24, 36);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-6, -24, 12, 4);
    ctx.fillRect(-2, -28, 4, 14);
  } else if (kind === 'banner') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-14, -60, 28, 60);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-3, -64, 6, 64);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-12, -52, 24, 32);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-5, -42, 10, 10);
  } else if (kind === 'lamp') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-4, -76, 8, 76);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-2, -72, 4, 72);
    ctx.fillStyle = '#22f2ff';
    ctx.fillRect(-10, -82, 20, 12);
  } else if (kind === 'antenna') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-5, -90, 10, 90);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-2, -88, 4, 88);
    ctx.fillStyle = Math.sin(time * 6) > 0 ? '#ff2a55' : '#38bdf8';
    ctx.fillRect(-5, -96, 10, 10);
  } else if (kind === 'pipe') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-18, -68, 36, 68);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(-14, -64, 28, 64);
    ctx.fillStyle = '#91ff2e';
    ctx.fillRect(-18, -72, 36, 10);
  }
  ctx.restore();
}

export function drawMap(ctx: CanvasRenderingContext2D, map: MapDef, elapsedSec: number, quality: 'high' | 'medium' | 'low' = 'high') {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  grad.addColorStop(0, map.skyTop);
  grad.addColorStop(0.55, map.skyMid);
  grad.addColorStop(1, map.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Stars for dark maps
  if (['space', 'cyber', 'haunted', 'lava'].includes(map.theme)) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < (quality === 'low' ? 18 : 42); i++) {
      const sx = (i * 197 + 41) % WORLD_WIDTH;
      const sy = (i * 89 + 23) % 340;
      const sz = i % 3 === 0 ? 4 : 2;
      ctx.globalAlpha = 0.35 + Math.abs(Math.sin(elapsedSec * 2 + i)) * 0.65;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  // Sun / Moon pixel disc
  const sunX = map.theme === 'lava' ? 640 : map.theme === 'haunted' ? 930 : 250;
  const sunY = map.theme === 'lava' ? 250 : 140;
  const sunR = map.theme === 'lava' ? 115 : 68;
  ctx.save();
  ctx.fillStyle = map.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  if (map.theme === 'lava') {
    // Striped sunset sun lines matching reference image
    ctx.fillStyle = map.skyMid;
    for (let y = sunY + 18; y < sunY + sunR; y += 18) {
      ctx.fillRect(sunX - sunR, y, sunR * 2, 7);
    }
  }
  ctx.restore();

  // Clouds
  if (quality !== 'low') {
    drawPixelClouds(ctx, elapsedSec, '#ffffff', map.theme === 'cyber' || map.theme === 'space' ? 0.08 : 0.2);
  }

  // Distant silhouette horizon (parallax-feel)
  ctx.fillStyle = 'rgba(10, 14, 34, 0.32)';
  for (let i = 0; i < 16; i++) {
    const bw = 64 + ((i * 29) % 58);
    const bh = 90 + ((i * 53) % 190);
    const bx = i * 86 - 10;
    ctx.fillRect(bx, WORLD_HEIGHT - bh - 90, bw, bh + 90);
    if (map.theme === 'cyber' || map.theme === 'haunted') {
      ctx.fillStyle = map.theme === 'cyber' ? 'rgba(56,248,255,0.22)' : 'rgba(255,196,60,0.35)';
      for (let wy = WORLD_HEIGHT - bh - 68; wy < WORLD_HEIGHT - 130; wy += 28) {
        ctx.fillRect(bx + 14, wy, 10, 12);
        if (bw > 78) ctx.fillRect(bx + bw - 26, wy, 10, 12);
      }
      ctx.fillStyle = 'rgba(10, 14, 34, 0.32)';
    }
  }

  // Decorations behind platforms
  for (const d of map.decorations) {
    drawDecoration(ctx, d.kind, d.x, d.y, d.scale ?? 1, elapsedSec);
  }

  // Platforms
  for (const pl of map.platforms) {
    const pos = getPlatformPos(pl, elapsedSec);
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);

    // Chains for hanging platforms
    if (pl.kind === 'hanging') {
      ctx.fillStyle = '#090a10';
      ctx.fillRect(x + 28, 0, 10, y);
      ctx.fillRect(x + pl.w - 38, 0, 10, y);
      ctx.fillStyle = '#5c6680';
      for (let cy = 0; cy < y; cy += 18) {
        ctx.fillRect(x + 30, cy, 6, 12);
        ctx.fillRect(x + pl.w - 36, cy, 6, 12);
      }
    }

    // Thick black arcade border
    ctx.fillStyle = '#090a10';
    ctx.fillRect(x - 4, y - 4, pl.w + 8, pl.h + 8);

    // Main block body
    ctx.fillStyle = pl.kind === 'bridge' ? '#8c4f1d' : pl.kind === 'bouncy' ? '#0e7490' : map.groundMain;
    ctx.fillRect(x, y, pl.w, pl.h);

    // Pixel texture shading blocks
    ctx.fillStyle = pl.kind === 'bridge' ? '#592e0d' : pl.kind === 'bouncy' ? '#083344' : map.groundShade;
    for (let tx = x + 8; tx < x + pl.w - 16; tx += 36) {
      for (let ty = y + 22; ty < y + pl.h - 10; ty += 30) {
        ctx.fillRect(tx, ty, 20, 12);
      }
    }

    // Top lip (grass / snow / hazard / bounce)
    if (pl.hazardStripe) {
      drawHazardStripes(ctx, x, y, pl.w, 14);
    } else if (pl.kind === 'bouncy') {
      ctx.fillStyle = '#38f8ff';
      ctx.fillRect(x, y, pl.w, 12);
      ctx.fillStyle = '#ffffff';
      for (let bx = x + 14; bx < x + pl.w - 14; bx += 32) {
        ctx.fillRect(bx, y + 3, 14, 4);
      }
    } else if (pl.kind === 'bridge') {
      ctx.fillStyle = '#c47b35';
      ctx.fillRect(x, y, pl.w, 10);
    } else {
      ctx.fillStyle = map.groundTop;
      ctx.fillRect(x, y, pl.w, 14);
      // Pixel grass/snow overhangs
      for (let gx = x; gx < x + pl.w - 12; gx += 22) {
        ctx.fillRect(gx, y + 14, 12, (gx % 44 === 0) ? 8 : 4);
      }
    }
  }

  // Hazards (lava, acid, laser)
  for (const hz of map.hazards) {
    if (hz.kind === 'void') continue;
    if (hz.kind === 'lava') {
      ctx.fillStyle = '#ff4800';
      ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
      ctx.fillStyle = '#ffb319';
      for (let lx = hz.x; lx < hz.x + hz.w; lx += 36) {
        const wave = Math.sin(elapsedSec * 5 + lx * 0.05) * 4;
        ctx.fillRect(lx, hz.y + wave, 28, 14);
      }
      ctx.fillStyle = '#fff59c';
      for (let lx = hz.x + 12; lx < hz.x + hz.w; lx += 72) {
        const wave = Math.cos(elapsedSec * 4 + lx * 0.08) * 5;
        ctx.fillRect(lx, hz.y + 4 + wave, 18, 6);
      }
    } else if (hz.kind === 'acid') {
      ctx.fillStyle = '#4be01b';
      ctx.fillRect(hz.x, hz.y, hz.w, hz.h);
      ctx.fillStyle = '#c8ff59';
      for (let ax = hz.x; ax < hz.x + hz.w; ax += 32) {
        const b = Math.sin(elapsedSec * 6 + ax * 0.07) * 4;
        ctx.fillRect(ax, hz.y + b, 20, 10);
      }
    } else if (hz.kind === 'laser') {
      ctx.fillStyle = 'rgba(255, 30, 80, 0.35)';
      ctx.fillRect(hz.x, hz.y - 8, hz.w, 26);
      ctx.fillStyle = '#ff245e';
      ctx.fillRect(hz.x, hz.y, hz.w, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hz.x, hz.y + 3, hz.w, 5);
    }
  }
}
