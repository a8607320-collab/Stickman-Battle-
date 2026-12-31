import { useEffect, useRef } from 'react';
import { getMap } from '../data/maps';
import { drawMap } from '../game/mapRenderer';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../types/game';

interface Props {
  mapId: string;
  className?: string;
}

export function MapPreview({ mapId, className = '' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const map = getMap(mapId);

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(canvas.width / WORLD_WIDTH, canvas.height / WORLD_HEIGHT);
    drawMap(ctx, map, 1.2, 'medium');
    ctx.restore();
  }, [mapId]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={180}
      className={`pixel-render block w-full h-auto ${className}`}
    />
  );
}
