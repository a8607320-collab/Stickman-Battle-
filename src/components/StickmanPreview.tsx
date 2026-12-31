import { useEffect, useRef } from 'react';
import { drawStickman } from '../game/stickmanRenderer';
import type { AccessoryId, CharacterId, HatId, SkinId, WeaponId } from '../types/game';

interface Props {
  characterId: CharacterId;
  skinId?: SkinId;
  hatId?: HatId;
  accessoryId?: AccessoryId;
  weapon?: WeaponId | 'none';
  anim?: 'idle' | 'run' | 'jump' | 'attack' | 'dash' | 'victory';
  scale?: number;
  width?: number;
  height?: number;
  className?: string;
}

export function StickmanPreview({
  characterId,
  skinId = 'classic',
  hatId = 'none',
  accessoryId = 'none',
  weapon = 'none',
  anim = 'idle',
  scale = 1.45,
  width = 120,
  height = 140,
  className = '',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      drawStickman(ctx, {
        x: width / 2,
        y: height - 18,
        scale,
        facing: 1,
        characterId,
        skinId,
        hatId,
        accessoryId,
        weapon,
        anim,
        time: t,
        attackProgress: anim === 'attack' ? (t * 2) % 1 : 0,
        showShadow: true,
      });
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, skinId, hatId, accessoryId, weapon, anim, scale, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`pixel-render block ${className}`}
    />
  );
}
