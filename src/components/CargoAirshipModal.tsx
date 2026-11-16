import React from 'react';
import { Check, Gem, Package, Plane, Send, Sparkles, Timer, X } from 'lucide-react';
import { GAME_BALANCE, ITEMS } from '../config/gameConfig';
import type { GameState, ItemId } from '../types/game';
import { applyMuseumCapsBonus, formatCountdown, hasEnoughItems } from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

interface CargoAirshipModalProps {
  state: GameState;
  now: number;
  onClose: () => void;
  onPackCrate: (crateId: string) => void;
  onLaunchAirship: () => void;
  onClaimAirship: () => void;
}

export const CargoAirshipModal: React.FC<CargoAirshipModalProps> = ({
  state,
  now,
  onClose,
  onPackCrate,
  onLaunchAirship,
  onClaimAirship,
}) => {
  const ship = state.cargoAirship;
  const filledCount = ship.crates.filter((c) => c.filled).length;
  const allFilled = filledCount === ship.crates.length;
  const remMs = ship.status === 'in_flight' ? Math.max(0, ship.returnsAt - now) : 0;
  const flightPct =
    ship.status === 'in_flight'
      ? Math.min(
          100,
          Math.max(
            4,
            ((now - ship.departedAt) / Math.max(1, ship.returnsAt - ship.departedAt)) * 100
          )
        )
      : ship.status === 'ready_to_claim'
        ? 100
        : 0;

  return (
    <div className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-3 sm:p-5">
      <div className="widi-parchment w-full max-w-3xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#EBD4AE] border-b-2 border-[#C87D32]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl widi-btn-blue flex items-center justify-center shadow shrink-0">
              <Plane className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
                Nave de Carga (Dirigível)
              </h2>
              <p className="text-xs font-medium text-[#7A4E24]">
                Complete as 3 caixas e envie o dirigível para trazer peças do Silo!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Nave de Carga"
            className="btn-tactile p-2 rounded-full widi-btn-wood cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 game-scroll">
          <div className="widi-parchment-sub p-4 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-sky-800">
                  {ship.status === 'docked'
                    ? `Atracada no Cais · ${filledCount}/3 Caixas embarcadas`
                    : ship.status === 'in_flight'
                      ? 'Dirigível em Voo Comercial...'
                      : 'Dirigível Retornou com Peças do Silo!'}
                </p>
                <p className="text-xs text-[#7A4E24] mt-0.5">
                  Recompensa garantida da viagem:
                </p>
              </div>
              {ship.status === 'in_flight' && (
                <span className="inline-flex items-center gap-1 font-mono-num text-sm font-extrabold text-sky-800">
                  <Timer className="w-4 h-4" />
                  {formatCountdown(remMs)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
              {Object.entries(ship.rewards).map(([id, amt]) => {
                if (!amt) return null;
                const displayAmt =
                  id === 'caps' ? applyMuseumCapsBonus(amt, state.museumArtifacts) : amt;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFFDF7] border border-[#8C5220] text-[#4A2C11] font-extrabold"
                  >
                    <ItemIcon itemId={id as ItemId} className="w-3.5 h-3.5" />
                    +{displayAmt} {ITEMS[id as ItemId].shortName}
                  </span>
                );
              })}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-100 border border-emerald-700 text-emerald-900 font-extrabold">
                +{ship.rewardXp} XP
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-fuchsia-100 border border-fuchsia-600 text-fuchsia-900 font-extrabold">
                <Gem className="w-3.5 h-3.5 text-fuchsia-600" />+
                {ship.rewardGems ?? GAME_BALANCE.economy.airship.launchGems} Cristais ao decolar
              </span>
            </div>

            {ship.status === 'in_flight' && (
              <div className="h-3 w-full rounded-full bg-[#DFC59C] border border-[#8C5220] overflow-hidden">
                <div
                  className="h-full bg-sky-500 transition-all duration-300"
                  style={{ width: `${flightPct}%` }}
                />
              </div>
            )}

            {ship.status === 'ready_to_claim' && (
              <button
                type="button"
                onClick={onClaimAirship}
                className="btn-tactile w-full py-3 rounded-2xl widi-btn-green font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Resgatar Carga do Dirigível</span>
              </button>
            )}
          </div>

          {ship.status === 'docked' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {ship.crates.map((crate) => {
                  const canPack = !crate.filled && hasEnoughItems(state.inventory, crate.requirements);
                  return (
                    <div
                      key={crate.id}
                      className={`widi-wood-card p-3.5 rounded-2xl flex flex-col justify-between gap-3 ${
                        crate.filled ? 'ring-2 ring-emerald-500' : ''
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-extrabold text-sm text-[#4A2C11] flex items-center gap-1.5">
                            <Package className="w-4 h-4 text-[#8C5220] shrink-0" />
                            {crate.label}
                          </span>
                          {crate.filled && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-700 text-emerald-900 text-[10px] font-extrabold">
                              Embarcada
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5 p-2 rounded-xl bg-[#FFFDF7] border border-[#C87D32]">
                          {Object.entries(crate.requirements).map(([itemId, amt]) => {
                            if (!amt) return null;
                            const have = state.inventory[itemId as ItemId] ?? 0;
                            const ok = have >= amt;
                            return (
                              <div key={itemId} className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1 font-bold text-[#4A2C11]">
                                  <ItemIcon itemId={itemId as ItemId} className="w-3.5 h-3.5" />
                                  {ITEMS[itemId as ItemId].shortName}
                                </span>
                                <span
                                  className={`font-mono-num font-extrabold ${
                                    crate.filled || ok ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {crate.filled ? `${amt}/${amt}` : `${have}/${amt}`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#C87D32]/50">
                        <p className="text-[11px] font-mono-num font-bold text-[#8C5220]">
                          +{applyMuseumCapsBonus(crate.packCaps, state.museumArtifacts)} Caps · +
                          {crate.packXp} XP
                        </p>
                        {crate.filled ? (
                          <div className="w-full py-2 rounded-xl bg-emerald-100 border border-emerald-700 text-emerald-900 text-xs font-extrabold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Pronta na Nave</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onPackCrate(crate.id)}
                            disabled={!canPack}
                            className="btn-tactile w-full py-2 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs cursor-pointer disabled:cursor-not-allowed"
                          >
                            Embarcar Caixa
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onLaunchAirship}
                disabled={!allFilled}
                className="btn-tactile w-full py-3 px-5 rounded-2xl widi-btn-blue disabled:opacity-45 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                <span>
                  {allFilled
                    ? `Decolar Dirigível! (${Math.round(ship.flightDurationMs / 1000)}s · +${
                        ship.rewardGems ?? GAME_BALANCE.economy.airship.launchGems
                      } Cristais)`
                    : `Embarque todas as 3 caixas para decolar (${filledCount}/3)`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
