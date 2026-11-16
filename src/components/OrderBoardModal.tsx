import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Compass,
  Gem,
  Landmark,
  Lock,
  PackageCheck,
  Plane,
  Sparkles,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  EXPEDITION_ZONES,
  ITEMS,
  RARITIES,
  SURVIVOR_CLASSES,
  SURVIVOR_PORTRAITS,
} from '../config/gameConfig';
import type { GameState, ItemId, ZoneId } from '../types/game';
import {
  applyMuseumCapsBonus,
  formatCountdown,
  getExpeditionArtifactChance,
  getMuseumBonuses,
  getSurvivorExpeditionMultiplier,
  getSurvivorRarity,
  hasEnoughItems,
} from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';
import { MuseumPanel } from './MuseumPanel';

interface OrderBoardModalProps {
  state: GameState;
  now: number;
  initialSection?: 'orders' | 'expeditions' | 'museum';
  onClose: () => void;
  onFulfillOrder: (orderId: string) => void;
  onDiscardOrder: (orderId: string) => void;
  onOpenAirship: () => void;
  onStartExpedition: (zoneId: ZoneId, survivorId: string) => void;
  onClaimExpedition: (expeditionId: string) => void;
}

export const OrderBoardModal: React.FC<OrderBoardModalProps> = ({
  state,
  now,
  initialSection = 'orders',
  onClose,
  onFulfillOrder,
  onDiscardOrder,
  onOpenAirship,
  onStartExpedition,
  onClaimExpedition,
}) => {
  const [section, setSection] = useState<'orders' | 'expeditions' | 'museum'>(initialSection);
  const [selectedSurvivorByZone, setSelectedSurvivorByZone] = useState<
    Record<string, string>
  >({});

  const idleSurvivors = state.survivors.filter((s) => !s.expeditionId);
  const ship = state.cargoAirship;
  const filledCrates = ship.crates.filter((c) => c.filled).length;
  const museumBonuses = getMuseumBonuses(state.museumArtifacts);

  return (
    <div className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-2.5 sm:p-5">
      <div className="widi-parchment w-full max-w-4xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 bg-[#EBD4AE] border-b-2 border-[#C87D32]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl widi-btn-green flex items-center justify-center shadow shrink-0">
              {section === 'museum' ? (
                <Landmark className="w-5 h-5" />
              ) : (
                <ClipboardList className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
                {section === 'museum' ? 'Museu do Oásis' : 'Mural da Vila & Ruínas'}
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-[#7A4E24]">
                Entregue pedidos, explore ruínas e colecionar relíquias do Velho Mundo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 max-w-full">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#DFC59C] border-2 border-[#8C5220]">
              <button
                type="button"
                onClick={() => setSection('orders')}
                className={`px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
                  section === 'orders'
                    ? 'widi-btn-amber shadow'
                    : 'text-[#4A2C11] hover:bg-[#FFF7E6]/50'
                }`}
              >
                Pedidos ({state.orders.length})
              </button>
              <button
                type="button"
                onClick={() => setSection('expeditions')}
                className={`px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors ${
                  section === 'expeditions'
                    ? 'widi-btn-amber shadow'
                    : 'text-[#4A2C11] hover:bg-[#FFF7E6]/50'
                }`}
              >
                Expedições ({state.expeditions.length})
              </button>
              <button
                type="button"
                onClick={() => setSection('museum')}
                className={`px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                  section === 'museum'
                    ? 'widi-btn-epic shadow'
                    : 'text-[#4A2C11] hover:bg-[#FFF7E6]/50'
                }`}
              >
                <Landmark className="w-3 h-3 shrink-0" />
                <span>
                  Museu ({museumBonuses.completedCount}/{museumBonuses.totalCount})
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Mural"
              className="btn-tactile p-2 rounded-full widi-btn-wood cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 game-scroll">
          {/* Cargo Airship Shortcut Banner (shown on Orders & Expeditions) */}
          {section !== 'museum' && (
            <div className="widi-parchment-sub rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl widi-btn-blue flex items-center justify-center shrink-0">
                  <Plane className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-xs sm:text-sm text-[#4A2C11]">
                    Nave de Carga (Dirigível)
                  </p>
                  <p className="text-[11px] font-medium text-[#7A4E24]">
                    {ship.status === 'ready_to_claim'
                      ? 'Retornou com Parafusos e Placas de Metal!'
                      : ship.status === 'in_flight'
                        ? `Em voo — retorna em ${formatCountdown(Math.max(0, ship.returnsAt - now))}`
                        : `${filledCrates}/3 caixas carregadas.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAirship}
                className={`btn-tactile px-3.5 py-1.5 rounded-xl font-extrabold text-xs cursor-pointer shrink-0 ${
                  ship.status === 'ready_to_claim' ? 'widi-btn-amber' : 'widi-btn-blue'
                }`}
              >
                {ship.status === 'ready_to_claim' ? 'Resgatar Carga!' : 'Abrir Nave'}
              </button>
            </div>
          )}

          {section === 'orders' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {state.orders.map((order, idx) => {
                const isCooling = Boolean(order.cooldownUntil && now < order.cooldownUntil);
                const remMs =
                  isCooling && order.cooldownUntil ? Math.max(0, order.cooldownUntil - now) : 0;
                const ready = !isCooling && hasEnoughItems(state.inventory, order.requirements);
                const displayCaps = applyMuseumCapsBonus(order.rewardCaps, state.museumArtifacts);

                if (isCooling) {
                  return (
                    <div
                      key={order.id}
                      className="widi-parchment-sub rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 min-h-[195px] border-dashed"
                    >
                      <Timer className="w-7 h-7 text-[#8C5220]" />
                      <p className="font-display font-extrabold text-sm text-[#4A2C11]">
                        Cartão #{idx + 1} Descartado
                      </p>
                      <p className="text-xs text-[#7A4E24]">
                        Novo pedido em{' '}
                        <span className="font-mono-num font-extrabold text-[#8C5220]">
                          {formatCountdown(remMs)}
                        </span>
                      </p>
                    </div>
                  );
                }

                return (
                  <div
                    key={order.id}
                    className={`widi-wood-card rounded-2xl p-3.5 flex flex-col justify-between gap-3 ${
                      ready ? 'ring-2 ring-emerald-500' : ''
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold text-[#8C5220]">
                            {order.merchantName} · {order.merchantRole}
                          </p>
                          <h3 className="font-display font-extrabold text-base text-[#4A2C11]">
                            {order.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDiscardOrder(order.id)}
                          title="Descartar pedido (30s de espera)"
                          className="btn-tactile px-2 py-1 rounded-xl widi-btn-wood text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3 text-rose-700" />
                          <span>30s</span>
                        </button>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#C87D32] space-y-1.5">
                        {Object.entries(order.requirements).map(([itemId, amt]) => {
                          if (!amt) return null;
                          const have = state.inventory[itemId as ItemId] ?? 0;
                          const ok = have >= amt;
                          return (
                            <div key={itemId} className="flex items-center justify-between text-xs">
                              <span className="flex items-center gap-1.5 font-bold text-[#4A2C11]">
                                <ItemIcon itemId={itemId as ItemId} className="w-4 h-4" />
                                {ITEMS[itemId as ItemId].name}
                              </span>
                              <span
                                className={`font-mono-num font-extrabold ${
                                  ok ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {have}/{amt}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#C87D32]/50">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                        <span className="text-[#8C5220] font-extrabold">
                          +{displayCaps} Caps · +{order.rewardXp} XP
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {order.rewardGems && order.rewardGems > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-100 border border-fuchsia-600 text-fuchsia-900 font-extrabold text-[11px]">
                              <Gem className="w-3 h-3 text-fuchsia-600" />+{order.rewardGems}{' '}
                              {order.rewardGems === 1 ? 'Cristal' : 'Cristais'}
                            </span>
                          )}
                          {order.bonusItem && (
                            <span className="text-sky-700 font-extrabold">
                              +{order.bonusItem.amount} {ITEMS[order.bonusItem.itemId].shortName}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onFulfillOrder(order.id)}
                        disabled={!ready}
                        className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-green disabled:opacity-45 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <PackageCheck className="w-4 h-4" />
                        <span>{ready ? 'Entregar Pedido' : 'Itens Insuficientes'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {section === 'expeditions' && (
            <div className="space-y-4">
              {state.expeditions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-display font-extrabold uppercase tracking-wider text-[#8C5220]">
                    Expedições em Andamento
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {state.expeditions.map((exp) => {
                      const zone = EXPEDITION_ZONES[exp.zoneId];
                      const survivor = state.survivors.find((s) => s.id === exp.survivorId);
                      const ready = now >= exp.endsAt;
                      const remMs = Math.max(0, exp.endsAt - now);
                      const pct = ready
                        ? 100
                        : Math.min(100, Math.max(4, ((now - exp.startedAt) / exp.durationMs) * 100));

                      return (
                        <div key={exp.id} className="widi-wood-card p-3.5 rounded-2xl space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {survivor && (
                                <img
                                  src={SURVIVOR_PORTRAITS[survivor.survivorClass]}
                                  alt={survivor.name}
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 rounded-full object-cover border-2 border-[#8C5220] shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-display font-extrabold text-sm text-[#4A2C11] truncate">
                                  {zone.name}
                                </p>
                                <p className="text-xs text-[#7A4E24] truncate">
                                  {survivor?.name ?? 'Sobrevivente'}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`font-mono-num text-xs font-extrabold shrink-0 ${
                                ready ? 'text-emerald-700' : 'text-sky-700'
                              }`}
                            >
                              {ready ? 'Retornou!' : formatCountdown(remMs)}
                            </span>
                          </div>

                          <div className="h-2.5 w-full rounded-full bg-[#E5CCA3] border border-[#8C5220] overflow-hidden">
                            <div
                              className={`h-full transition-all duration-200 ${
                                ready ? 'bg-emerald-500' : 'bg-sky-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {ready && (
                            <button
                              type="button"
                              onClick={() => onClaimExpedition(exp.id)}
                              className="btn-tactile w-full py-2 rounded-xl widi-btn-green font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Resgatar Espólios</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {Object.values(EXPEDITION_ZONES).map((zone) => {
                  const unlocked = state.level >= zone.requiredLevel;
                  const chosenId =
                    selectedSurvivorByZone[zone.id] &&
                    idleSurvivors.some((s) => s.id === selectedSurvivorByZone[zone.id])
                      ? selectedSurvivorByZone[zone.id]
                      : idleSurvivors[0]?.id ?? '';
                  const chosenSurvivor = idleSurvivors.find((s) => s.id === chosenId);
                  const estSec = chosenSurvivor
                    ? Math.max(
                        6,
                        Math.round(
                          zone.durationSec *
                            getSurvivorExpeditionMultiplier(
                              chosenSurvivor,
                              state.leaderId,
                              state.museumArtifacts
                            )
                        )
                      )
                    : zone.durationSec;
                  const artifactChancePct = Math.round(
                    getExpeditionArtifactChance(zone.id, chosenSurvivor, state.museumArtifacts) * 100
                  );
                  const canLaunch =
                    unlocked && Boolean(chosenSurvivor) && state.energy >= zone.energyCost;

                  const zoneRarityClass =
                    zone.zoneRarity === 'epic'
                      ? 'widi-card-epic'
                      : zone.zoneRarity === 'rare'
                        ? 'widi-card-rare'
                        : '';
                  const zoneBadgeClass =
                    zone.zoneRarity === 'epic'
                      ? 'widi-rarity-badge-epic'
                      : zone.zoneRarity === 'rare'
                        ? 'widi-rarity-badge-rare'
                        : 'widi-rarity-badge-common';
                  const zoneRarityLabel =
                    zone.zoneRarity === 'epic'
                      ? 'Épica'
                      : zone.zoneRarity === 'rare'
                        ? 'Rara'
                        : 'Comum';

                  return (
                    <div
                      key={zone.id}
                      className={`widi-wood-card ${zoneRarityClass} rounded-2xl p-3.5 flex flex-col justify-between gap-3 ${
                        unlocked ? '' : 'opacity-75'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${zoneBadgeClass}`}
                          >
                            Expedição {zoneRarityLabel}
                          </span>
                          {!unlocked ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#8C5220] shrink-0">
                              <Lock className="w-3.5 h-3.5" />
                              Nv.{zone.requiredLevel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-sky-700 shrink-0">
                              <Timer className="w-3.5 h-3.5" />
                              {estSec}s
                            </span>
                          )}
                        </div>

                        <h3 className="font-display font-extrabold text-base text-[#4A2C11]">
                          {zone.name}
                        </h3>

                        <p className="text-xs text-[#7A4E24] leading-relaxed">{zone.subtitle}</p>

                        <div className="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#C87D32] space-y-1 text-xs">
                          <p className="text-[11px] font-extrabold text-[#8C5220]">Espólios:</p>
                          <div className="flex flex-wrap gap-2 font-mono-num font-bold text-emerald-800">
                            {Object.entries(zone.guaranteedRewards).map(([id, amt]) => (
                              <span key={id} className="inline-flex items-center gap-1">
                                <ItemIcon itemId={id as ItemId} className="w-3.5 h-3.5" />+{amt}
                              </span>
                            ))}
                          </div>
                          <p className="text-[11px] text-cyan-800 font-mono-num font-bold">
                            Projeto: {Math.round(zone.blueprintChance * 100)}%
                          </p>
                          <p
                            className={`text-[11px] font-mono-num font-extrabold flex items-center gap-1 ${
                              artifactChancePct > 0 ? 'text-purple-700' : 'text-[#8C5220]/70'
                            }`}
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>
                              Artefato:{' '}
                              {artifactChancePct > 0
                                ? `${artifactChancePct}%`
                                : '0% (use Raro/Épico)'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#C87D32]/50">
                        {unlocked && (
                          <div>
                            {idleSurvivors.length === 0 ? (
                              <p className="text-xs text-[#7A4E24]">Sem sobreviventes livres.</p>
                            ) : (
                              <select
                                value={chosenId}
                                onChange={(e) =>
                                  setSelectedSurvivorByZone((prev) => ({
                                    ...prev,
                                    [zone.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#8C5220] text-xs font-bold text-[#4A2C11] cursor-pointer"
                              >
                                {idleSurvivors.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name} ({RARITIES.meta[getSurvivorRarity(s)].charLabel} ·{' '}
                                    {SURVIVOR_CLASSES[s.survivorClass].label} · Nv.{s.level})
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => chosenId && onStartExpedition(zone.id, chosenId)}
                          disabled={!canLaunch}
                          className="btn-tactile w-full py-2 px-3 rounded-2xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Compass className="w-4 h-4 shrink-0" />
                          <span>
                            {!unlocked
                              ? `Nível ${zone.requiredLevel}`
                              : `Explorar (${zone.energyCost}⚡)`}
                          </span>
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'museum' && (
            <MuseumPanel
              museumArtifacts={state.museumArtifacts}
              artifactsFoundCount={state.stats.artifactsFound ?? 0}
              onGoToExpeditions={() => setSection('expeditions')}
            />
          )}
        </div>
      </div>
    </div>
  );
};

