import { CircleDot, Download, FileJson, Maximize2, Monitor, RotateCcw, WifiOff, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PondAudioEngine } from './audio/pondAudio';
import { AdoptionPanel, type PanelTab } from './components/AdoptionPanel';
import { FloatingPondBubble } from './components/FloatingPondBubble';
import { PondWidget } from './components/PondWidget';
import { DECOR_MAP, INITIAL_DECOR } from './data/decor';
import { INITIAL_ADOPTED_SPECIES, SPECIES_MAP } from './data/species';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { downloadPondBackup, downloadWindowsLauncher } from './utils/windowsLauncher';
import type {
  AdoptedCreature,
  DecorTypeId,
  DesktopTheme,
  InteractionMode,
  PlacedDecor,
  PondSettings,
  PondSnapshot,
  SpeciesId,
} from './types/pond';

const STORAGE_CREATURES_V1_KEY = 'pixel_pond_creatures_v1';
const STORAGE_CREATURES_V2_KEY = 'pixel_pond_creatures_v2';
const STORAGE_DECOR_V2_KEY = 'pixel_pond_decor_v2';
const STORAGE_SETTINGS_KEY = 'pixel_pond_settings_v1';
const STORAGE_SNAPSHOTS_KEY = 'pixel_pond_snapshots_v2';
const MAX_CAPACITY = 24;

const DEFAULT_SETTINGS: PondSettings = {
  weather: 'clear',
  timeOfDay: 'auto',
  bgmEnabled: false,
  sfxEnabled: true,
  bgmTrack: 'lotus',
  volume: 0.45,
  lowPowerMode: true,
  sizePreset: 'standard',
  desktopTheme: 'meadow',
  pinned: false,
};

const V1_CLASSIC_SPECIES: SpeciesId[] = [
  'koi',
  'frog',
  'axolotl',
  'pufferfish',
  'duckling',
  'cherry_shrimp',
];

const DESKTOP_BACKGROUNDS: Record<DesktopTheme, { label: string; style: string }> = {
  meadow: {
    label: '林间',
    style:
      'radial-gradient(circle at 22% 18%, rgba(61, 118, 108, 0.24), transparent 52%), radial-gradient(circle at 82% 76%, rgba(45, 92, 86, 0.22), transparent 55%), linear-gradient(160deg, #121c1d 0%, #1a2827 52%, #131d1f 100%)',
  },
  slate: {
    label: '深岩',
    style:
      'radial-gradient(circle at 75% 20%, rgba(71, 104, 133, 0.22), transparent 50%), linear-gradient(155deg, #131920 0%, #1d2630 55%, #12181f 100%)',
  },
  wood: {
    label: '胡桃',
    style:
      'radial-gradient(circle at 26% 24%, rgba(122, 92, 66, 0.22), transparent 55%), linear-gradient(160deg, #1b1613 0%, #261f1a 52%, #181311 100%)',
  },
  midnight: {
    label: '午夜',
    style:
      'radial-gradient(circle at 65% 22%, rgba(68, 79, 130, 0.22), transparent 52%), linear-gradient(165deg, #0e121a 0%, #151c29 55%, #0c1018 100%)',
  },
};

function createCreatureRecord(speciesId: SpeciesId, indexSeed: number): AdoptedCreature {
  const spec = SPECIES_MAP[speciesId];
  const nickname = spec.nicknames[indexSeed % spec.nicknames.length];
  return {
    uid: `${speciesId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    speciesId,
    name: nickname,
    variant: indexSeed % 3,
    affinity: 35 + (indexSeed % 4) * 5,
    hunger: 75 + (indexSeed % 3) * 6,
    adoptedAt: Date.now(),
  };
}

function loadInitialSettings(): PondSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PondSettings>) };
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_SETTINGS;
}

function loadInitialSnapshots(): PondSnapshot[] {
  try {
    const raw = localStorage.getItem(STORAGE_SNAPSHOTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PondSnapshot[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback below
  }

  // Automatically archive the user's v1.0 saved pond (or classic 1.0 preset) into slot 1!
  let v1Creatures: AdoptedCreature[] | null = null;
  try {
    const rawV1 = localStorage.getItem(STORAGE_CREATURES_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as AdoptedCreature[];
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        v1Creatures = parsedV1.filter((c) => c && SPECIES_MAP[c.speciesId]);
      }
    }
  } catch {
    // Ignore parse error
  }

  const archiveCreatures =
    v1Creatures && v1Creatures.length > 0
      ? v1Creatures
      : V1_CLASSIC_SPECIES.map((id, idx) => createCreatureRecord(id, idx));

  return [
    {
      id: 'v1_classic_archive',
      label: '1.0 经典池塘存档',
      savedAt: Date.now(),
      creatures: archiveCreatures,
      decor: [{ uid: 'v1_bubble_stone', typeId: 'bubble_stone', x: 38 }],
      settings: loadInitialSettings(),
    },
  ];
}

function loadInitialCreatures(): AdoptedCreature[] {
  try {
    const rawV2 = localStorage.getItem(STORAGE_CREATURES_V2_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as AdoptedCreature[];
      if (Array.isArray(parsed) && parsed.every((c) => c && SPECIES_MAP[c.speciesId])) {
        return parsed.slice(0, MAX_CAPACITY);
      }
    }
    // If upgrading seamlessly from v1.0, keep user's v1 pets AND welcome the new 2.0 stars!
    const rawV1 = localStorage.getItem(STORAGE_CREATURES_V1_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as AdoptedCreature[];
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        const valid = parsedV1.filter((c) => c && SPECIES_MAP[c.speciesId]);
        const extras: SpeciesId[] = ['octopus', 'cuttlefish', 'crab', 'tadpole'];
        const next = [...valid];
        for (const sid of extras) {
          if (next.length < MAX_CAPACITY && !next.some((c) => c.speciesId === sid)) {
            next.push(createCreatureRecord(sid, next.length));
          }
        }
        return next;
      }
    }
  } catch {
    // Fallback to starter 2.0 ecosystem
  }
  return INITIAL_ADOPTED_SPECIES.map((id, idx) => createCreatureRecord(id, idx));
}

function loadInitialDecor(): PlacedDecor[] {
  try {
    const raw = localStorage.getItem(STORAGE_DECOR_V2_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlacedDecor[];
      if (Array.isArray(parsed) && parsed.every((d) => d && DECOR_MAP[d.typeId])) {
        return parsed;
      }
    }
  } catch {
    // Fallback to starter 2.0 decor
  }
  return INITIAL_DECOR;
}

export default function App() {
  const [adopted, setAdopted] = useState<AdoptedCreature[]>(loadInitialCreatures);
  const [placedDecor, setPlacedDecor] = useState<PlacedDecor[]>(loadInitialDecor);
  const [settings, setSettings] = useState<PondSettings>(loadInitialSettings);
  const [snapshots, setSnapshots] = useState<PondSnapshot[]>(loadInitialSnapshots);
  const [mode, setMode] = useState<InteractionMode>('pet');
  const [minimized, setMinimized] = useState(false);
  const [adoptionOpen, setAdoptionOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<PanelTab>('catalog');
  const [guideOpen, setGuideOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // Shared audio engine lives at App level so BGM continues seamlessly in floating bubble mode
  const audioRef = useRef<PondAudioEngine | null>(null);
  useEffect(() => {
    const audio = new PondAudioEngine();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.setVolume(settings.volume);
    audio.setSfxEnabled(settings.sfxEnabled);
    audio.setTrack(settings.bgmTrack);
    audio.setBgmEnabled(settings.bgmEnabled);
  }, [settings.bgmEnabled, settings.sfxEnabled, settings.bgmTrack, settings.volume]);

  const handlePlaySfx = useCallback(
    (kind: 'plop' | 'chime' | 'splash' | 'bubble' | 'quack' | 'puff' | 'bloom') => {
      audioRef.current?.playSfx(kind);
    },
    [],
  );

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_CREATURES_V2_KEY, JSON.stringify(adopted));
      } catch {
        // Ignore storage quota errors
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [adopted]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DECOR_V2_KEY, JSON.stringify(placedDecor));
    } catch {
      // Ignore storage quota errors
    }
  }, [placedDecor]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SNAPSHOTS_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore storage quota errors
    }
  }, [snapshots]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const maxX = Math.max(120, window.innerWidth * 0.38);
      const maxY = Math.max(80, window.innerHeight * 0.32);
      setOffset({
        x: Math.max(-maxX, Math.min(maxX, ds.originX + dx)),
        y: Math.max(-maxY, Math.min(maxY, ds.originY + dy)),
      });
    };
    const onUp = () => {
      dragStateRef.current.active = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleDragStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        originX: offset.x,
        originY: offset.y,
      };
    },
    [offset.x, offset.y],
  );

  const handleUpdateSettings = useCallback((patch: Partial<PondSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAdopt = useCallback((speciesId: SpeciesId) => {
    setAdopted((prev) => {
      if (prev.length >= MAX_CAPACITY) return prev;
      const sameCount = prev.filter((c) => c.speciesId === speciesId).length;
      return [...prev, createCreatureRecord(speciesId, sameCount + prev.length)];
    });
  }, []);

  const handleRelease = useCallback((uid: string) => {
    setAdopted((prev) => prev.filter((c) => c.uid !== uid));
  }, []);

  const handleRename = useCallback((uid: string, name: string) => {
    setAdopted((prev) => prev.map((c) => (c.uid === uid ? { ...c, name } : c)));
  }, []);

  const handleCreatureStatsChange = useCallback(
    (uid: string, affinity: number, hunger: number) => {
      setAdopted((prev) =>
        prev.map((c) => (c.uid === uid ? { ...c, affinity, hunger } : c)),
      );
    },
    [],
  );

  const handleToggleDecor = useCallback((typeId: DecorTypeId) => {
    setPlacedDecor((prev) => {
      const exists = prev.some((d) => d.typeId === typeId);
      if (exists) {
        return prev.filter((d) => d.typeId !== typeId);
      }
      const def = DECOR_MAP[typeId];
      // Offset gently if another item sits right on defaultX
      let x = def.defaultX;
      if (prev.some((d) => Math.abs(d.x - x) < 16)) {
        x = Math.max(28, Math.min(260, ((x + 36) % 232) + 28));
      }
      return [...prev, { uid: `decor_${typeId}_${Date.now()}`, typeId, x }];
    });
  }, []);

  const handleMoveDecor = useCallback((uid: string, nextX: number) => {
    setPlacedDecor((prev) => prev.map((d) => (d.uid === uid ? { ...d, x: nextX } : d)));
  }, []);

  const handleSaveSnapshot = useCallback(
    (customLabel?: string) => {
      const now = new Date();
      const stamp = now.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const snap: PondSnapshot = {
        id: `snap_${Date.now()}`,
        label: customLabel ?? `2.0 池塘快照 (${stamp})`,
        savedAt: Date.now(),
        creatures: adopted.map((c) => ({ ...c })),
        decor: placedDecor.map((d) => ({ ...d })),
        settings: { ...settings },
      };
      setSnapshots((prev) => {
        const pinnedV1 = prev.filter((s) => s.id === 'v1_classic_archive');
        const others = prev.filter((s) => s.id !== 'v1_classic_archive').slice(0, 4);
        return [snap, ...others, ...pinnedV1];
      });
    },
    [adopted, placedDecor, settings],
  );

  const handleRestoreSnapshot = useCallback(
    (snapshotId: string) => {
      const found = snapshots.find((s) => s.id === snapshotId);
      if (!found) return;
      setAdopted(found.creatures.map((c) => ({ ...c })));
      setPlacedDecor(found.decor.map((d) => ({ ...d })));
      setSettings((prev) => ({ ...prev, ...found.settings }));
    },
    [snapshots],
  );

  const handleDeleteSnapshot = useCallback((snapshotId: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== snapshotId));
  }, []);

  const timeStr = clock.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateStr = clock.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const isMoved = Math.abs(offset.x) > 4 || Math.abs(offset.y) > 4;

  return (
    <div
      style={{ background: DESKTOP_BACKGROUNDS[settings.desktopTheme].style }}
      className="relative flex flex-col w-full h-full overflow-hidden text-[#e6f1ee]"
    >
      {/* Desktop Workspace Stage */}
      <main className="relative flex-1 flex items-center justify-center p-4 pb-16 overflow-hidden">
        <div
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
          }}
          className="flex flex-col lg:flex-row items-center lg:items-start gap-3 will-change-transform"
        >
          {minimized ? (
            <FloatingPondBubble
              adopted={adopted}
              timeOfDay={settings.timeOfDay}
              lowPowerMode={settings.lowPowerMode}
              onSfx={handlePlaySfx}
              onRestore={() => {
                handlePlaySfx('bubble');
                setMinimized(false);
              }}
              onDragStart={handleDragStart}
            />
          ) : (
            <>
              <PondWidget
                adopted={adopted}
                placedDecor={placedDecor}
                maxCapacity={MAX_CAPACITY}
                settings={settings}
                mode={mode}
                onModeChange={setMode}
                adoptionOpen={adoptionOpen}
                onToggleAdoption={() => setAdoptionOpen((v) => !v)}
                onOpenDecorTab={() => {
                  setAdoptionOpen(true);
                  setPanelTab('decor');
                }}
                onUpdateSettings={handleUpdateSettings}
                onCreatureStatsChange={handleCreatureStatsChange}
                onMoveDecor={handleMoveDecor}
                onSfx={handlePlaySfx}
                onMinimize={() => {
                  handlePlaySfx('bubble');
                  setAdoptionOpen(false);
                  setMinimized(true);
                }}
                onDragStart={handleDragStart}
              />

              {adoptionOpen && (
                <AdoptionPanel
                  adopted={adopted}
                  placedDecor={placedDecor}
                  snapshots={snapshots}
                  maxCapacity={MAX_CAPACITY}
                  activeTab={panelTab}
                  onTabChange={setPanelTab}
                  onAdopt={handleAdopt}
                  onRelease={handleRelease}
                  onRename={handleRename}
                  onToggleDecor={handleToggleDecor}
                  onEnterDecorMoveMode={() => setMode('decor')}
                  onSaveSnapshot={handleSaveSnapshot}
                  onRestoreSnapshot={handleRestoreSnapshot}
                  onDeleteSnapshot={handleDeleteSnapshot}
                  onClose={() => setAdoptionOpen(false)}
                />
              )}
            </>
          )}
        </div>

        {/* Windows Desktop Packaging, Install & Download Panel */}
        {guideOpen && (
          <div className="absolute left-4 bottom-16 z-40 w-[356px] max-w-[92vw] p-4 rounded-xl bg-[#162021]/98 border border-[#344948] shadow-2xl text-xs text-[#d6e7e3]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-pixel text-sm text-[#f2faf8]">
                桌面封装与下载
              </h3>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1 rounded text-[#8ea8a3] hover:text-[#f2faf8] hover:bg-[#243435] cursor-pointer"
                aria-label="关闭封装下载面板"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2 mb-3">
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2d6a5f] hover:bg-[#357d70] text-[#f3fcf9] font-medium transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>一键安装为 Windows 桌面应用（支持离线）</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => downloadWindowsLauncher(window.location.href)}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#233a39] hover:bg-[#2b4746] border border-[#385957] text-[#e5f5f1] font-medium transition-colors cursor-pointer"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>下载 Windows 无边框小窗启动器 (.bat)</span>
              </button>

              <button
                type="button"
                onClick={() => downloadPondBackup(adopted, placedDecor, settings)}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#1b292a] hover:bg-[#233435] border border-[#2d4040] text-[#b9d4ce] transition-colors cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>导出当前池塘生态存档 (.json)</span>
              </button>
            </div>

            <ol className="space-y-1.5 text-[11px] leading-relaxed text-[#aec7c2] list-decimal list-inside pt-2.5 border-t border-[#283939]">
              <li>
                先点击对话中的「发布」获得长期地址，再在 Edge / Chrome 浏览器直接安装为离线独立桌面应用，或双击上方下载的 <span className="font-mono-tabular text-[#eef7f5]">.bat</span> 启动器打开无边框桌面小窗。
              </li>
              <li>
                配合 Windows PowerToys 按{' '}
                <span className="font-mono-tabular text-[#eef7f5]">Win + Ctrl + T</span>{' '}
                即可一键置顶悬浮，最小化即化身为潜水镜悬浮气泡。
              </li>
              {isIOS && (
                <li>
                  iPhone / iPad 用户可在 Safari 点击「分享 → 添加到主屏幕」独立运行。
                </li>
              )}
            </ol>
          </div>
        )}

        {/* Quiet Offline Mode Notice */}
        {!isOnline && (
          <div className="fixed top-3 right-3 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2c2519]/95 border border-[#614d2c] text-[11px] text-[#f4d89b] shadow-lg">
            <WifiOff className="w-3.5 h-3.5" />
            <span>离线模式 · 本地生态数据正常运行中</span>
          </div>
        )}
      </main>

      {/* Subtle Windows-Style Bottom Taskbar */}
      <footer className="fixed bottom-0 inset-x-0 h-11 px-4 flex items-center justify-between gap-4 bg-[#101819]/88 backdrop-blur-md border-t border-[#253636] text-xs select-none z-30">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              handlePlaySfx('bubble');
              setMinimized((v) => {
                if (!v) setAdoptionOpen(false);
                return !v;
              });
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              minimized
                ? 'bg-[#2a5c53] text-[#f2faf8]'
                : 'text-[#a8c2bd] hover:text-[#eef7f5] hover:bg-[#1e2c2d]'
            }`}
          >
            {minimized ? (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>展开小池塘</span>
              </>
            ) : (
              <>
                <CircleDot className="w-3.5 h-3.5" />
                <span>最小化气泡</span>
              </>
            )}
          </button>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2d6a5f] hover:bg-[#357d70] text-[#f3fcf9] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>安装桌面应用</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              guideOpen
                ? 'bg-[#284240] text-[#f2faf8]'
                : 'text-[#a8c2bd] hover:text-[#eef7f5] hover:bg-[#1e2c2d]'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">封装与下载</span>
            <span className="md:hidden">下载</span>
          </button>

          {isMoved && (
            <button
              type="button"
              onClick={() => setOffset({ x: 0, y: 0 })}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[#95b2ac] hover:text-[#eef7f5] hover:bg-[#1e2c2d] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>居中复位</span>
            </button>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1 text-[11px] text-[#8ba8a2]">
          <span className="mr-1">桌面底色</span>
          {(Object.keys(DESKTOP_BACKGROUNDS) as DesktopTheme[]).map((themeKey) => (
            <button
              key={themeKey}
              type="button"
              onClick={() => handleUpdateSettings({ desktopTheme: themeKey })}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                settings.desktopTheme === themeKey
                  ? 'bg-[#263d3b] text-[#eff8f6]'
                  : 'text-[#8ba8a2] hover:text-[#dceae7] hover:bg-[#1b2829]'
              }`}
            >
              {DESKTOP_BACKGROUNDS[themeKey].label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-right font-mono-tabular leading-tight shrink-0">
          <span className="text-[12px] text-[#dceae7]">{timeStr}</span>
          <span className="hidden sm:inline text-[11px] text-[#7f9c97]">{dateStr}</span>
        </div>
      </footer>
    </div>
  );
}
