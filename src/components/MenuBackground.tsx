import { useEffect, useRef } from 'react';
import { drawStickman } from '../game/stickmanRenderer';

export function MenuBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1280;
    const H = 720;
    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;

      // Rich night sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#091142');
      sky.addColorStop(0.45, '#102882');
      sky.addColorStop(1, '#1a55d6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Twinkling pixel stars
      for (let i = 0; i < 48; i++) {
        const sx = (i * 173 + 29) % W;
        const sy = (i * 67 + 19) % 360;
        const alpha = 0.25 + Math.abs(Math.sin(t * 2.1 + i * 0.7)) * 0.75;
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 6 : 4, i % 4 === 0 ? 6 : 4);
      }

      // Drifting pixel clouds
      ctx.fillStyle = 'rgba(120, 170, 255, 0.2)';
      const clouds = [
        { x: 40, y: 200, w: 180 },
        { x: 510, y: 310, w: 150 },
        { x: 1020, y: 180, w: 190 },
      ];
      for (const c of clouds) {
        const cx = ((c.x + t * 10) % (W + 240)) - 120;
        ctx.fillRect(cx, c.y, c.w, 26);
        ctx.fillRect(cx + 22, c.y - 20, c.w * 0.65, 22);
        ctx.fillRect(cx + 46, c.y - 36, c.w * 0.35, 18);
      }

      // Full glowing pixel moon
      ctx.save();
      const moonX = 835;
      const moonY = 148;
      ctx.fillStyle = 'rgba(200, 230, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e6f3ff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c5dcf7';
      ctx.fillRect(moonX - 36, moonY - 26, 26, 22);
      ctx.fillRect(moonX + 18, moonY + 12, 30, 24);
      ctx.fillRect(moonX - 10, moonY + 28, 22, 16);
      ctx.restore();

      // Distant mountains & castle silhouette
      ctx.fillStyle = '#122252';
      ctx.fillRect(0, 420, W, 300);
      ctx.fillRect(680, 340, 600, 380);
      ctx.fillRect(740, 240, 360, 200);

      // Castle towers
      const drawTower = (tx: number, ty: number, tw: number, th: number, roofH: number, hasFlag = true) => {
        ctx.fillStyle = '#090a10';
        ctx.fillRect(tx - 4, ty - 4, tw + 8, th + 8);
        ctx.fillStyle = '#252d4f';
        ctx.fillRect(tx, ty, tw, th);
        // Battlements
        ctx.fillStyle = '#364170';
        for (let bx = tx; bx < tx + tw; bx += 18) {
          ctx.fillRect(bx, ty - 12, 12, 14);
        }
        // Roof spire
        ctx.fillStyle = '#161b33';
        ctx.beginPath();
        ctx.moveTo(tx - 10, ty - 10);
        ctx.lineTo(tx + tw / 2, ty - roofH);
        ctx.lineTo(tx + tw + 10, ty - 10);
        ctx.closePath();
        ctx.fill();
        // Glowing amber windows
        ctx.fillStyle = '#ffbf36';
        ctx.fillRect(tx + tw / 2 - 7, ty + 34, 14, 22);
        ctx.fillStyle = '#ffec85';
        ctx.fillRect(tx + tw / 2 - 4, ty + 38, 8, 14);
        // Red flag
        if (hasFlag) {
          ctx.fillStyle = '#090a10';
          ctx.fillRect(tx + tw / 2 - 2, ty - roofH - 28, 4, 28);
          const wave = Math.sin(t * 7 + tx) * 4;
          ctx.fillStyle = '#e11d48';
          ctx.fillRect(tx + tw / 2 + 2, ty - roofH - 28 + wave * 0.3, 28, 14);
        }
      };

      drawTower(760, 290, 56, 200, 74);
      drawTower(900, 200, 84, 300, 110);
      drawTower(1030, 280, 62, 210, 82);
      drawTower(825, 340, 76, 170, 50, false);

      // Background lower island & waterfall
      ctx.fillStyle = '#090a10';
      ctx.fillRect(650, 535, 390, 185);
      ctx.fillStyle = '#6d3c1c';
      ctx.fillRect(654, 548, 382, 172);
      ctx.fillStyle = '#26d626';
      ctx.fillRect(654, 535, 382, 18);

      // Animated pixel waterfall
      ctx.fillStyle = '#1b8cff';
      ctx.fillRect(790, 548, 88, 172);
      ctx.fillStyle = '#85e3ff';
      const wfOffset = (t * 95) % 40;
      for (let wy = 548 + wfOffset; wy < H; wy += 40) {
        ctx.fillRect(804, wy, 12, 20);
        ctx.fillRect(844, (wy + 18) % 160 + 548, 12, 20);
      }
      // Foam at base
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(776, 652 + Math.sin(t * 8) * 3, 116, 12);
      ctx.fillStyle = '#0d5ce6';
      ctx.fillRect(700, 664, 580, 56);

      // Background pixel tree
      const drawTree = (tx: number, ty: number, sc = 1) => {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(sc, sc);
        ctx.fillStyle = '#090a10';
        ctx.fillRect(-16, -90, 32, 90);
        ctx.fillStyle = '#6e3d1a';
        ctx.fillRect(-11, -86, 22, 86);
        ctx.fillStyle = '#090a10';
        ctx.fillRect(-52, -162, 104, 80);
        ctx.fillRect(-38, -190, 76, 36);
        ctx.fillStyle = '#158f23';
        ctx.fillRect(-47, -157, 94, 70);
        ctx.fillStyle = '#2ad92e';
        ctx.fillRect(-32, -184, 64, 30);
        ctx.fillRect(-44, -154, 84, 24);
        ctx.restore();
      };
      drawTree(790, 536, 0.78);

      // Foreground grassy cliff on left/center
      ctx.fillStyle = '#090a10';
      ctx.fillRect(-10, 526, 800, 200);
      ctx.fillStyle = '#8b4e24';
      ctx.fillRect(0, 548, 784, 176);
      ctx.fillStyle = '#5c2f11';
      for (let bx = 18; bx < 760; bx += 72) {
        ctx.fillRect(bx, 586, 38, 30);
        ctx.fillRect(bx + 26, 636, 42, 34);
      }
      ctx.fillStyle = '#2de024';
      ctx.fillRect(0, 530, 788, 22);
      ctx.fillStyle = '#139610';
      for (let gx = 0; gx < 788; gx += 32) {
        ctx.fillRect(gx, 550, 18, gx % 64 === 0 ? 14 : 8);
      }

      // Left foreground tree & right tree edge
      drawTree(64, 530, 1.32);
      drawTree(1245, 530, 1.25);

      // 4 Iconic Stickman Fighters on the cliff!
      drawStickman(ctx, {
        x: 190,
        y: 530,
        scale: 2.15,
        facing: 1,
        characterId: 'blue',
        anim: 'idle',
        time: t,
        showShadow: true,
      });
      drawStickman(ctx, {
        x: 342,
        y: 530,
        scale: 2.25,
        facing: 1,
        characterId: 'red',
        hatId: 'crown',
        anim: 'idle',
        time: t + 0.6,
        showShadow: true,
      });
      drawStickman(ctx, {
        x: 492,
        y: 530,
        scale: 2.15,
        facing: 1,
        characterId: 'green',
        anim: 'idle',
        time: t + 1.2,
        showShadow: true,
      });
      drawStickman(ctx, {
        x: 636,
        y: 530,
        scale: 2.15,
        facing: 1,
        characterId: 'yellow',
        anim: 'idle',
        time: t + 1.8,
        showShadow: true,
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1280}
      height={720}
      className="absolute inset-0 w-full h-full object-cover pixel-render"
    />
  );
}
