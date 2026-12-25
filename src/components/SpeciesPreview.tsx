import { useEffect, useRef } from 'react';
import { drawCreatureSprite } from '../engine/pixelSprites';
import type { SpeciesId } from '../types/pond';

interface SpeciesPreviewProps {
  speciesId: SpeciesId;
  variant?: number;
  animate?: boolean;
  className?: string;
}

export function SpeciesPreview({
  speciesId,
  variant = 0,
  animate = false,
  className = '',
}: SpeciesPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0.6;

    const renderFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      drawCreatureSprite({
        ctx,
        speciesId,
        x: 15,
        y: 12,
        facing: 1,
        phase,
        variant,
        reactKind: 'none',
        reactTimer: 0,
        hopZ: 0,
        timeOfDay: 'day',
      });
    };

    renderFrame();

    if (!animate) return;

    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 1 / 15) {
        phase += dt * 1.8;
        renderFrame();
        last = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [speciesId, variant, animate]);

  return (
    <canvas
      ref={canvasRef}
      width={30}
      height={24}
      className={`pixel-canvas block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
