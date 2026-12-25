import { Maximize2, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BUBBLE_RES,
  type BubbleCameoInfo,
  BubbleLensEngine,
} from '../engine/bubbleLensEngine';
import type { AdoptedCreature, TimeOfDay } from '../types/pond';

interface FloatingPondBubbleProps {
  adopted: AdoptedCreature[];
  timeOfDay: TimeOfDay;
  lowPowerMode: boolean;
  onSfx: (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => void;
  onRestore: () => void;
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export function FloatingPondBubble({
  adopted,
  timeOfDay,
  lowPowerMode,
  onSfx,
  onRestore,
  onDragStart,
}: FloatingPondBubbleProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BubbleLensEngine | null>(null);
  const sfxRef = useRef(onSfx);
  sfxRef.current = onSfx;

  const [cameo, setCameo] = useState<BubbleCameoInfo | null>(null);
  const [hovered, setHovered] = useState(false);

  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const engine = new BubbleLensEngine(
      (kind) => sfxRef.current(kind),
      (info) => setCameo(info),
    );
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setCreatures(adopted);
  }, [adopted]);

  useEffect(() => {
    engineRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    const minFrameMs = lowPowerMode ? 1000 / 30 : 1000 / 60;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const deltaMs = now - last;
      if (deltaMs < minFrameMs) return;
      last = now;

      const engine = engineRef.current;
      if (!engine) return;
      engine.step(deltaMs / 1000);
      engine.render(ctx);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [lowPowerMode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    downPosRef.current = { x: e.clientX, y: e.clientY };
    onDragStart(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const down = downPosRef.current;
    downPosRef.current = null;
    if (!down) return;
    // Treat as a tap/click only if pointer barely moved (not a drag)
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      engineRef.current?.triggerTapRippleAndCameo();
    }
  };

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex flex-col items-center select-none"
      aria-label="悬浮小池塘气泡"
    >
      {/* Floating Cameo Caption (visible when an animal peeks or when hovering) */}
      <div
        className={`pointer-events-none mb-2 px-2.5 py-1 rounded-md bg-[#121c1d]/92 border border-[#355250] shadow-lg text-center whitespace-nowrap transition-opacity duration-200 ${
          cameo || hovered ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {cameo ? (
          <>
            <div className="text-[11px] font-medium text-[#f2faf8] leading-tight">
              {cameo.name}
              <span className="text-[#8ba8a2] font-normal"> · {cameo.speciesName}</span>
            </div>
            <div className="text-[10px] text-[#9de0ce] leading-tight mt-0.5">
              {cameo.actionText}
            </div>
          </>
        ) : (
          <div className="text-[11px] text-[#b4d0ca]">
            点击气泡唤出伙伴 · 双击展开池塘
          </div>
        )}
      </div>

      {/* Circular Diving-Lens Floating Bubble */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onDoubleClick={onRestore}
        className="bubble-float relative w-[136px] h-[136px] rounded-full p-[5px] bg-gradient-to-br from-[#bfeae6]/45 via-[#3d7c7d]/35 to-[#132a30]/75 shadow-[0_18px_46px_rgba(0,0,0,0.55),inset_0_2px_6px_rgba(255,255,255,0.4)] cursor-grab active:cursor-grabbing transition-transform duration-200 hover:scale-[1.03]"
        title="拖动移动气泡 · 单击召唤伙伴 · 双击展开完整池塘"
      >
        <div className="relative w-full h-full rounded-full overflow-hidden bg-[#13323d] ring-1 ring-[#a7e6e0]/35">
          <canvas
            ref={canvasRef}
            width={BUBBLE_RES}
            height={BUBBLE_RES}
            className="pixel-canvas block w-full h-full"
          />
        </div>
      </div>

      {/* Subtle Hover Controls Beneath Bubble */}
      <div
        className={`mt-2 flex items-center gap-1.5 transition-opacity duration-200 ${
          hovered ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => engineRef.current?.triggerTapRippleAndCameo()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] bg-[#162223]/92 hover:bg-[#223536] border border-[#324a49] text-[#cfe7e2] shadow-md transition-colors whitespace-nowrap cursor-pointer"
        >
          <Sparkles className="w-3 h-3 text-[#86d9be]" />
          <span>唤伙伴</span>
        </button>
        <button
          type="button"
          onClick={onRestore}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] bg-[#26574f]/95 hover:bg-[#2f6b61] border border-[#3d7f74] text-[#f2faf8] shadow-md transition-colors whitespace-nowrap cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
          <span>展开池塘</span>
        </button>
      </div>
    </div>
  );
}
