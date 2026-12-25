import { useEffect, useRef } from 'react';
import { drawDecorSprite } from '../engine/decorSprites';
import type { DecorTypeId } from '../types/pond';

interface DecorPreviewProps {
  typeId: DecorTypeId;
  active?: boolean;
  className?: string;
}

export function DecorPreview({ typeId, active = false, className = '' }: DecorPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    drawDecorSprite({
      ctx,
      typeId,
      x: 18,
      y: typeId === 'lotus_lantern' ? 18 : 26,
      elapsed: 1.2,
      isActive: active,
      timeOfDay: typeId === 'lotus_lantern' ? 'night' : 'day',
    });
  }, [typeId, active]);

  return (
    <canvas
      ref={canvasRef}
      width={36}
      height={30}
      className={`pixel-canvas block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
