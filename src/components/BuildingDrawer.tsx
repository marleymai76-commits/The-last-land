import React from 'react';
import {
  ArrowUpCircle,
  Check,
  FastForward,
  Hammer,
  Lock,
  Pickaxe,
  Plus,
  Sparkles,
  Sprout,
  Timer,
  Trash2,
  UserMinus,
  UserPlus,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  CROPS,
  GAME_BALANCE,
  ITEMS,
  RARITIES,
  RECIPES,
  RUBBLE_CLEAR_ENERGY_COST,
  RUBBLE_CLEAR_REWARD_CAPS,
  RUBBLE_CLEAR_REWARD_SCRAP,
  SPEEDUP_COST_CAPS_PER_10S,
  SURVIVOR_PORTRAITS,
} from '../config/gameConfig';
import type {
  BuildingId,
  CropId,
  GameState,
  ItemId,
  PlotTile,
  Rarity,
  RecipeId,
} from '../types/game';
import {
  formatCountdown,
  getBuildingEvolutionCost,
  getBuildingUpgradeCost,
  getCombinedPlotSpeedFactor,
  getDirectEvolutionTargets,
  getEffectivePlotEnergyCost,
  getLandUpgradeCost,
  getNextRarity,
  getPlotCraftQueue,
  getPlotLevel,
  getPlotRarity,
  getSurvivorBonusPercentLabel,
  getSurvivorRarity,
  getSurvivorStars,
  hasEnoughItems,
} from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

interface BuildingDrawerProps {
  plot: PlotTile;
  state: GameState;
  now: number;
  onClose: () => void;
  onClearRubble: (plotIndex: number) => void;
  onOpenBuildForPlot: (plotIndex: number) => void;
  onEvolveBuildingPlot: (plotIndex: number, targetBuildingId: BuildingId) => void;
  onUpgradePlotRarity: (plotIndex: number) => void;
  onPlantCrop: (plotIndex: number, cropId: CropId) => void;
  onHarvestCrop: (plotIndex: number) => void;
  onSpeedUpPlot: (plotIndex: number) => void;
  onCollectGenerator: (plotIndex: number) => void;
  onEnqueueCraft: (plotIndex: number, recipeId: RecipeId) => void;
  onCancelQueuedCraft: (plotIndex: number, slotId: string) => void;
  onCollectReadyCrafts: (plotIndex: number) => void;
  onUpgradeBuilding: (plotIndex: number) => void;
  onAssignSurvivor: (plotIndex: number, survivorId: string | null) => void;
  onDemolishPlot: (plotIndex: number) => void;
  onCollectStormDeposit: (plotIndex: number) => void;
}

export const BuildingDrawer: React.FC<BuildingDrawerProps> = ({
  plot,
  state,
  now,
  onClose,
  onClearRubble,
  onOpenBuildForPlot,
  onEvolveBuildingPlot,
  onUpgradePlotRarity,
  onPlantCrop,
  onHarvestCrop,
  onSpeedUpPlot,
  onCollectGenerator,
  onEnqueueCraft,
  onCancelQueuedCraft,
  onCollectReadyCrafts,
  onUpgradeBuilding,
  onAssignSurvivor,
  onDemolishPlot,
  onCollectStormDeposit,
}) => {
  const building: BuildingId | null = plot.buildingId;
  const buildingMeta = building ? BUILDINGS[building] : null;
  const plotLevel = getPlotLevel(plot);
  const plotRarity = getPlotRarity(plot);
  const landMeta = RARITIES.meta[plotRarity];
  const nextLandRarity = getNextRarity(plotRarity);
  const maxBuildingLevel = GAME_BALANCE.economy.buildingUpgrade.maxLevel;
  const maxQueueSlots = GAME_BALANCE.economy.maxCraftQueueSlots;

  const badgeClassFor = (r: Rarity) =>
    r === 'epic'
      ? 'widi-rarity-badge-epic'
      : r === 'rare'
        ? 'widi-rarity-badge-rare'
        : 'widi-rarity-badge-common';

  const assignedSurvivor = plot.assignedSurvivorId
    ? state.survivors.find((s) => s.id === plot.assignedSurvivorId)
    : undefined;

  const availableSurvivors = state.survivors.filter(
    (s) => !s.expeditionId && s.assignedPlotIndex !== plot.index
  );

  const craftQueue = getPlotCraftQueue(plot);
  const readyCrafts = plot.readyCrafts ?? [];

  const renderCostList = (cost: Partial<Record<ItemId, number>>) => (
    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
      {Object.entries(cost).map(([id, amt]) => {
        if (!amt) return null;
        const have = state.inventory[id as ItemId] ?? 0;
        const ok = have >= amt;
        return (
          <span
            key={id}
            className={`inline-flex items-center gap-1 font-bold ${
              ok ? 'text-[#4A2C11]' : 'text-rose-700'
            }`}
          >
            <ItemIcon itemId={id as ItemId} className="w-3.5 h-3.5" />
            {have}/{amt}
          </span>
        );
      })}
    </div>
  );

  const getUpgradeBenefitText = (bId: BuildingId, currentLevel: number): string => {
    const b = BUILDINGS[bId];
    const parts: string[] = [];
    if (b.role !== 'housing') {
      parts.push(`+${currentLevel * 20}% vel. produção`);
    }
    if (b.role === 'generator') {
      parts.push('+1 ciclo armazenado');
    }
    if (bId === 'shelter') {
      parts.push('+1 vaga de sobrevivente');
    }
    if ((b.energyBonus ?? 0) > 0) {
      parts.push(`+${GAME_BALANCE.economy.buildingUpgrade.energyBonusPerLevel} Energia máx.`);
    }
    return parts.join(' · ');
  };

  return (
    <div className="fixed inset-x-0 bottom-[82px] sm:bottom-[90px] z-35 flex justify-center px-2.5 sm:px-4 pointer-events-none">
      <section className="pointer-events-auto w-full max-w-2xl max-h-[58vh] widi-parchment rounded-3xl flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#EBD4AE] border-b-2 border-[#C87D32] shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-[10px] font-mono-num font-extrabold uppercase tracking-wider text-[#8C5220]">
                LOTE #{plot.index + 1}
                {plot.kind === 'building' ? ` · NÍVEL ${plotLevel}/${maxBuildingLevel}` : ''}
              </p>
              {plot.kind !== 'rubble' && (
                <span
                  className={`${badgeClassFor(plotRarity)} px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide`}
                >
                  Terra {landMeta.landLabel}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
              {plot.kind === 'rubble'
                ? 'Entulho da Ruína'
                : plot.kind === 'empty'
                  ? 'Terreno Limpo'
                  : buildingMeta?.name ?? 'Estrutura'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar gaveta"
            className="btn-tactile p-1.5 rounded-full widi-btn-wood cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5 game-scroll">
          {/* Storm Deposit */}
          {plot.stormDeposit && (
            <div className="widi-parchment-sub p-3 rounded-2xl flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#4A2C11] flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Depósito da Tempestade</span>
                </p>
                <p className="text-[11px] font-mono-num font-bold text-[#7A4E24]">
                  +{plot.stormDeposit.scrap} Sucata · +{plot.stormDeposit.caps} Caps
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCollectStormDeposit(plot.index)}
                className="btn-tactile px-3 py-1.5 rounded-xl widi-btn-amber font-extrabold text-xs shrink-0 cursor-pointer"
              >
                Coletar
              </button>
            </div>
          )}

          {/* Rubble */}
          {plot.kind === 'rubble' && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-medium text-[#4A2C11]">
                Escombros bloqueiam este lote. Limpe para liberar grama verde e recuperar sucata.
              </p>
              <div className="widi-parchment-sub p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-num font-extrabold text-[#8C5220]">
                  Custo: {RUBBLE_CLEAR_ENERGY_COST} Energia
                </span>
                <span className="font-mono-num font-extrabold text-emerald-700">
                  +{RUBBLE_CLEAR_REWARD_SCRAP} Sucata · +{RUBBLE_CLEAR_REWARD_CAPS} Caps
                </span>
              </div>
              <button
                type="button"
                onClick={() => onClearRubble(plot.index)}
                disabled={state.energy < RUBBLE_CLEAR_ENERGY_COST}
                className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-amber disabled:opacity-50 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Pickaxe className="w-4 h-4" />
                <span>Limpar Entulho ({RUBBLE_CLEAR_ENERGY_COST}⚡)</span>
              </button>
            </div>
          )}

          {/* Empty Plot */}
          {plot.kind === 'empty' && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-medium text-[#4A2C11]">
                Solo fértil ({landMeta.landDesc}). Pronto para construir Hortas, Padarias, Oficinas ou Coletores.
              </p>
              <button
                type="button"
                onClick={() => onOpenBuildForPlot(plot.index)}
                className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-green font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Hammer className="w-4 h-4" />
                <span>Escolher Construção para este Lote</span>
              </button>
            </div>
          )}

          {/* Building Controls */}
          {plot.kind === 'building' && buildingMeta && building && (
            <div className="space-y-3.5">
              <p className="text-xs font-medium text-[#7A4E24]">{buildingMeta.shortDesc}</p>

              {/* Farm Plot */}
              {building === 'farm_plot' && (
                <div className="space-y-2.5">
                  {plot.crop ? (
                    (() => {
                      const cropCfg = CROPS[plot.crop.cropId];
                      const ready = now >= plot.crop.endsAt;
                      const remMs = Math.max(0, plot.crop.endsAt - now);
                      const speedCost = Math.max(2, Math.ceil(remMs / 10000) * SPEEDUP_COST_CAPS_PER_10S);
                      return (
                        <div className="widi-parchment-sub p-3 rounded-2xl space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-extrabold text-sm text-[#4A2C11]">
                              <ItemIcon itemId={cropCfg.id as ItemId} className="w-5 h-5" />
                              {cropCfg.name}
                            </span>
                            <span
                              className={`font-mono-num text-xs font-extrabold ${
                                ready ? 'text-emerald-700' : 'text-[#8C5220]'
                              }`}
                            >
                              {ready ? 'Pronto para colher!' : formatCountdown(remMs)}
                            </span>
                          </div>
                          {ready ? (
                            <button
                              type="button"
                              onClick={() => onHarvestCrop(plot.index)}
                              className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-green font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Sprout className="w-4 h-4" />
                              <span>Colher para o Silo</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSpeedUpPlot(plot.index)}
                              disabled={state.inventory.caps < speedCost}
                              className="btn-tactile w-full py-2 px-3 rounded-2xl widi-btn-blue disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Acelerar ({speedCost} Caps)</span>
                            </button>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {Object.values(CROPS).map((crop) => {
                        const effectiveEnergy = getEffectivePlotEnergyCost(crop.energyCost, plot);
                        const canAfford =
                          state.energy >= effectiveEnergy &&
                          state.inventory.water >= crop.waterCost;
                        return (
                          <button
                            key={crop.id}
                            type="button"
                            onClick={() => onPlantCrop(plot.index, crop.id)}
                            disabled={!canAfford}
                            className="btn-tactile widi-slot-wood rounded-2xl p-2 flex flex-col items-center text-center gap-1 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border border-[#8C5220] flex items-center justify-center">
                              <ItemIcon itemId={crop.id as ItemId} className="w-6 h-6" />
                            </div>
                            <span className="font-extrabold text-xs text-[#4A2C11] leading-tight">
                              {crop.name}
                            </span>
                            <span className="font-mono-num text-[10px] font-bold text-[#7A4E24]">
                              {crop.durationSec}s · {effectiveEnergy}⚡
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Passive Generators */}
              {buildingMeta.role === 'generator' && plot.generator && (
                <div className="widi-parchment-sub p-3 rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#7A4E24]">Armazenado</span>
                    <span className="font-mono-num font-extrabold text-sky-700">
                      {plot.generator.storedCycles}/{plot.generator.maxStored} ciclos
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#7A4E24]">Próximo ciclo</span>
                    <span className="font-mono-num font-bold text-[#4A2C11]">
                      {plot.generator.storedCycles >= plot.generator.maxStored
                        ? 'Capacidade cheia'
                        : formatCountdown(plot.generator.lastCycleAt + plot.generator.cycleMs - now)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCollectGenerator(plot.index)}
                    disabled={plot.generator.storedCycles === 0}
                    className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-blue disabled:opacity-45 font-extrabold text-sm cursor-pointer disabled:cursor-not-allowed"
                  >
                    {plot.generator.storedCycles > 0 ? 'Coletar para o Silo' : 'Produzindo...'}
                  </button>
                </div>
              )}

              {/* WidiLand 3-Slot Production Queue Factory (Square Wooden Slots + Big Icons) */}
              {buildingMeta.role === 'crafting' && (
                <div className="space-y-3">
                  {/* Ready Outputs Tray */}
                  {readyCrafts.length > 0 && (
                    <div className="p-3 rounded-2xl bg-emerald-100 border-2 border-emerald-700 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-emerald-900">
                          Pronto para Coletar ({readyCrafts.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => onCollectReadyCrafts(plot.index)}
                          className="btn-tactile px-3 py-1.5 rounded-xl widi-btn-green font-extrabold text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Coletar Tudo</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {readyCrafts.map((rc) => {
                          const mainOut = Object.keys(rc.outputs)[0] as ItemId | undefined;
                          return (
                            <span
                              key={rc.id}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FFFDF7] border border-emerald-700 text-[11px] font-mono-num font-bold text-emerald-900"
                            >
                              {mainOut && <ItemIcon itemId={mainOut} className="w-4 h-4" />}
                              {Object.entries(rc.outputs)
                                .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
                                .join(' ')}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Square Wooden Production Queue Slots */}
                  <div className="widi-parchment-sub p-3 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display font-extrabold text-[#4A2C11]">
                        Fila de Produção ({craftQueue.length}/{maxQueueSlots})
                      </span>
                      {craftQueue[0] && craftQueue[0].endsAt > now && (
                        <button
                          type="button"
                          onClick={() => onSpeedUpPlot(plot.index)}
                          className="btn-tactile px-2.5 py-1 rounded-xl widi-btn-blue text-[11px] font-mono-num font-extrabold flex items-center gap-1 cursor-pointer"
                        >
                          <FastForward className="w-3 h-3" />
                          <span>
                            Acelerar ({Math.max(2, Math.ceil((craftQueue[0].endsAt - now) / 10000) * SPEEDUP_COST_CAPS_PER_10S)} Caps)
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      {[0, 1, 2].map((slotIdx) => {
                        const slot = craftQueue[slotIdx];
                        if (!slot) {
                          return (
                            <div
                              key={slotIdx}
                              className="widi-slot-wood rounded-2xl p-2 flex flex-col items-center justify-center text-center min-h-[82px] opacity-70"
                            >
                              <div className="w-8 h-8 rounded-xl border-2 border-dashed border-[#8C5220]/50 flex items-center justify-center mb-1">
                                <Plus className="w-4 h-4 text-[#8C5220]/60" />
                              </div>
                              <span className="text-[10px] font-mono-num font-bold text-[#7A4E24]">
                                Slot {slotIdx + 1}
                              </span>
                            </div>
                          );
                        }

                        const r = RECIPES[slot.recipeId];
                        const outItem = (Object.keys(r.outputs)[0] as ItemId | undefined) ?? 'bread';
                        const isFirst = slotIdx === 0;
                        const remMs = isFirst ? Math.max(0, slot.endsAt - now) : slot.durationMs;
                        const pct =
                          isFirst && slot.endsAt > 0
                            ? Math.min(100, Math.max(5, ((now - slot.startedAt) / slot.durationMs) * 100))
                            : 0;

                        return (
                          <div
                            key={slot.id}
                            className={`relative widi-slot-wood rounded-2xl p-2 flex flex-col items-center justify-between gap-1 min-h-[82px] ${
                              isFirst ? 'ring-2 ring-emerald-500' : ''
                            }`}
                          >
                            {!isFirst && (
                              <button
                                type="button"
                                onClick={() => onCancelQueuedCraft(plot.index, slot.id)}
                                title="Cancelar e reembolsar insumos"
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 border border-white text-white flex items-center justify-center cursor-pointer shadow"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                            <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border-2 border-[#8C5220] flex items-center justify-center shadow-inner">
                              <ItemIcon itemId={outItem} className="w-6 h-6" />
                            </div>
                            <span className="text-[10px] font-extrabold text-[#4A2C11] leading-tight truncate max-w-full">
                              {ITEMS[outItem].shortName}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono-num font-extrabold text-[#7A4E24]">
                              <Timer className="w-2.5 h-2.5" />
                              {isFirst ? formatCountdown(remMs) : 'Na fila'}
                            </span>
                            {isFirst && (
                              <div className="h-1.5 w-full rounded-full bg-[#FFF7E6] border border-[#8C5220]/40 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 transition-all duration-200"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recipe Cards */}
                  <div className="space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C5220]">
                      Receitas ({buildingMeta.name})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {Object.values(RECIPES)
                        .filter((r) => r.buildingId === building)
                        .map((recipe) => {
                          const unlocked = state.level >= recipe.requiredLevel;
                          const queueHasRoom = craftQueue.length < maxQueueSlots;
                          const effectiveEnergy = getEffectivePlotEnergyCost(recipe.energyCost, plot);
                          const canEnqueue =
                            unlocked &&
                            queueHasRoom &&
                            state.energy >= effectiveEnergy &&
                            hasEnoughItems(state.inventory, recipe.inputs);
                          const outId = (Object.keys(recipe.outputs)[0] as ItemId | undefined) ?? 'bread';

                          return (
                            <div
                              key={recipe.id}
                              className="widi-wood-card rounded-2xl p-2.5 flex flex-col justify-between gap-2"
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="w-10 h-10 rounded-xl widi-slot-wood flex items-center justify-center shrink-0">
                                  <ItemIcon itemId={outId} className="w-6 h-6" />
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="font-extrabold text-xs sm:text-sm text-[#4A2C11] truncate">
                                      {recipe.name}
                                    </span>
                                    {!unlocked ? (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#8C5220]">
                                        <Lock className="w-3 h-3" />
                                        Nv.{recipe.requiredLevel}
                                      </span>
                                    ) : (
                                      <span className="font-mono-num text-[11px] font-bold text-[#7A4E24]">
                                        {recipe.durationSec}s
                                      </span>
                                    )}
                                  </div>
                                  {renderCostList(recipe.inputs)}
                                  <div className="text-[11px] font-mono-num font-bold text-emerald-800 flex items-center gap-1 flex-wrap">
                                    <span>
                                      +{Object.entries(recipe.outputs)
                                        .map(([id, amt]) => `${amt} ${ITEMS[id as ItemId].shortName}`)
                                        .join(' · ')}
                                    </span>
                                    <span className="text-[#8C5220] inline-flex items-center gap-0.5">
                                      · <Zap className="w-3 h-3" />{effectiveEnergy}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => onEnqueueCraft(plot.index, recipe.id)}
                                disabled={!canEnqueue}
                                className="btn-tactile w-full py-1.5 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                                <span>
                                  {!unlocked
                                    ? `Nível ${recipe.requiredLevel}`
                                    : !queueHasRoom
                                      ? 'Fila Cheia (3/3)'
                                      : 'Produzir na Fila'}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* Upgrade & Survivor Assignment Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t-2 border-[#D7B382]">
                <div className="widi-parchment-sub p-3 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#4A2C11]">Melhoria da Estrutura</span>
                    <span className="font-mono-num text-[#8C5220] font-extrabold">
                      Nv.{plotLevel}/{maxBuildingLevel}
                    </span>
                  </div>
                  {plotLevel < maxBuildingLevel ? (
                    (() => {
                      const upgradeCost = getBuildingUpgradeCost(building, plotLevel, state.leaderId);
                      const canUpgrade = hasEnoughItems(state.inventory, upgradeCost);
                      return (
                        <>
                          <p className="text-[11px] font-bold text-emerald-800">
                            {getUpgradeBenefitText(building, plotLevel)}
                          </p>
                          {renderCostList(upgradeCost)}
                          <button
                            type="button"
                            onClick={() => onUpgradeBuilding(plot.index)}
                            disabled={!canUpgrade}
                            className="btn-tactile w-full py-1.5 px-3 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" />
                            <span>Melhorar (Nv.{plotLevel + 1})</span>
                          </button>
                        </>
                      );
                    })()
                  ) : (
                    <p className="text-[11px] font-mono-num font-bold text-emerald-800">
                      Nível Máximo! (+40% eficiência)
                    </p>
                  )}
                </div>

                {building !== 'shelter' && (
                  <div className="widi-parchment-sub p-3 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-extrabold text-[#4A2C11]">Sobrevivente Alocado</p>
                      {plotRarity !== 'common' && assignedSurvivor && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-300 border border-amber-700 text-[9px] font-black text-[#4A2C11] uppercase">
                          <Sparkles className="w-2.5 h-2.5 text-amber-800" />
                          Combo Ativo
                        </span>
                      )}
                    </div>

                    {/* Golden Rarity Combo Indicator */}
                    {plotRarity !== 'common' && assignedSurvivor && (
                      <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-200/95 via-yellow-100 to-amber-200/95 border-2 border-amber-600 shadow-xs space-y-1">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-amber-950">
                            <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            COMBO DE TERRENO + PERSONAGEM ATIVO
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-900 text-[#FFFDF7] font-mono-num text-[10px] font-black">
                            Velocidade Total:{' '}
                            {getCombinedPlotSpeedFactor(
                              building,
                              assignedSurvivor,
                              state.plots,
                              plotLevel,
                              state.leaderId,
                              plotRarity,
                              state.museumArtifacts
                            )}
                            x
                          </span>
                        </div>
                        <p className="text-[10px] font-extrabold text-[#5D3816]">
                          Sinergia Terra {landMeta.landLabel} + {assignedSurvivor.name} ({getSurvivorStars(assignedSurvivor)}★): ciclos ultra-acelerados e bônus de produção acumulados!
                        </p>
                      </div>
                    )}

                    {plotRarity !== 'common' && !assignedSurvivor && (
                      <div className="px-2.5 py-1.5 rounded-xl bg-amber-100/90 border border-amber-500 text-[10px] font-extrabold text-amber-950 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>
                          Aloque um sobrevivente nesta Terra {landMeta.landLabel} para ativar o{' '}
                          <strong>COMBO DE TERRENO + PERSONAGEM</strong>!
                        </span>
                      </div>
                    )}

                    {assignedSurvivor ? (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FFFDF7] border-2 border-[#C87D32]">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={SURVIVOR_PORTRAITS[assignedSurvivor.survivorClass]}
                            alt={assignedSurvivor.name}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover border border-[#8C5220] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-extrabold text-[#4A2C11] truncate">
                                {assignedSurvivor.name}
                              </p>
                              <span className="text-[10px] font-black text-amber-600">
                                {'★'.repeat(getSurvivorStars(assignedSurvivor))}
                              </span>
                              <span
                                className={`${badgeClassFor(getSurvivorRarity(assignedSurvivor))} px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase shrink-0`}
                              >
                                {RARITIES.meta[getSurvivorRarity(assignedSurvivor)].charLabel}
                              </span>
                            </div>
                            <p className="text-[10px] font-bold text-emerald-800 truncate">
                              {getSurvivorBonusPercentLabel(assignedSurvivor)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAssignSurvivor(plot.index, null)}
                          title="Desalocar"
                          className="p-1 rounded-lg text-[#7A4E24] hover:text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : availableSurvivors.length === 0 ? (
                      <p className="text-xs text-[#7A4E24]">Nenhum sobrevivente livre.</p>
                    ) : (
                      <div className="space-y-1 max-h-24 overflow-y-auto game-scroll">
                        {availableSurvivors.map((s) => {
                          const sr = getSurvivorRarity(s);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => onAssignSurvivor(plot.index, s.id)}
                              className="w-full flex items-center justify-between gap-2 p-1.5 rounded-xl bg-[#FFFDF7] hover:bg-[#F7E7CA] border border-[#C87D32] text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <img
                                  src={SURVIVOR_PORTRAITS[s.survivorClass]}
                                  alt={s.name}
                                  referrerPolicy="no-referrer"
                                  className="w-6 h-6 rounded-full object-cover shrink-0"
                                />
                                <span className="text-xs font-bold text-[#4A2C11] truncate">
                                  {s.name}
                                </span>
                                <span className="text-[10px] font-black text-amber-600 shrink-0">
                                  {'★'.repeat(getSurvivorStars(s))}
                                </span>
                                <span
                                  className={`${badgeClassFor(sr)} px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase shrink-0`}
                                >
                                  {RARITIES.meta[sr].charLabel}
                                </span>
                              </div>
                              <UserPlus className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Direct Evolution to Advanced Level 3-5 Structures (keeps level, rarity, and 100% invested cost) */}
              {getDirectEvolutionTargets(building).length > 0 && (
                <div className="widi-card-rare p-3 rounded-2xl space-y-2.5 border-2 border-amber-500">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-[#4A2C11] flex items-center gap-1.5">
                      <ArrowUpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>Substituir / Evoluir p/ Estrutura Avançada</span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full widi-rarity-badge-epic text-[9px] font-black uppercase">
                      <Sparkles className="w-2.5 h-2.5" />
                      NOVO / AVANÇADO
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#5D3816]">
                    Evolua este lote diretamente sem demolir: <strong>100% dos recursos investidos</strong> são abatidos do custo e o Nível/Solo/Sobrevivente são mantidos!
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {getDirectEvolutionTargets(building).map((targetId) => {
                      const targetCfg = BUILDINGS[targetId];
                      const unlocked = state.level >= targetCfg.requiredLevel;
                      const evoCost = getBuildingEvolutionCost(
                        building,
                        targetId,
                        plotLevel,
                        state.leaderId
                      );
                      const canAffordEvo = hasEnoughItems(state.inventory, evoCost);

                      return (
                        <div
                          key={targetId}
                          className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#C87D32] flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold text-[#4A2C11]">
                                {targetCfg.name}
                              </span>
                              <span className="text-[9px] font-mono-num font-black text-emerald-800">
                                Nv.{targetCfg.requiredLevel}+
                              </span>
                            </div>
                            <p className="text-[10px] font-medium text-[#6B421B]">
                              {targetCfg.shortDesc}
                            </p>
                          </div>
                          <div className="space-y-1.5 pt-1 border-t border-[#EBD4AE]">
                            {renderCostList(evoCost)}
                            <button
                              type="button"
                              onClick={() => onEvolveBuildingPlot(plot.index, targetId)}
                              disabled={!unlocked || !canAffordEvo}
                              className="btn-tactile w-full py-1.5 px-2.5 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {!unlocked ? (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>Requer Nível {targetCfg.requiredLevel}</span>
                                </>
                              ) : (
                                <>
                                  <ArrowUpCircle className="w-3.5 h-3.5" />
                                  <span>Evoluir p/ {targetCfg.name}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Demolish */}
              <button
                type="button"
                onClick={() => onDemolishPlot(plot.index)}
                className="w-full py-2 px-3 rounded-2xl bg-[#EFE0C1] hover:bg-rose-100 border-2 border-[#C87D32] hover:border-rose-600 text-[#7A4E24] hover:text-rose-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Desmontar Estrutura (+50% Sucata)</span>
              </button>
            </div>
          )}

          {/* Fertilizar / Evoluir Solo (Disponível para qualquer lote limpo ou construído) */}
          {plot.kind !== 'rubble' && (
            <div
              className={`p-3 rounded-2xl space-y-2 ${
                plotRarity === 'epic'
                  ? 'widi-card-epic'
                  : plotRarity === 'rare'
                    ? 'widi-card-rare'
                    : 'widi-parchment-sub'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#4A2C11] flex items-center gap-1.5">
                  <Sparkles
                    className={`w-3.5 h-3.5 ${
                      plotRarity === 'epic'
                        ? 'text-purple-700'
                        : plotRarity === 'rare'
                          ? 'text-sky-700'
                          : 'text-emerald-700'
                    }`}
                  />
                  <span>Qualidade do Solo: Terra {landMeta.landLabel}</span>
                </span>
                <span
                  className={`${badgeClassFor(plotRarity)} px-2 py-0.5 rounded-full text-[9px] font-black uppercase`}
                >
                  {landMeta.landLabel}
                </span>
              </div>
              <p className="text-[11px] font-bold text-[#6B421B]">{landMeta.landDesc}</p>

              {nextLandRarity ? (
                (() => {
                  const upgradeCost = getLandUpgradeCost(plotRarity, state.leaderId);
                  const nextMeta = RARITIES.meta[nextLandRarity];
                  const canAffordSoil = upgradeCost
                    ? hasEnoughItems(state.inventory, upgradeCost)
                    : false;
                  return (
                    <div className="pt-1.5 border-t border-[#D7B382]/80 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold text-[#4A2C11]">
                          Fertilizar para Terra {nextMeta.landLabel}:
                        </span>
                        <span className="font-bold text-emerald-800">{nextMeta.landDesc}</span>
                      </div>
                      {upgradeCost && renderCostList(upgradeCost)}
                      <button
                        type="button"
                        onClick={() => onUpgradePlotRarity(plot.index)}
                        disabled={!canAffordSoil}
                        className={`btn-tactile w-full py-2 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          nextLandRarity === 'epic' ? 'widi-btn-epic' : 'widi-btn-blue'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Evoluir Solo → Terra {nextMeta.landLabel}</span>
                      </button>
                    </div>
                  );
                })()
              ) : (
                <p className="text-[11px] font-extrabold text-purple-800">
                  Solo Épico Máximo! Cristais rúnicos potencializam toda a produção deste lote.
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
