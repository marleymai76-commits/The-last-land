import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Compass,
  Radio,
  Sparkles,
  Star,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  BUILDINGS,
  EXPEDITION_ZONES,
  GAME_BALANCE,
  ITEMS,
  RARITIES,
  SURVIVOR_CLASSES,
  SURVIVOR_PORTRAITS,
} from '../config/gameConfig';
import type { GameState, Rarity, SurvivorState } from '../types/game';
import {
  computeSurvivorCapacity,
  getSurvivorBonusPercentLabel,
  getSurvivorRarity,
  getSurvivorStars,
  getSurvivorStarUpgradeCost,
  getSurvivorTrainingCost,
} from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

interface SurvivorsPanelProps {
  state: GameState;
  onClose: () => void;
  onAssignSurvivor: (plotIndex: number, survivorId: string | null) => void;
  onRadioRecruit: (
    payment: 'caps' | 'blueprint',
    e: React.MouseEvent<HTMLButtonElement>
  ) => SurvivorState | null;
  onTrainSurvivor: (survivorId: string, e: React.MouseEvent<HTMLButtonElement>) => void;
  onPromoteSurvivorStar: (survivorId: string, e: React.MouseEvent<HTMLButtonElement>) => void;
  onGoToExpeditions: () => void;
}

const FRAME_BY_RARITY: Record<
  Rarity,
  { ring: string; card: string; badge: string }
> = {
  common: {
    ring: 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-800',
    card: 'widi-wood-card',
    badge: 'widi-rarity-badge-common',
  },
  rare: {
    ring: 'bg-gradient-to-b from-sky-300 via-blue-500 to-indigo-800 shadow-[0_0_12px_rgba(37,99,235,0.45)]',
    card: 'widi-card-rare',
    badge: 'widi-rarity-badge-rare',
  },
  epic: {
    ring: 'bg-gradient-to-b from-fuchsia-300 via-purple-600 to-amber-500 shadow-[0_0_16px_rgba(147,51,234,0.55)]',
    card: 'widi-card-epic',
    badge: 'widi-rarity-badge-epic',
  },
};

export const SurvivorsPanel: React.FC<SurvivorsPanelProps> = ({
  state,
  onClose,
  onAssignSurvivor,
  onRadioRecruit,
  onTrainSurvivor,
  onPromoteSurvivorStar,
  onGoToExpeditions,
}) => {
  const [revealState, setRevealState] = useState<
    | null
    | { phase: 'tuning' }
    | { phase: 'revealed'; survivor: SurvivorState }
  >(null);

  useEffect(() => {
    return () => {
      // No dangling state on unmount
    };
  }, []);

  const capacity = computeSurvivorCapacity(state.plots);
  const canRecruitMore = state.survivors.length < capacity;
  const maxSurvivorLevel = GAME_BALANCE.economy.survivorTraining.maxLevel;
  const maxSurvivorStars = GAME_BALANCE.economy.survivorTraining.maxStars;
  const { capsCost, blueprintCost, odds } = RARITIES.radioRecruit;

  const canPayCaps = canRecruitMore && state.inventory.caps >= capsCost;
  const canPayBlueprint = canRecruitMore && (state.inventory.blueprint ?? 0) >= blueprintCost;

  const assignablePlots = state.plots.filter(
    (p) => p.kind === 'building' && p.buildingId && p.buildingId !== 'shelter'
  );

  const handleTriggerRadio = (
    payment: 'caps' | 'blueprint',
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const recruited = onRadioRecruit(payment, e);
    if (!recruited) return;
    setRevealState({ phase: 'tuning' });
    window.setTimeout(() => {
      setRevealState({ phase: 'revealed', survivor: recruited });
    }, 520);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Equipe da Base"
    >
      <div className="widi-parchment rounded-3xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-[#EBD4AE] border-b-2 border-[#C87D32] shrink-0">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
              Equipe da Base & Rádio
            </h2>
            <p className="text-xs font-bold text-[#6B421B] truncate">
              Aloque especialistas, treine níveis ou capte sobreviventes Raros e Épicos via Rádio.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="widi-pill flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono-num font-extrabold text-[#4A2C11]">
              <Users className="w-3.5 h-3.5 text-[#8C5220]" />
              <span>
                {state.survivors.length}/{capacity}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar equipe"
              className="btn-tactile p-1.5 rounded-full widi-btn-wood cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-5 game-scroll">
          {/* Active Survivors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {state.survivors.map((survivor) => {
              const cls = SURVIVOR_CLASSES[survivor.survivorClass];
              const rarity = getSurvivorRarity(survivor);
              const rarityMeta = RARITIES.meta[rarity];
              const frame = FRAME_BY_RARITY[rarity];
              const activeExp = survivor.expeditionId
                ? state.expeditions.find((e) => e.id === survivor.expeditionId)
                : undefined;
              const assignedPlot =
                survivor.assignedPlotIndex !== null
                  ? state.plots[survivor.assignedPlotIndex]
                  : undefined;

              const isMaxLevel = survivor.level >= maxSurvivorLevel;
              const trainCost = getSurvivorTrainingCost(survivor.level, rarity);
              const canTrain =
                !isMaxLevel &&
                state.inventory.caps >= trainCost.caps &&
                state.inventory.bread >= trainCost.bread;

              const stars = getSurvivorStars(survivor);
              const isMaxStars = stars >= maxSurvivorStars;
              const starCost = getSurvivorStarUpgradeCost(stars);
              const canPromoteStar = Boolean(
                !isMaxStars &&
                  starCost &&
                  state.inventory.caps >= starCost.caps &&
                  (state.inventory.blueprint ?? 0) >= starCost.blueprint
              );
              const nextStarNumber = stars + 1;
              const rarityPromotionHint =
                nextStarNumber === 3 && rarity === 'common'
                  ? ' · Evolui p/ RARO!'
                  : nextStarNumber === 5 && rarity !== 'epic'
                    ? ' · Evolui p/ ÉPICO!'
                    : '';

              return (
                <div
                  key={survivor.id}
                  className={`${frame.card} rounded-2xl p-3.5 flex flex-col justify-between gap-3 min-w-0`}
                >
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Portrait + Visual Star Rank (★) directly below the portrait */}
                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <div className="relative">
                          <div className={`p-[3px] rounded-2xl ${frame.ring}`}>
                            <img
                              src={SURVIVOR_PORTRAITS[survivor.survivorClass]}
                              alt={survivor.name}
                              referrerPolicy="no-referrer"
                              className="w-15 h-15 rounded-[13px] object-cover bg-[#FFF7E6] block"
                            />
                          </div>
                          <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#4A2C11] border border-[#FACC15] font-mono-num text-[10px] font-extrabold text-[#FEF08A] shadow">
                            Nv.{survivor.level}
                          </span>
                        </div>

                        {/* Visual Stars (★ to ★★★★★) below portrait */}
                        <div
                          className="flex items-center justify-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFFDF7] border border-[#C87D32] shadow-xs"
                          aria-label={`Rank ${stars} de ${maxSurvivorStars} estrelas`}
                          title={`Rank ${stars}/${maxSurvivorStars}★ · Multiplicador permanente de eficiência: ×${(1 + (stars - 1) * GAME_BALANCE.economy.survivorTraining.starSpeedBonusPerStar).toFixed(2)}`}
                        >
                          {Array.from({ length: maxSurvivorStars }).map((_, idx) => {
                            const active = idx < stars;
                            return (
                              <Star
                                key={idx}
                                className={`w-3 h-3 ${
                                  active
                                    ? 'fill-amber-400 text-amber-600 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)]'
                                    : 'fill-[#E6D2B2] text-[#A47948]'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span
                            className={`${frame.badge} px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide`}
                          >
                            {rarityMeta.charLabel}
                          </span>
                          <span className="text-[11px] font-extrabold text-[#7A4E24]">
                            {cls.label}
                          </span>
                        </div>
                        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] truncate leading-tight">
                          {survivor.name}
                        </h3>

                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-600 font-mono-num text-[10px] font-extrabold text-[#6B421B]">
                            Rank {stars}★ (×
                            {(
                              1 +
                              (stars - 1) *
                                GAME_BALANCE.economy.survivorTraining.starSpeedBonusPerStar
                            ).toFixed(2)}{' '}
                            Efic.)
                          </span>
                        </div>

                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFFDF7] border border-[#C87D32] text-[10px] font-extrabold text-emerald-800 max-w-full">
                          <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="truncate">{getSurvivorBonusPercentLabel(survivor)}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] font-medium text-[#5D3816] leading-snug">
                      {rarityMeta.charDesc}
                    </p>

                    {/* Training & Star Rank Evolution Box */}
                    <div className="widi-parchment-sub p-2.5 rounded-xl space-y-2">
                      {/* Level Training */}
                      {isMaxLevel ? (
                        <p className="text-[11px] font-mono-num text-emerald-800 font-extrabold text-center">
                          Treinamento Nv. Máximo (Nv.{maxSurvivorLevel})
                        </p>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="font-bold text-[#6B421B]">
                              Treinar Nv.{survivor.level} → {survivor.level + 1}
                            </span>
                            <span className="font-mono-num font-extrabold text-[#4A2C11]">
                              {trainCost.caps} Caps · {trainCost.bread} Pão
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => onTrainSurvivor(survivor.id, e)}
                            disabled={!canTrain}
                            className="btn-tactile w-full py-1.5 px-3 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Treinar Nível (+8% Efic.)</span>
                          </button>
                        </div>
                      )}

                      {/* Star Rank Promotion (Caps + Blueprint) */}
                      <div className="pt-1.5 border-t border-[#D7B382]/80 space-y-1">
                        {isMaxStars || !starCost ? (
                          <p className="text-[11px] font-mono-num text-purple-800 font-extrabold text-center flex items-center justify-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-600" />
                            <span>Rank Estelar Máximo (5★ Épico)</span>
                          </p>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-1 text-[11px]">
                              <span className="font-bold text-[#6B421B] truncate">
                                Rank {stars}★ → {nextStarNumber}★{rarityPromotionHint}
                              </span>
                              <span className="font-mono-num font-extrabold text-[#4A2C11] shrink-0">
                                {starCost.caps} Caps · {starCost.blueprint} Proj.
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => onPromoteSurvivorStar(survivor.id, e)}
                              disabled={!canPromoteStar}
                              className="btn-tactile w-full py-1.5 px-3 rounded-xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-200 shrink-0" />
                              <span>
                                Evoluir {nextStarNumber}★ (+12% Efic.{rarityPromotionHint})
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Assignment Controls */}
                  <div className="pt-2 border-t border-[#D7B382] space-y-2 min-w-0">
                    {activeExp ? (
                      <div className="p-2 rounded-xl bg-sky-100 border border-sky-600 flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-sky-900 font-bold min-w-0 truncate">
                          <Compass className="w-4 h-4 text-sky-700 shrink-0" />
                          <span className="truncate">
                            Em {EXPEDITION_ZONES[activeExp.zoneId].name}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={onGoToExpeditions}
                          className="text-sky-800 underline font-extrabold cursor-pointer shrink-0"
                        >
                          Ver
                        </button>
                      </div>
                    ) : assignedPlot && assignedPlot.buildingId ? (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-emerald-100 border border-emerald-700 text-xs">
                        <span className="flex items-center gap-1.5 text-emerald-950 font-bold min-w-0 truncate">
                          <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span className="truncate">
                            Lote #{assignedPlot.index + 1} · {BUILDINGS[assignedPlot.buildingId].name}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onAssignSurvivor(assignedPlot.index, null)}
                          title="Desalocar"
                          className="p-1 rounded-lg text-emerald-900 hover:text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-[#7A4E24]">
                          Alocar em uma construção:
                        </label>
                        {assignablePlots.length === 0 ? (
                          <p className="text-xs text-[#7A4E24]">Nenhuma construção disponível.</p>
                        ) : (
                          <select
                            value=""
                            onChange={(e) => {
                              const idx = Number(e.target.value);
                              if (!Number.isNaN(idx)) {
                                onAssignSurvivor(idx, survivor.id);
                              }
                            }}
                            className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#8C5220] text-xs font-bold text-[#4A2C11] focus:outline-none cursor-pointer"
                          >
                            <option value="" disabled>
                              Escolha um lote...
                            </option>
                            {assignablePlots.map((p) => (
                              <option key={p.index} value={p.index}>
                                Lote #{p.index + 1} — {BUILDINGS[p.buildingId!].name}
                                {p.assignedSurvivorId ? ' (Ocupado)' : ''}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Radio Recruit Gacha Section */}
          <section className="widi-parchment-sub rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display font-extrabold text-base text-[#4A2C11] flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#8C5220]" />
                  <span>Sinal de Rádio (Recrutar Sobrevivente)</span>
                </h3>
                <p className="text-xs font-medium text-[#6B421B]">
                  {canRecruitMore
                    ? `Você tem ${capacity - state.survivors.length} vaga(s) no Abrigo. Sorteie especialistas com raridade!`
                    : 'Construa ou melhore um Abrigo Reforçado para liberar novas vagas.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-extrabold">
                <span className="widi-rarity-badge-common px-2 py-0.5 rounded-full">
                  {Math.round(odds.common * 100)}% Simples
                </span>
                <span className="widi-rarity-badge-rare px-2 py-0.5 rounded-full">
                  {Math.round(odds.rare * 100)}% Raro
                </span>
                <span className="widi-rarity-badge-epic px-2 py-0.5 rounded-full">
                  {Math.round(odds.epic * 100)}% Épico
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="widi-wood-card rounded-2xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-sm text-[#4A2C11]">Transmissão por Caps</p>
                  <p className="text-xs font-mono-num font-bold text-[#7A4E24] flex items-center gap-1">
                    <ItemIcon itemId="caps" className="w-4 h-4" />
                    <span>
                      {state.inventory.caps}/{capsCost} Caps
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleTriggerRadio('caps', e)}
                  disabled={!canPayCaps}
                  className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{canRecruitMore ? 'Enviar Sinal' : 'Sem Vaga'}</span>
                </button>
              </div>

              <div className="widi-wood-card rounded-2xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-sm text-[#4A2C11]">
                    Frequência Projeto Antigo
                  </p>
                  <p className="text-xs font-mono-num font-bold text-[#7A4E24] flex items-center gap-1">
                    <ItemIcon itemId="blueprint" className="w-4 h-4" />
                    <span>
                      {state.inventory.blueprint ?? 0}/{blueprintCost} {ITEMS.blueprint.shortName}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleTriggerRadio('blueprint', e)}
                  disabled={!canPayBlueprint}
                  className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{canRecruitMore ? 'Sintonizar' : 'Sem Vaga'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Radio Card Reveal Sub-Overlay */}
        {revealState && (
          <div className="absolute inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
            {revealState.phase === 'tuning' ? (
              <div className="widi-parchment rounded-3xl p-6 max-w-xs w-full text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full widi-btn-blue flex items-center justify-center animate-bounce">
                  <Radio className="w-7 h-7" />
                </div>
                <h3 className="font-display font-extrabold text-base text-[#4A2C11]">
                  Sintonizando Sinal de Rádio...
                </h3>
                <p className="text-xs font-bold text-[#7A4E24]">
                  Localizando sobrevivente nos arredores do oásis...
                </p>
              </div>
            ) : (
              (() => {
                const s = revealState.survivor;
                const r = getSurvivorRarity(s);
                const rMeta = RARITIES.meta[r];
                const frame = FRAME_BY_RARITY[r];
                const cls = SURVIVOR_CLASSES[s.survivorClass];
                return (
                  <div
                    className={`anim-card-reveal ${frame.card} rounded-3xl p-5 max-w-xs w-full text-center space-y-3.5 shadow-2xl`}
                  >
                    <span
                      className={`inline-block ${frame.badge} px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider`}
                    >
                      Sobrevivente {rMeta.charLabel}!
                    </span>

                    <div className="flex flex-col items-center gap-1.5">
                      <div className={`mx-auto w-22 h-22 p-1 rounded-2xl ${frame.ring}`}>
                        <img
                          src={SURVIVOR_PORTRAITS[s.survivorClass]}
                          alt={s.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-[13px] object-cover bg-[#FFF7E6]"
                        />
                      </div>
                      <div className="inline-flex items-center justify-center gap-0.5 px-2.5 py-0.5 rounded-full bg-[#FFFDF7] border border-[#C87D32]">
                        {Array.from({ length: maxSurvivorStars }).map((_, idx) => {
                          const active = idx < getSurvivorStars(s);
                          return (
                            <Star
                              key={idx}
                              className={`w-3.5 h-3.5 ${
                                active
                                  ? 'fill-amber-400 text-amber-600'
                                  : 'fill-[#E6D2B2] text-[#A47948]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display font-extrabold text-lg text-[#4A2C11]">
                        {s.name}
                      </h3>
                      <p className="text-xs font-extrabold text-[#8C5220]">{cls.label}</p>
                    </div>

                    <div className="widi-parchment-sub rounded-xl p-2.5 text-xs font-bold text-[#4A2C11] space-y-1">
                      <p className="text-emerald-800">{getSurvivorBonusPercentLabel(s)}</p>
                      <p className="text-[11px] text-[#6B421B]">{rMeta.charDesc}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRevealState(null)}
                      className="btn-tactile w-full py-2.5 rounded-xl widi-btn-green font-extrabold text-sm cursor-pointer"
                    >
                      Boas-vindas à Base!
                    </button>
                  </div>
                );
              })()
            )}
          </div>
        )}
      </div>
    </div>
  );
};
