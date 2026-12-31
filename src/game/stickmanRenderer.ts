import type { AccessoryId, CharacterId, HatId, SkinId, WeaponId } from '../types/game';
import { getCharacter } from '../data/characters';

export interface StickmanPose {
  x: number;
  y: number; // feet center y
  scale?: number;
  facing?: 1 | -1;
  characterId: CharacterId;
  skinId?: SkinId;
  hatId?: HatId;
  accessoryId?: AccessoryId;
  weapon?: WeaponId | 'none';
  anim?: 'idle' | 'run' | 'jump' | 'fall' | 'attack' | 'dash' | 'victory';
  time?: number;
  attackProgress?: number; // 0..1
  hitFlash?: boolean;
  hpRatio?: number;
  showShadow?: boolean;
}

function drawOutlinedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string,
  outline = '#090a10'
) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Black arcade outline
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 6;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Inner vibrant fill
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawStickman(ctx: CanvasRenderingContext2D, p: StickmanPose) {
  const ch = getCharacter(p.characterId);
  const scale = p.scale ?? 1;
  const facing = p.facing ?? 1;
  const t = p.time ?? 0;
  const anim = p.anim ?? 'idle';
  const skin = p.skinId ?? 'classic';
  const hat = p.hatId ?? 'none';
  const acc = p.accessoryId ?? 'none';
  const weapon = p.weapon ?? 'none';
  const atk = p.attackProgress ?? 0;

  const bodyColor = p.hitFlash ? '#ffffff' : ch.body;
  const outlineColor = skin === 'shadow' && !p.hitFlash ? '#2b1348' : '#090a10';

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  if (p.showShadow) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(-16, -2, 32, 6);
  }

  // Aura accessory behind body
  if (acc === 'aura') {
    const pulse = 1 + Math.sin(t * 7) * 0.12;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = ch.highlight;
    ctx.beginPath();
    ctx.ellipse(0, -30, 22 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = ch.highlight;
    ctx.lineWidth = 2;
    ctx.strokeRect(-18 * pulse, -58 * pulse, 36 * pulse, 56 * pulse);
    ctx.restore();
  }

  // Pose joint offsets (relative to feet at 0,0)
  const bob = anim === 'idle' ? Math.sin(t * 4.5) * 1.8 : anim === 'run' ? Math.abs(Math.sin(t * 14)) * -3.5 : 0;
  let hipY = -22 + bob;
  let shoulderY = -39 + bob;
  let headY = -51 + bob;
  let torsoLean = 0;

  let lFootX = -9, lFootY = -2;
  let rFootX = 9, rFootY = -2;
  let lKneeX = -6, lKneeY = -12;
  let rKneeX = 6, rKneeY = -12;

  let lHandX = -13, lHandY = -28 + bob;
  let rHandX = 14, rHandY = -30 + bob;

  if (anim === 'run') {
    const s = Math.sin(t * 14);
    torsoLean = 4;
    lFootX = s * 13;
    lFootY = -2 - Math.max(0, -s) * 6;
    rFootX = -s * 13;
    rFootY = -2 - Math.max(0, s) * 6;
    lKneeX = s * 7;
    lKneeY = -12;
    rKneeX = -s * 7;
    rKneeY = -12;
    lHandX = -s * 12;
    lHandY = -28 + Math.abs(s) * 3;
    rHandX = weapon !== 'none' ? 17 : s * 12;
    rHandY = weapon !== 'none' ? -33 : -29 + Math.abs(s) * 3;
  } else if (anim === 'jump') {
    torsoLean = 2;
    lFootX = -10;
    lFootY = -8;
    lKneeX = -13;
    lKneeY = -17;
    rFootX = 7;
    rFootY = -10;
    rKneeX = 12;
    rKneeY = -19;
    lHandX = -15;
    lHandY = -42;
    rHandX = weapon !== 'none' ? 18 : 14;
    rHandY = weapon !== 'none' ? -36 : -45;
  } else if (anim === 'fall') {
    lFootX = -11;
    lFootY = -3;
    rFootX = 10;
    rFootY = -6;
    lHandX = -16;
    lHandY = -45;
    rHandX = weapon !== 'none' ? 18 : 15;
    rHandY = weapon !== 'none' ? -35 : -46;
  } else if (anim === 'dash') {
    torsoLean = 10;
    lFootX = -18;
    lFootY = -10;
    rFootX = -4;
    rFootY = -6;
    lHandX = -18;
    lHandY = -36;
    rHandX = 20;
    rHandY = -36;
  } else if (anim === 'victory') {
    const cheer = Math.abs(Math.sin(t * 9)) * 6;
    hipY -= cheer;
    shoulderY -= cheer;
    headY -= cheer;
    lHandX = -15;
    lHandY = -56 - cheer;
    rHandX = 15;
    rHandY = -56 - cheer;
    lFootX = -10;
    lFootY = -2 - cheer * 0.5;
    rFootX = 10;
    rFootY = -2 - cheer * 0.5;
  }

  if (weapon !== 'none') {
    if (weapon === 'sword') {
      const swing = atk > 0 ? Math.sin(atk * Math.PI) * 1.45 : 0;
      rHandX = 14 + Math.sin(swing) * 8;
      rHandY = -33 - Math.cos(swing) * 3 + swing * 12;
    } else {
      const recoil = atk > 0 ? Math.sin(atk * Math.PI) * 5 : 0;
      rHandX = 16 - recoil;
      rHandY = -34 + bob * 0.5;
      lHandX = 8 - recoil * 0.5;
      lHandY = -32 + bob * 0.5;
    }
  }

  // Back accessories
  if (acc === 'wings') {
    const flap = Math.sin(t * 8) * 3;
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.moveTo(-4, shoulderY + 4);
    ctx.lineTo(-26, shoulderY - 18 + flap);
    ctx.lineTo(-22, shoulderY + 6 + flap);
    ctx.lineTo(-6, shoulderY + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(-4, shoulderY + 5);
    ctx.lineTo(-22, shoulderY - 13 + flap);
    ctx.lineTo(-19, shoulderY + 4 + flap);
    ctx.lineTo(-6, shoulderY + 11);
    ctx.closePath();
    ctx.fill();
  }

  if (acc === 'cape') {
    const wave = Math.sin(t * 9) * 5;
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.moveTo(-3, shoulderY - 1);
    ctx.lineTo(-21, hipY + 16 + wave);
    ctx.lineTo(-6, hipY + 12 + wave * 0.5);
    ctx.lineTo(1, hipY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-3, shoulderY + 1);
    ctx.lineTo(-17, hipY + 13 + wave);
    ctx.lineTo(-6, hipY + 9 + wave * 0.5);
    ctx.lineTo(-1, hipY);
    ctx.closePath();
    ctx.fill();
  }

  if (acc === 'jetpack') {
    ctx.fillStyle = outlineColor;
    ctx.fillRect(-15, shoulderY - 1, 13, 19);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-12, shoulderY + 2, 7, 13);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-11, shoulderY + 15, 5, 4 + Math.random() * 5);
  }

  if (acc === 'scarf') {
    const wave = Math.sin(t * 10) * 4;
    drawOutlinedLimb(ctx, -2, shoulderY + 1, -18, shoulderY + 9 + wave, 4, '#f43f5e', outlineColor);
  }

  // Back arm
  if (weapon === 'none' || weapon === 'sword') {
    drawOutlinedLimb(ctx, torsoLean * 0.6, shoulderY, lHandX, lHandY, 5.5, bodyColor, outlineColor);
  }

  // Legs (two-segment thick pixel stickman style)
  drawOutlinedLimb(ctx, 0, hipY, lKneeX, lKneeY, 6, bodyColor, outlineColor);
  drawOutlinedLimb(ctx, lKneeX, lKneeY, lFootX, lFootY, 6, bodyColor, outlineColor);

  drawOutlinedLimb(ctx, 0, hipY, rKneeX, rKneeY, 6, bodyColor, outlineColor);
  drawOutlinedLimb(ctx, rKneeX, rKneeY, rFootX, rFootY, 6, bodyColor, outlineColor);

  // Torso
  drawOutlinedLimb(ctx, 0, hipY, torsoLean, shoulderY, 7.5, bodyColor, outlineColor);

  // Skin chest overlays
  if (!p.hitFlash) {
    if (skin === 'cyber') {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(torsoLean - 3, shoulderY + 4, 6, 6);
    } else if (skin === 'knight') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(torsoLean - 5, shoulderY - 1, 10, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(torsoLean - 1, shoulderY + 1, 2, 5);
    } else if (skin === 'blaze') {
      ctx.fillStyle = '#ffec6e';
      ctx.fillRect(torsoLean - 3, shoulderY + 4, 6, 7);
    } else if (skin === 'frost') {
      ctx.fillStyle = '#e0faff';
      ctx.fillRect(torsoLean - 4, shoulderY + 2, 8, 5);
    }
  }

  // Shield belt accessory
  if (acc === 'shield_belt') {
    ctx.fillStyle = outlineColor;
    ctx.fillRect(-7, hipY - 3, 14, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-3, hipY - 2, 6, 4);
  }

  // Head with crisp dark outline and pixel sheen
  ctx.fillStyle = outlineColor;
  ctx.beginPath();
  ctx.arc(torsoLean, headY, 12.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(torsoLean, headY, 9.2, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top highlight
  if (!p.hitFlash) {
    ctx.fillStyle = ch.highlight;
    ctx.beginPath();
    ctx.arc(torsoLean - 2.5, headY - 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Visor / eyes for specific characters or skins
  if (!p.hitFlash && (ch.visor || skin === 'cyber' || skin === 'shadow' || hat === 'sunglasses')) {
    ctx.fillStyle = hat === 'sunglasses' ? '#090a10' : (skin === 'shadow' ? '#ff2c55' : '#090a10');
    ctx.fillRect(torsoLean + 1, headY - 2, 9, 4.5);
    if (ch.visor && hat !== 'sunglasses') {
      ctx.fillStyle = ch.visor;
      ctx.fillRect(torsoLean + 2, headY - 1, 7, 2.5);
    }
    if (skin === 'cyber') {
      ctx.fillStyle = '#38f8ff';
      ctx.fillRect(torsoLean + 3, headY - 1, 5, 2);
    }
  }

  // Front arm
  drawOutlinedLimb(ctx, torsoLean, shoulderY + 1, rHandX, rHandY, 5.5, bodyColor, outlineColor);
  if (weapon !== 'none' && weapon !== 'sword') {
    drawOutlinedLimb(ctx, torsoLean - 2, shoulderY + 2, lHandX, lHandY, 4.5, bodyColor, outlineColor);
  }

  // Hats
  const hx = torsoLean;
  const hy = headY;
  if (hat === 'crown') {
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.moveTo(hx - 10, hy - 8);
    ctx.lineTo(hx - 11, hy - 20);
    ctx.lineTo(hx - 4, hy - 14);
    ctx.lineTo(hx, hy - 23);
    ctx.lineTo(hx + 4, hy - 14);
    ctx.lineTo(hx + 11, hy - 20);
    ctx.lineTo(hx + 10, hy - 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffc91f';
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - 10);
    ctx.lineTo(hx - 9, hy - 17);
    ctx.lineTo(hx - 3, hy - 12);
    ctx.lineTo(hx, hy - 19);
    ctx.lineTo(hx + 3, hy - 12);
    ctx.lineTo(hx + 9, hy - 17);
    ctx.lineTo(hx + 8, hy - 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(hx - 2, hy - 13, 4, 3);
  } else if (hat === 'ninja') {
    ctx.fillStyle = outlineColor;
    ctx.fillRect(hx - 12, hy - 8, 24, 7);
    ctx.fillStyle = ch.id === 'green' ? '#0ea533' : '#ef4444';
    ctx.fillRect(hx - 10, hy - 6, 20, 4);
    // Flowing ribbon tails
    const rw = Math.sin(t * 10) * 4;
    ctx.fillRect(hx - 19, hy - 6 + rw * 0.4, 9, 3);
    ctx.fillRect(hx - 17, hy - 2 + rw * 0.8, 8, 3);
  } else if (hat === 'cap') {
    ctx.fillStyle = outlineColor;
    ctx.fillRect(hx - 13, hy - 14, 24, 8);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(hx - 10, hy - 12, 18, 5);
    ctx.fillRect(hx - 15, hy - 9, 8, 3);
  } else if (hat === 'helmet') {
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.arc(hx, hy - 2, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(hx, hy - 2, 10.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(hx - 3, hy - 18, 6, 7);
  } else if (hat === 'wizard') {
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy - 8);
    ctx.lineTo(hx, hy - 30);
    ctx.lineTo(hx + 15, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath();
    ctx.moveTo(hx - 11, hy - 10);
    ctx.lineTo(hx, hy - 26);
    ctx.lineTo(hx + 11, hy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(hx - 8, hy - 12, 16, 3);
  } else if (hat === 'halo') {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(hx, hy - 19 + Math.sin(t * 5) * 1.5, 10, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (hat === 'horns') {
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.moveTo(hx - 9, hy - 8);
    ctx.lineTo(hx - 15, hy - 21);
    ctx.lineTo(hx - 3, hy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + 9, hy - 8);
    ctx.lineTo(hx + 15, hy - 21);
    ctx.lineTo(hx + 3, hy - 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4b1f';
    ctx.fillRect(hx - 11, hy - 15, 4, 4);
    ctx.fillRect(hx + 7, hy - 15, 4, 4);
  }

  // Weapons
  if (weapon === 'pistol') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(rHandX - 2, rHandY - 5, 22, 8);
    ctx.fillRect(rHandX - 2, rHandY, 6, 9);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(rHandX, rHandY - 3, 18, 4);
    if (atk > 0.4) {
      ctx.fillStyle = '#ffe552';
      ctx.fillRect(rHandX + 20, rHandY - 7, 14, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rHandX + 22, rHandY - 4, 8, 6);
    }
  } else if (weapon === 'blaster') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(rHandX - 3, rHandY - 6, 26, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rHandX, rHandY - 3, 20, 4);
    if (atk > 0.4) {
      ctx.fillStyle = '#6efaff';
      ctx.fillRect(rHandX + 23, rHandY - 8, 16, 14);
    }
  } else if (weapon === 'shotgun') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(rHandX - 4, rHandY - 6, 30, 10);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(rHandX - 2, rHandY - 2, 10, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(rHandX + 8, rHandY - 4, 16, 4);
    if (atk > 0.35) {
      ctx.fillStyle = '#ff981a';
      ctx.fillRect(rHandX + 26, rHandY - 12, 20, 22);
      ctx.fillStyle = '#fff59c';
      ctx.fillRect(rHandX + 28, rHandY - 7, 12, 12);
    }
  } else if (weapon === 'sword') {
    ctx.save();
    ctx.translate(rHandX, rHandY);
    const angle = atk > 0 ? -1.4 + atk * 3.1 : -0.55;
    ctx.rotate(angle);
    ctx.fillStyle = '#090a10';
    ctx.fillRect(-3, -36, 8, 38);
    ctx.fillRect(-9, -4, 20, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-1, -33, 4, 29);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, -2, 14, 3);
    ctx.restore();
    if (atk > 0.25 && atk < 0.85) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(rHandX, rHandY, 34, -1.2, 0.9);
      ctx.stroke();
    }
  }

  ctx.restore();
}
