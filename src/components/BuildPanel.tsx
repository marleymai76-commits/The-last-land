import React from 'react';
import { Hammer, Lock, Sparkles, X } from 'lucide-react';
import { BUILDINGS, ITEMS, LEADERS, RARITIES } from '../config/gameConfig';
import type { BuildingId, GameState, ItemId } from '../types/game';
import { getEffectiveBuildCost, getPlotRarity, hasEnoughItems } from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

interface BuildPanelProps {
  state: GameState;
  targetPlotIndex: number | null;
  onSelectBuilding: (buildingId: BuildingId) => void;
  onClose: () => void;
}

export const BuildPanel: React.FC<BuildPanelProps> = ({
  state,
  targetPlotIndex,
  onSelectBuilding,
  onClose,
}) => {
  const emptyCount = state.plots.filter((p) => p.kind === 'empty').length;
  const hasBuildDiscount = (LEADERS[state.leaderId]?.buildCostMultiplier ?? 1) < 1;
  const targetPlot =
    targetPlotIndex !== null ? state.plots[targetPlotIndex] ?? null : null;
  const targetRarity = targetPlot ? getPlotRarity(targetPlot) : null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Construções da Base"
    >
      <div className="widi-parchment rounded-3xl w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        {/* WidiLand Wood Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#EBD4AE] border-b-2 border-[#C87D32] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
              Construções da Base
            </h2>
            <p className="text-xs font-bold text-[#6B421B] flex flex-wrap items-center gap-1.5">
              <span>
                {targetPlotIndex !== null
                  ? `Construindo no Lote #${targetPlotIndex + 1}.`
                  : `${emptyCount} ${emptyCount === 1 ? 'lote limpo' : 'lotes limpos'} disponíveis na ilha.`}
              </span>
              {targetRarity && targetRarity !== 'common' && (
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                    targetRarity === 'epic' ? 'widi-rarity-badge-epic' : 'widi-rarity-badge-rare'
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  Terra {RARITIES.meta[targetRarity].landLabel}
                </span>
              )}
              {hasBuildDiscount && (
                <span className="text-emerald-800 font-extrabold">
                  · Bônus do Líder: -15% custo
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar construções"
            className="btn-tactile p-1.5 rounded-full widi-btn-wood cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Grid */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 game-scroll">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {Object.values(BUILDINGS).map((b) => {
              const unlocked = state.level >= b.requiredLevel;
              const effectiveCost = getEffectiveBuildCost(b.cost, state.leaderId);
              const affordable = hasEnoughItems(state.inventory, effectiveCost);
              const builtCount = state.plots.filter((p) => p.buildingId === b.id).length;

              return (
                <div
                  key={b.id}
                  className={`rounded-2xl p-3.5 flex flex-col justify-between gap-3 transition-all ${
                    unlocked
                      ? 'widi-wood-card'
                      : 'bg-[#E6D4B6] border-2 border-[#B3885A] opacity-80'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] break-words">
                          {b.name}
                        </h3>
                        <p className="text-[11px] font-mono-num font-bold text-[#8C5220]">
                          Construídos: {builtCount} · +{b.buildXp} XP
                        </p>
                      </div>
                      {!unlocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFE0C1] border border-[#8C5220] text-[10px] font-extrabold text-[#8C5220] shrink-0">
                          <Lock className="w-3 h-3" />
                          Nv.{b.requiredLevel}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#5D3816] leading-relaxed break-words">
                      {b.shortDesc}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[#D7B382]">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num">
                      {Object.entries(effectiveCost).map(([itemId, amt]) => {
                        if (!amt) return null;
                        const have = state.inventory[itemId as ItemId] ?? 0;
                        const ok = have >= amt;
                        return (
                          <span
                            key={itemId}
                            className={`inline-flex items-center gap-1 font-extrabold ${
                              ok ? 'text-[#4A2C11]' : 'text-rose-700'
                            }`}
                            title={ITEMS[itemId as ItemId].name}
                          >
                            <ItemIcon itemId={itemId as ItemId} className="w-4 h-4" />
                            {have}/{amt}
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectBuilding(b.id)}
                      disabled={
                        !unlocked || !affordable || (targetPlotIndex === null && emptyCount === 0)
                      }
                      className="btn-tactile w-full py-2 px-3 rounded-xl widi-btn-green disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {!unlocked ? (
                        <Lock className="w-4 h-4 shrink-0" />
                      ) : (
                        <Hammer className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {!unlocked
                          ? `Desbloqueia no Nível ${b.requiredLevel}`
                          : emptyCount === 0 && targetPlotIndex === null
                            ? 'Limpe um entulho primeiro'
                            : targetPlotIndex !== null
                              ? `Construir no Lote #${targetPlotIndex + 1}`
                              : 'Escolher Lote no Mapa'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
