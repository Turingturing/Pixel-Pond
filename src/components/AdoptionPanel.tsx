import { Archive, Check, Minus, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DECOR_CATALOG } from '../data/decor';
import { FOOD_INFO, HABITAT_LABELS, SPECIES_CATALOG, SPECIES_MAP } from '../data/species';
import type {
  AdoptedCreature,
  DecorCategory,
  DecorTypeId,
  HabitatLayer,
  PlacedDecor,
  PondSnapshot,
  SpeciesId,
} from '../types/pond';
import { DecorPreview } from './DecorPreview';
import { SpeciesPreview } from './SpeciesPreview';

export type PanelTab = 'catalog' | 'decor' | 'residents';

interface AdoptionPanelProps {
  adopted: AdoptedCreature[];
  placedDecor: PlacedDecor[];
  snapshots: PondSnapshot[];
  maxCapacity: number;
  activeTab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onAdopt: (speciesId: SpeciesId) => void;
  onRelease: (uid: string) => void;
  onRename: (uid: string, name: string) => void;
  onToggleDecor: (typeId: DecorTypeId) => void;
  onEnterDecorMoveMode: () => void;
  onSaveSnapshot: (label?: string) => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onClose: () => void;
}

export function AdoptionPanel({
  adopted,
  placedDecor,
  snapshots,
  maxCapacity,
  activeTab,
  onTabChange,
  onAdopt,
  onRelease,
  onRename,
  onToggleDecor,
  onEnterDecorMoveMode,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onClose,
}: AdoptionPanelProps) {
  const [habitatFilter, setHabitatFilter] = useState<'all' | HabitatLayer>('all');
  const [decorFilter, setDecorFilter] = useState<'all' | DecorCategory>('all');
  const [hoveredSpecies, setHoveredSpecies] = useState<SpeciesId | null>(null);
  const [hoveredDecor, setHoveredDecor] = useState<DecorTypeId | null>(null);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const speciesCounts = useMemo(() => {
    const map: Partial<Record<SpeciesId, number>> = {};
    for (const item of adopted) {
      map[item.speciesId] = (map[item.speciesId] ?? 0) + 1;
    }
    return map;
  }, [adopted]);

  const placedDecorSet = useMemo(() => {
    return new Set<DecorTypeId>(placedDecor.map((d) => d.typeId));
  }, [placedDecor]);

  const filteredSpecies = useMemo(() => {
    if (habitatFilter === 'all') return SPECIES_CATALOG;
    return SPECIES_CATALOG.filter((s) => s.habitat === habitatFilter);
  }, [habitatFilter]);

  const filteredDecor = useMemo(() => {
    if (decorFilter === 'all') return DECOR_CATALOG;
    return DECOR_CATALOG.filter((d) => d.category === decorFilter);
  }, [decorFilter]);

  const isFull = adopted.length >= maxCapacity;

  const commitRename = (uid: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRename(uid, trimmed.slice(0, 10));
    }
    setEditingUid(null);
  };

  const handleQuickSave = () => {
    onSaveSnapshot();
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  };

  return (
    <aside
      className="flex flex-col w-[352px] max-w-[92vw] max-h-[550px] bg-[#182223]/95 backdrop-blur-md border border-[#344948] rounded-xl shadow-2xl text-[#e6f1ee] overflow-hidden select-none"
      aria-label="池塘生态图鉴、造景布置与存档管理"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a3b3b]">
        <div className="min-w-0">
          <h2 className="font-pixel text-sm tracking-wide text-[#eef7f5] whitespace-nowrap">
            池塘生态与造景
          </h2>
          <p className="text-xs text-[#8ea8a3] font-mono-tabular mt-0.5">
            伙伴 {adopted.length}/{maxCapacity} · 造景 {placedDecor.length}/{DECOR_CATALOG.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-md text-[#8ea8a3] hover:text-[#eef7f5] hover:bg-[#263636] transition-colors cursor-pointer"
          aria-label="关闭面板"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3-Tab Segmented Switch */}
      <div className="px-4 pt-3 pb-2">
        <div className="grid grid-cols-3 p-0.5 bg-[#101819] rounded-lg border border-[#243434]">
          <button
            type="button"
            onClick={() => onTabChange('catalog')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-[#284240] text-[#eef7f5]'
                : 'text-[#8ea8a3] hover:text-[#d1e3df]'
            }`}
          >
            领养 ({SPECIES_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('decor')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'decor'
                ? 'bg-[#284240] text-[#eef7f5]'
                : 'text-[#8ea8a3] hover:text-[#d1e3df]'
            }`}
          >
            造景 ({placedDecor.length})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('residents')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'residents'
                ? 'bg-[#284240] text-[#eef7f5]'
                : 'text-[#8ea8a3] hover:text-[#d1e3df]'
            }`}
          >
            池塘与存档
          </button>
        </div>
      </div>

      {/* TAB 1: SPECIES ADOPTION CATALOG */}
      {activeTab === 'catalog' && (
        <>
          <div className="px-4 pb-2.5 flex items-center gap-1 text-xs">
            {(
              [
                ['all', '全部'],
                ['surface', '水面荷叶'],
                ['mid', '中层水体'],
                ['bottom', '池底沙石'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setHabitatFilter(key)}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  habitatFilter === key
                    ? 'bg-[#2d4f4a] text-[#f0fbf8]'
                    : 'text-[#8ea8a3] hover:bg-[#213030] hover:text-[#dceae7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pond-scroll px-4 pb-4 space-y-2">
            {filteredSpecies.map((spec) => {
              const ownedCount = speciesCounts[spec.id] ?? 0;
              const favFood = FOOD_INFO[spec.favoriteFood];
              return (
                <div
                  key={spec.id}
                  onMouseEnter={() => setHoveredSpecies(spec.id)}
                  onMouseLeave={() =>
                    setHoveredSpecies((prev) => (prev === spec.id ? null : prev))
                  }
                  className="flex items-start gap-3 p-2.5 rounded-lg bg-[#1d2b2c]/80 hover:bg-[#223334] border border-[#2b3f3f]/80 transition-colors"
                >
                  <div className="w-[56px] h-[44px] rounded-md bg-[#11272e] border border-[#28444b] flex items-center justify-center shrink-0">
                    <SpeciesPreview
                      speciesId={spec.id}
                      animate={hoveredSpecies === spec.id}
                      className="w-[52px] h-[42px]"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[#f2faf8] truncate">
                        {spec.name}
                      </span>
                      <button
                        type="button"
                        disabled={isFull}
                        onClick={() => onAdopt(spec.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#2d6a5f] hover:bg-[#357d70] disabled:opacity-40 disabled:cursor-not-allowed text-[#f3fcf9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        领养
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#8ba8a2] mt-0.5 truncate">
                      <span>{HABITAT_LABELS[spec.habitat]}</span>
                      <span aria-hidden="true">·</span>
                      <span>爱吃{favFood.shortLabel}</span>
                      {ownedCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#86d9be] font-mono-tabular">
                            已有 {ownedCount} 只
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[#b4ccc6] leading-relaxed mt-1">
                      {spec.habitNote ?? spec.hoverBehavior}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* TAB 2: AQUATIC PLANTS & ORNAMENTS */}
      {activeTab === 'decor' && (
        <>
          <div className="px-4 pb-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1">
              {(
                [
                  ['all', '全部'],
                  ['ornament', '器物'],
                  ['plant', '水生植物'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDecorFilter(key)}
                  className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    decorFilter === key
                      ? 'bg-[#2d4f4a] text-[#f0fbf8]'
                      : 'text-[#8ea8a3] hover:bg-[#213030] hover:text-[#dceae7]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onEnterDecorMoveMode}
              className="text-[11px] text-[#86d9be] hover:text-[#b4f2dc] underline underline-offset-2 whitespace-nowrap cursor-pointer"
            >
              拖移位置
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pond-scroll px-4 pb-4 space-y-2">
            {filteredDecor.map((item) => {
              const isPlaced = placedDecorSet.has(item.id);
              const matchedInPond = item.matchedSpecies.some(
                (sid) => (speciesCounts[sid] ?? 0) > 0,
              );
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setHoveredDecor(item.id)}
                  onMouseLeave={() =>
                    setHoveredDecor((prev) => (prev === item.id ? null : prev))
                  }
                  className="flex items-start gap-3 p-2.5 rounded-lg bg-[#1d2b2c]/80 hover:bg-[#223334] border border-[#2b3f3f]/80 transition-colors"
                >
                  <div className="w-[56px] h-[46px] rounded-md bg-[#11272e] border border-[#28444b] flex items-center justify-center shrink-0">
                    <DecorPreview
                      typeId={item.id}
                      active={hoveredDecor === item.id}
                      className="w-[52px] h-[42px]"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[#f2faf8] truncate">
                        {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleDecor(item.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isPlaced
                            ? 'bg-[#364747] hover:bg-[#493338] text-[#dcebe8]'
                            : 'bg-[#2d6a5f] hover:bg-[#357d70] text-[#f3fcf9]'
                        }`}
                      >
                        {isPlaced ? (
                          <>
                            <Minus className="w-3 h-3" />
                            收起
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            摆放
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#86d9be] mt-0.5 truncate">
                      <span>{item.matchedSummary}</span>
                      {matchedInPond && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#f3d179]">池内有契合伙伴</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-[#aec4bf] leading-relaxed mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* TAB 3: RESIDENTS & POND SNAPSHOT ARCHIVES */}
      {activeTab === 'residents' && (
        <div className="flex-1 overflow-y-auto pond-scroll px-4 pb-4 space-y-4">
          {/* Snapshot Archive Section */}
          <div className="pt-1 pb-3 border-b border-[#273838]">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#e4f2ef]">
                <Archive className="w-3.5 h-3.5 text-[#86d9be]" />
                <span>池塘版本存档</span>
              </div>
              <button
                type="button"
                onClick={handleQuickSave}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#2d6a5f] hover:bg-[#357d70] text-[#f3fcf9] transition-colors whitespace-nowrap cursor-pointer"
              >
                {justSaved ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3" />}
                <span>{justSaved ? '已存快照' : '存当前池塘'}</span>
              </button>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-[11px] text-[#8ba8a2]">
                暂无快照，点击右上角即可保存当前动物与造景布局。
              </p>
            ) : (
              <div className="space-y-1.5">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#141f20] border border-[#263838]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#edf7f5] truncate">
                        {snap.label}
                      </div>
                      <div className="text-[10px] text-[#87a49e] font-mono-tabular mt-0.5">
                        {snap.creatures.length} 只伙伴 · {snap.decor.length} 件造景
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRestoreSnapshot(snap.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-[#243d3b] hover:bg-[#2d4e4b] text-[#d9f2eb] transition-colors whitespace-nowrap cursor-pointer"
                        title="恢复此存档"
                      >
                        <RotateCcw className="w-3 h-3" />
                        恢复
                      </button>
                      {snap.id !== 'v1_classic_archive' && (
                        <button
                          type="button"
                          onClick={() => onDeleteSnapshot(snap.id)}
                          className="p-1 rounded text-[#87a49e] hover:text-[#fda4af] hover:bg-[#3a252a] transition-colors cursor-pointer"
                          aria-label={`删除存档 ${snap.label}`}
                          title="删除快照"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Residents List */}
          <div>
            <div className="text-xs font-medium text-[#d4e7e3] mb-2">
              当前池塘居民 ({adopted.length})
            </div>
            {adopted.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8ea8a3]">
                池塘还是空空的，去「领养」页挑选几位水生小伙伴吧。
              </div>
            ) : (
              <div className="space-y-2">
                {adopted.map((pet) => {
                  const spec = SPECIES_MAP[pet.speciesId];
                  const isEditing = editingUid === pet.uid;
                  return (
                    <div
                      key={pet.uid}
                      className="flex items-center gap-3 p-2.5 rounded-lg bg-[#1d2b2c]/80 border border-[#2b3f3f]/80"
                    >
                      <div className="w-[46px] h-[38px] rounded-md bg-[#11272e] border border-[#28444b] flex items-center justify-center shrink-0">
                        <SpeciesPreview
                          speciesId={pet.speciesId}
                          variant={pet.variant}
                          className="w-[42px] h-[34px]"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isEditing ? (
                            <div className="flex items-center gap-1 flex-1 min-w-0">
                              <input
                                type="text"
                                value={draftName}
                                maxLength={10}
                                autoFocus
                                onChange={(e) => setDraftName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename(pet.uid);
                                  if (e.key === 'Escape') setEditingUid(null);
                                }}
                                className="w-full px-1.5 py-0.5 text-xs bg-[#101819] border border-[#3d6b64] rounded text-[#f2faf8] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitRename(pet.uid)}
                                className="p-1 text-[#86d9be] hover:bg-[#243938] rounded cursor-pointer"
                                aria-label="保存昵称"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="text-sm font-medium text-[#f2faf8] truncate">
                                {pet.name}
                              </span>
                              <span className="text-[11px] text-[#8ba8a2] whitespace-nowrap">
                                {spec.name}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#9bb8b2] font-mono-tabular mt-1">
                          <span>亲密 {Math.round(pet.affinity)}</span>
                          <span aria-hidden="true">·</span>
                          <span>饱食 {Math.round(pet.hunger)}</span>
                        </div>
                      </div>
                      {!isEditing && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUid(pet.uid);
                              setDraftName(pet.name);
                            }}
                            className="p-1.5 rounded-md text-[#8ea8a3] hover:text-[#eef7f5] hover:bg-[#273939] transition-colors cursor-pointer"
                            aria-label={`修改 ${pet.name} 的昵称`}
                            title="改名"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRelease(pet.uid)}
                            className="p-1.5 rounded-md text-[#8ea8a3] hover:text-[#fda4af] hover:bg-[#3a252a] transition-colors cursor-pointer"
                            aria-label={`放归 ${pet.name}`}
                            title="放归自然"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
