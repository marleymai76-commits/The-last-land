import React from 'react';
import { ArrowUpCircle, Coins, Store, Trash2, Warehouse, X } from 'lucide-react';
import { GAME_BALANCE, ITEMS } from '../config/gameConfig';
import type { GameState, ItemId } from '../types/game';
import {
  getRoadsideBatchAmount,
  getRoadsideSellValue,
  getSiloCapacity,
  getSiloUpgradeCost,
  getSiloUsed,
  hasEnoughItems,
} from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

interface SiloModalProps {
  state: GameState;
  onClose: () => void;
  onUpgradeSilo: () => void;
  onRecycleItem: (itemId: ItemId, amount: number) => void;
}

export const SiloModal: React.FC<SiloModalProps> = ({
  state,
  onClose,
  onUpgradeSilo,
  onRecycleItem,
}) => {
  const used = getSiloUsed(state.inventory);
  const capacity = getSiloCapacity(state.siloLevel);
  const pct = Math.min(100, Math.round((used / Math.max(1, capacity)) * 100));
  const maxSiloLevel = GAME_BALANCE.economy.silo.maxLevel;
  const isMaxLevel = state.siloLevel >= maxSiloLevel;
  const upgradeCost = getSiloUpgradeCost(state.siloLevel, state.leaderId);
  const canUpgrade = !isMaxLevel && hasEnoughItems(state.inventory, upgradeCost);

  const storedItems = (Object.keys(ITEMS) as ItemId[]).filter(
    (id) => ITEMS[id].storesInSilo
  );
  const foodAndCrops = storedItems.filter(
    (id) => ITEMS[id].category === 'crop' || ITEMS[id].category === 'food'
  );
  const materialsAndParts = storedItems.filter(
    (id) =>
      ITEMS[id].category !== 'crop' &&
      ITEMS[id].category !== 'food'
  );

  const renderGroup = (title: string, ids: ItemId[]) => (
    <div className="space-y-2">
      <h3 className="text-xs font-display font-extrabold uppercase tracking-wider text-[#8C5220]">
        {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ids.map((id) => {
          const count = state.inventory[id] ?? 0;
          const meta = ITEMS[id];
          const batchAmt = getRoadsideBatchAmount(count);
          const batchCaps = getRoadsideSellValue(id, batchAmt);
          const singleCaps = getRoadsideSellValue(id, 1);

          return (
            <div
              key={id}
              className="widi-parchment-sub p-2.5 rounded-2xl flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl widi-slot-wood flex items-center justify-center shrink-0">
                  <ItemIcon itemId={id} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#4A2C11] truncate">
                    {meta.shortName}
                  </p>
                  <p className="font-mono-num text-xs font-extrabold text-[#8C5220]">
                    {count} un.
                  </p>
                </div>
              </div>

              {count > 0 ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRecycleItem(id, batchAmt)}
                    title={`Vender Excedente: ${batchAmt} ${meta.shortName} por +${batchCaps} Caps`}
                    className="btn-tactile px-2.5 py-1.5 rounded-xl widi-btn-green text-[10px] font-mono-num font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Store className="w-3 h-3 shrink-0" />
                    <span>
                      Vender Excedente ({batchAmt}x → +{batchCaps}
                    </span>
                    <Coins className="w-2.5 h-2.5 text-amber-200 shrink-0" />
                    <span>)</span>
                  </button>

                  {count > 1 && (
                    <button
                      type="button"
                      onClick={() => onRecycleItem(id, 1)}
                      title={`Vender 1 ${meta.shortName} por +${singleCaps} Caps`}
                      className="btn-tactile px-2 py-1.5 rounded-xl widi-btn-wood text-[10px] font-mono-num font-extrabold flex items-center gap-0.5 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3 text-rose-700" />
                      <span>-1</span>
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-[10px] font-bold text-[#9A744C] px-2">Vazio</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-3 sm:p-5">
      <div className="widi-parchment w-full max-w-2xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#EBD4AE] border-b-2 border-[#C87D32]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl widi-btn-amber flex items-center justify-center shadow shrink-0">
              <Warehouse className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
                Armazém / Silo · Nível {state.siloLevel}
              </h2>
              <p className="text-xs font-medium text-[#7A4E24]">
                Caps não ocupam espaço físico. Entregue pedidos ou expanda o Silo!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Silo"
            className="btn-tactile p-2 rounded-full widi-btn-wood cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scroll Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 game-scroll">
          <div className="widi-parchment-sub p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-extrabold text-[#4A2C11]">Capacidade Física do Silo</span>
              <span
                className={`font-mono-num font-extrabold ${
                  pct >= 90
                    ? 'text-rose-700'
                    : pct >= 75
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {used} / {capacity} ({pct}%)
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-[#DFC59C] border-2 border-[#8C5220] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  pct >= 90
                    ? 'bg-rose-500'
                    : pct >= 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            {isMaxLevel ? (
              <p className="text-xs font-mono-num text-emerald-800 font-extrabold">
                Silo no Nível Máximo ({capacity} espaços)!
              </p>
            ) : (
              <div className="pt-2 border-t border-[#C87D32]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#4A2C11]">
                    Expandir Silo (+{GAME_BALANCE.economy.silo.capacityPerLevel} espaços →{' '}
                    {capacity + GAME_BALANCE.economy.silo.capacityPerLevel})
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num">
                    {Object.entries(upgradeCost).map(([id, amt]) => {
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
                          <span>
                            {have}/{amt} {ITEMS[id as ItemId].shortName}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onUpgradeSilo}
                  disabled={!canUpgrade}
                  className="btn-tactile px-4 py-2.5 rounded-2xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <ArrowUpCircle className="w-4 h-4" />
                  <span>Expandir Silo (Nv.{state.siloLevel + 1})</span>
                </button>
              </div>
            )}
          </div>

          {renderGroup('Alimentos & Colheitas', foodAndCrops)}
          {renderGroup('Materiais, Peças & Relíquias', materialsAndParts)}
        </div>
      </div>
    </div>
  );
};
