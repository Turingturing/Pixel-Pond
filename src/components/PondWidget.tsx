import {
  CloudRain,
  Fish,
  Flower2,
  Hand,
  Leaf,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MoveHorizontal,
  Music,
  Pin,
  PinOff,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BGM_TRACKS } from '../audio/pondAudio';
import { FOOD_INFO } from '../data/species';
import { POND_H, POND_W, PondEngine } from '../engine/pondEngine';
import type {
  AdoptedCreature,
  FoodType,
  HoveredCreatureInfo,
  InteractionMode,
  PlacedDecor,
  PondSettings,
  TimeOfDay,
  WeatherType,
  WidgetSizePreset,
} from '../types/pond';

interface PondWidgetProps {
  adopted: AdoptedCreature[];
  placedDecor: PlacedDecor[];
  maxCapacity: number;
  settings: PondSettings;
  mode: InteractionMode;
  onModeChange: (mode: InteractionMode) => void;
  adoptionOpen: boolean;
  onToggleAdoption: () => void;
  onOpenDecorTab: () => void;
  onUpdateSettings: (patch: Partial<PondSettings>) => void;
  onCreatureStatsChange: (uid: string, affinity: number, hunger: number) => void;
  onMoveDecor: (uid: string, nextX: number) => void;
  onSfx: (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => void;
  onMinimize: () => void;
  onDragStart: (e: React.PointerEvent<HTMLDivElement>) => void;
}

const WIDTH_BY_PRESET: Record<WidgetSizePreset, number> = {
  mini: 432,
  standard: 576,
  wide: 720,
};

const NEXT_SIZE: Record<WidgetSizePreset, WidgetSizePreset> = {
  mini: 'standard',
  standard: 'wide',
  wide: 'mini',
};

const SIZE_LABELS: Record<WidgetSizePreset, string> = {
  mini: '迷你',
  standard: '标准',
  wide: '宽屏',
};

export function PondWidget({
  adopted,
  placedDecor,
  maxCapacity,
  settings,
  mode,
  onModeChange,
  adoptionOpen,
  onToggleAdoption,
  onOpenDecorTab,
  onUpdateSettings,
  onCreatureStatsChange,
  onMoveDecor,
  onSfx,
  onMinimize,
  onDragStart,
}: PondWidgetProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PondEngine | null>(null);
  const statsCbRef = useRef(onCreatureStatsChange);
  statsCbRef.current = onCreatureStatsChange;
  const moveDecorCbRef = useRef(onMoveDecor);
  moveDecorCbRef.current = onMoveDecor;
  const sfxCbRef = useRef(onSfx);
  sfxCbRef.current = onSfx;

  const [foodType, setFoodType] = useState<FoodType>('floating');
  const [hovered, setHovered] = useState<HoveredCreatureInfo | null>(null);
  const [openPopover, setOpenPopover] = useState<'none' | 'atmosphere' | 'audio'>('none');
  const isPointerDownRef = useRef(false);
  const lastDragFeedRef = useRef(0);

  // Initialize PondEngine once (audio is managed cleanly at App level so BGM persists when minimized)
  useEffect(() => {
    const engine = new PondEngine({
      onSfx: (kind) => sfxCbRef.current(kind),
      onCreatureStatsChange: (uid, affinity, hunger) => {
        statsCbRef.current(uid, affinity, hunger);
      },
      onHoverChange: (info) => setHovered(info),
      onMoveDecor: (uid, nextX) => {
        moveDecorCbRef.current(uid, nextX);
      },
    });
    engineRef.current = engine;

    return () => {
      engineRef.current = null;
    };
  }, []);

  // Sync placed decor into engine
  useEffect(() => {
    engineRef.current?.syncPlacedDecor(placedDecor);
  }, [placedDecor]);

  // Sync adopted creatures into engine
  useEffect(() => {
    engineRef.current?.syncAdoptedCreatures(adopted);
  }, [adopted]);

  // Sync weather & time of day
  useEffect(() => {
    engineRef.current?.setWeather(settings.weather);
  }, [settings.weather]);

  useEffect(() => {
    engineRef.current?.setTimeOfDay(settings.timeOfDay);
  }, [settings.timeOfDay]);

  // Ultra-low-CPU animation loop (pauses cleanly when tab hidden, respects 30fps / 60fps setting)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastRender = performance.now();
    const minFrameMs = settings.lowPowerMode ? 1000 / 30 : 1000 / 60;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (document.hidden) {
        lastRender = now;
        return;
      }
      const deltaMs = now - lastRender;
      if (deltaMs < minFrameMs) return;
      lastRender = now;

      const engine = engineRef.current;
      if (!engine) return;
      engine.step(deltaMs / 1000);
      engine.render(ctx);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [settings.lowPowerMode]);

  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: (e.clientX - rect.left) / rect.width,
      ny: (e.clientY - rect.top) / rect.height,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny } = getNormalizedCoords(e);
    engineRef.current?.handlePointerMove(nx, ny, mode);

    if (isPointerDownRef.current && mode === 'feed') {
      const now = performance.now();
      if (now - lastDragFeedRef.current > 180) {
        lastDragFeedRef.current = now;
        engineRef.current?.handleClick(nx, ny, 'feed', foodType);
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (openPopover !== 'none') setOpenPopover('none');
    isPointerDownRef.current = true;
    const { nx, ny } = getNormalizedCoords(e);
    engineRef.current?.handleClick(nx, ny, mode, foodType);
    lastDragFeedRef.current = performance.now();
  };

  const handleCanvasPointerUp = () => {
    isPointerDownRef.current = false;
    engineRef.current?.handlePointerUp();
  };

  const handleScatterFeast = () => {
    engineRef.current?.scatterFeast(foodType);
  };

  const widgetWidth = WIDTH_BY_PRESET[settings.sizePreset];
  const isCompact = settings.sizePreset === 'mini';

  return (
    <section
      style={{ width: `min(${widgetWidth}px, 94vw)` }}
      className="relative flex flex-col rounded-xl bg-[#182223]/95 border border-[#344948] shadow-[0_24px_64px_rgba(0,0,0,0.52)] select-none overflow-visible"
      aria-label="像素小池塘桌面挂件"
    >
      {/* Windows-Style Compact Pixel Title Bar */}
      <div
        onPointerDown={(e) => {
          if (settings.pinned) return;
          if ((e.target as HTMLElement).closest('button')) return;
          onDragStart(e);
        }}
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b border-[#283939] rounded-t-xl bg-[#141d1e]/95 ${
          settings.pinned ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect x="2" y="10" width="12" height="3" fill="#3d8f52" />
            <rect x="4" y="9" width="8" height="1" fill="#65b867" />
            <rect x="5" y="6" width="6" height="4" fill="#f472b6" />
            <rect x="7" y="4" width="2" height="5" fill="#fbcfe8" />
            <rect x="7" y="7" width="2" height="2" fill="#fde047" />
          </svg>
          <span className="font-pixel text-[13px] tracking-wide text-[#ecf6f4] whitespace-nowrap">
            像素小池塘
          </span>
          <span className="text-[11px] text-[#7f9c97] font-mono-tabular whitespace-nowrap">
            {adopted.length}/{maxCapacity}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateSettings({ lowPowerMode: !settings.lowPowerMode })}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
              settings.lowPowerMode
                ? 'text-[#86d9be] bg-[#1e3432] hover:bg-[#25403d]'
                : 'text-[#9ab4af] hover:text-[#ecf6f4] hover:bg-[#243435]'
            }`}
            title={
              settings.lowPowerMode
                ? '当前 30fps 节能低功耗模式，点击切换 60fps'
                : '当前 60fps 丝滑模式，点击切换 30fps 节能'
            }
          >
            <Leaf className="w-3 h-3" />
            <span>{settings.lowPowerMode ? '节能' : '60帧'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ sizePreset: NEXT_SIZE[settings.sizePreset] })}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-[#9ab4af] hover:text-[#ecf6f4] hover:bg-[#243435] transition-colors whitespace-nowrap cursor-pointer"
            title="切换挂件窗口大小"
          >
            {settings.sizePreset === 'wide' ? (
              <Minimize2 className="w-3 h-3" />
            ) : (
              <Maximize2 className="w-3 h-3" />
            )}
            <span>{SIZE_LABELS[settings.sizePreset]}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ pinned: !settings.pinned })}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              settings.pinned
                ? 'text-[#f3d179] bg-[#2f2c1f]'
                : 'text-[#8ea8a3] hover:text-[#ecf6f4] hover:bg-[#243435]'
            }`}
            title={settings.pinned ? '已锁定位置（点击解锁拖动）' : '固定窗口位置'}
            aria-label={settings.pinned ? '解锁挂件位置' : '固定挂件位置'}
          >
            {settings.pinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onMinimize}
            className="p-1.5 rounded text-[#8ea8a3] hover:text-[#a7f3d0] hover:bg-[#243435] transition-colors cursor-pointer"
            title="最小化为潜水镜悬浮气泡"
            aria-label="最小化为悬浮气泡"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Pixel Pond Canvas Container */}
      <div className="relative w-full aspect-[16/10] bg-[#11262c] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={POND_W}
          height={POND_H}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={() => {
            isPointerDownRef.current = false;
            engineRef.current?.handlePointerLeave();
          }}
          className={`pixel-canvas block w-full h-full touch-none ${
            mode === 'feed'
              ? 'cursor-crosshair'
              : mode === 'decor'
                ? 'cursor-ew-resize'
                : 'cursor-pointer'
          }`}
        />

        {/* Subtle Decor Mode Banner (top-center, never covers fish or decor) */}
        {mode === 'decor' && (
          <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-md bg-[#111b1c]/88 border border-[#3a5c56] text-[11px] text-[#c9f0e4] whitespace-nowrap">
            左右拖动池塘内的器物或水草调整摆放位置
          </div>
        )}

        {/* Subtle Creature Hover Tooltip */}
        {hovered && mode !== 'decor' && (
          <div
            style={{
              left: `${Math.min(82, Math.max(18, hovered.screenX * 100))}%`,
              top: `${Math.max(14, hovered.screenY * 100 - 11)}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2.5 py-1 rounded-md bg-[#111b1c]/90 border border-[#3a5452] shadow-lg text-center whitespace-nowrap z-10"
          >
            <div className="text-[11px] font-medium text-[#f2faf8] leading-tight">
              {hovered.name}
              <span className="text-[#8ba8a2] font-normal"> · {hovered.speciesName}</span>
            </div>
            <div className="text-[10px] text-[#a9cbc4] font-mono-tabular leading-tight mt-0.5">
              {hovered.moodText} · 亲密 {hovered.affinity}
            </div>
          </div>
        )}
      </div>

      {/* Atmosphere Popover (Weather & Time of Day) */}
      {openPopover === 'atmosphere' && (
        <div className="absolute right-3 bottom-12 z-30 w-[256px] p-3 rounded-lg bg-[#162021]/98 border border-[#364d4c] shadow-2xl text-xs text-[#e6f1ee]">
          <div className="text-[11px] text-[#8ba8a2] mb-1.5">池塘天气</div>
          <div className="grid grid-cols-3 gap-1 mb-3">
            {(
              [
                ['clear', '晴朗', Sun],
                ['rain', '微雨', CloudRain],
                ['petals', '落樱', Flower2],
              ] as Array<[WeatherType, string, typeof Sun]>
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateSettings({ weather: id })}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                  settings.weather === id
                    ? 'bg-[#2d6a5f] text-[#f3fcf9]'
                    : 'bg-[#1f2e2f] text-[#9eb8b3] hover:text-[#eef7f5]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="text-[11px] text-[#8ba8a2] mb-1.5">昼夜光线</div>
          <div className="grid grid-cols-5 gap-1">
            {(
              [
                ['auto', '自动', Sparkles],
                ['dawn', '清晨', Sunrise],
                ['day', '晴昼', Sun],
                ['dusk', '暮色', Sunset],
                ['night', '萤夜', Moon],
              ] as Array<[TimeOfDay, string, typeof Sun]>
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateSettings({ timeOfDay: id })}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md text-[10px] transition-colors cursor-pointer ${
                  settings.timeOfDay === id
                    ? 'bg-[#2d6a5f] text-[#f3fcf9]'
                    : 'bg-[#1f2e2f] text-[#9eb8b3] hover:text-[#eef7f5]'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Audio / BGM Popover */}
      {openPopover === 'audio' && (
        <div className="absolute right-3 bottom-12 z-30 w-[248px] p-3 rounded-lg bg-[#162021]/98 border border-[#364d4c] shadow-2xl text-xs text-[#e6f1ee]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#8ba8a2]">背景音乐</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ bgmEnabled: !settings.bgmEnabled })}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                settings.bgmEnabled
                  ? 'bg-[#2d6a5f] text-[#f3fcf9]'
                  : 'bg-[#243435] text-[#9ab4af]'
              }`}
            >
              {settings.bgmEnabled ? '播放中' : '已暂停'}
            </button>
          </div>

          <div className="space-y-1 mb-3">
            {BGM_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onUpdateSettings({ bgmTrack: track.id, bgmEnabled: true })}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                  settings.bgmTrack === track.id
                    ? 'bg-[#264642] text-[#f2faf8]'
                    : 'bg-[#1d2a2b] text-[#9cb5b0] hover:text-[#eef7f5]'
                }`}
              >
                <span className="font-medium">{track.name}</span>
                <span className="text-[10px] text-[#89a6a0]">{track.mood}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#283939]">
            <div className="flex items-center gap-1.5 flex-1">
              <Volume2 className="w-3.5 h-3.5 text-[#8ea8a3] shrink-0" />
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) / 100 })}
                aria-label="调节音量"
                className="w-full accent-[#48a895] h-1 cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ sfxEnabled: !settings.sfxEnabled })}
              className={`px-2 py-1 rounded text-[11px] whitespace-nowrap cursor-pointer ${
                settings.sfxEnabled
                  ? 'bg-[#233a38] text-[#bfe5dc]'
                  : 'bg-[#1e292a] text-[#7a9490]'
              }`}
            >
              音效 {settings.sfxEnabled ? '开' : '关'}
            </button>
          </div>
        </div>
      )}

      {/* Slim Bottom Control Dock */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 bg-[#141d1e]/95 border-t border-[#283939] rounded-b-xl">
        {/* Left: Interact / Feed / Decor Tool Switcher */}
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#0f1617] border border-[#243434] shrink-0">
            <button
              type="button"
              onClick={() => onModeChange('pet')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'pet'
                  ? 'bg-[#2a4d47] text-[#f2faf8]'
                  : 'text-[#8ea8a3] hover:text-[#dceae7]'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>逗弄</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('feed')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'feed'
                  ? 'bg-[#2d6a5f] text-[#f2faf8]'
                  : 'text-[#8ea8a3] hover:text-[#dceae7]'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>喂食</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onModeChange(mode === 'decor' ? 'pet' : 'decor');
                if (mode !== 'decor') onOpenDecorTab();
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'decor'
                  ? 'bg-[#2d6a5f] text-[#f2faf8]'
                  : 'text-[#8ea8a3] hover:text-[#dceae7]'
              }`}
              title="布置与拖动水草、宝箱、珊瑚、花瓶和气泡石"
            >
              <MoveHorizontal className="w-3.5 h-3.5" />
              <span>布置</span>
            </button>
          </div>

          {mode === 'feed' && (
            <div className="flex items-center gap-1">
              {(['floating', 'sinking', 'treat'] as FoodType[]).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFoodType(ft)}
                  title={FOOD_INFO[ft].description}
                  className={`px-1.5 py-1 rounded-md text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                    foodType === ft
                      ? 'bg-[#2b4241] text-[#f5fbf9] border border-[#497570]'
                      : 'text-[#92ada8] hover:text-[#e6f1ee] hover:bg-[#1e2c2d] border border-transparent'
                  }`}
                >
                  {FOOD_INFO[ft].shortLabel}
                </button>
              ))}
              {!isCompact && (
                <button
                  type="button"
                  onClick={handleScatterFeast}
                  className="px-2 py-1 rounded-md text-[11px] bg-[#2a3f3d] hover:bg-[#34504d] text-[#d5f0e8] transition-colors whitespace-nowrap cursor-pointer"
                  title="向池塘均匀撒入一把当前食物"
                >
                  撒一把
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Adoption & Decor Panel, Atmosphere, Music */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenPopover('none');
              onToggleAdoption();
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              adoptionOpen
                ? 'bg-[#2d6a5f] text-[#f3fcf9]'
                : 'bg-[#1f2e2f] hover:bg-[#273a3b] text-[#d9ece7]'
            }`}
          >
            <Fish className="w-3.5 h-3.5" />
            <span>{isCompact ? '生态' : '图鉴造景'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenPopover((p) => (p === 'atmosphere' ? 'none' : 'atmosphere'))
            }
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              openPopover === 'atmosphere'
                ? 'bg-[#2a4d47] text-[#f2faf8]'
                : 'text-[#9ab4af] hover:text-[#eef7f5] hover:bg-[#223233]'
            }`}
            title="切换天气与昼夜光线"
            aria-label="切换天气与昼夜光线"
          >
            {settings.weather === 'rain' ? (
              <CloudRain className="w-4 h-4" />
            ) : settings.weather === 'petals' ? (
              <Flower2 className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setOpenPopover((p) => (p === 'audio' ? 'none' : 'audio'))}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              openPopover === 'audio' || settings.bgmEnabled
                ? 'bg-[#2a4d47] text-[#a7f3d0]'
                : 'text-[#9ab4af] hover:text-[#eef7f5] hover:bg-[#223233]'
            }`}
            title={settings.bgmEnabled ? '背景音乐播放中（点击调节）' : '打开背景音乐与音效'}
            aria-label="背景音乐与音效设置"
          >
            {settings.bgmEnabled ? (
              <Music className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
