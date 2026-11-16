import React from 'react';
import { CheckCircle2, Compass, Landmark, Sparkles } from 'lucide-react';
import { ARTIFACTS, RARITIES } from '../config/gameConfig';
import type { ArtifactId } from '../types/game';
import { getMuseumBonuses } from '../utils/stateHelpers';

interface MuseumPanelProps {
  museumArtifacts?: Partial<Record<ArtifactId, number>>;
  artifactsFoundCount?: number;
  onGoToExpeditions: () => void;
}

const ArtifactArtwork: React.FC<{ id: ArtifactId; discovered: boolean; complete: boolean }> = ({
  id,
  discovered,
  complete,
}) => {
  const opacityClass = discovered ? 'opacity-100' : 'opacity-45 grayscale';
  const glowStyle = complete ? 'drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)]' : '';

  switch (id) {
    case 'chrono_dynamo':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <circle cx="24" cy="24" r="18" fill="#BAE6FD" stroke="#0369A1" strokeWidth="3" />
          <circle cx="24" cy="24" r="12" fill="#FDE68A" stroke="#8C5220" strokeWidth="2.5" />
          <path d="M24 15v9l6 4" fill="none" stroke="#4A2C11" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="24" r="2.5" fill="#0284C7" />
        </svg>
      );
    case 'hydro_prism':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <polygon
            points="24,5 39,24 24,43 9,24"
            fill="#38BDF8"
            stroke="#0C4A6E"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon points="24,10 33,24 24,38 15,24" fill="#E0F2FE" opacity="0.7" />
          <path d="M24 14c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z" fill="#0284C7" />
        </svg>
      );
    case 'solar_compass':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <circle cx="24" cy="24" r="17" fill="#FCD34D" stroke="#8C5220" strokeWidth="3" />
          <circle cx="24" cy="24" r="12" fill="#FFFDF7" stroke="#C87D32" strokeWidth="2" />
          <polygon points="24,11 28,24 24,22 20,24" fill="#DC2626" />
          <polygon points="24,37 28,24 24,26 20,24" fill="#0284C7" />
          <circle cx="24" cy="24" r="2.5" fill="#4A2C11" />
        </svg>
      );
    case 'trade_ledger':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <rect
            x="10"
            y="8"
            width="28"
            height="32"
            rx="4"
            fill="#D97706"
            stroke="#5A2F0C"
            strokeWidth="3"
          />
          <rect x="14" y="12" width="20" height="24" rx="2" fill="#FEF3C7" />
          <circle cx="24" cy="24" r="6" fill="#FBBF24" stroke="#8C5220" strokeWidth="2" />
          <path d="M24 20v8M21 22h6" stroke="#4A2C11" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'seed_vault':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <rect
            x="13"
            y="7"
            width="22"
            height="34"
            rx="11"
            fill="#A7F3D0"
            stroke="#15803D"
            strokeWidth="3"
          />
          <rect x="15" y="31" width="18" height="8" rx="3" fill="#7E22CE" opacity="0.85" />
          <path
            d="M24 30V18m0 4c-5-1-7-5-6-8 4 0 6 3 6 8zm0 2c5-1 7-5 6-8-4 0-6 3-6 8z"
            fill="#16A34A"
            stroke="#14532D"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'oasis_heart':
      return (
        <svg viewBox="0 0 48 48" className={`w-11 h-11 ${opacityClass} ${glowStyle}`}>
          <polygon
            points="24,6 40,18 34,39 14,39 8,18"
            fill="#C084FC"
            stroke="#581C87"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon points="24,11 34,19 30,34 18,34 14,19" fill="#FDE047" opacity="0.88" />
          <circle cx="24" cy="24" r="5" fill="#34D399" stroke="#065F46" strokeWidth="2" />
        </svg>
      );
  }
};

export const MuseumPanel: React.FC<MuseumPanelProps> = ({
  museumArtifacts,
  artifactsFoundCount = 0,
  onGoToExpeditions,
}) => {
  const bonuses = getMuseumBonuses(museumArtifacts);
  const artifactList = Object.values(ARTIFACTS);

  const activeBonusPills: string[] = [];
  if (bonuses.globalSpeedBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.globalSpeedBonusPct}% Eficiência Global`);
  }
  if (bonuses.cropSpeedBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.cropSpeedBonusPct}% Vel. Agrícola`);
  }
  if (bonuses.extraHarvestChance > 0) {
    activeBonusPills.push(`+${Math.round(bonuses.extraHarvestChance * 100)}% Colheita Extra`);
  }
  if (bonuses.waterBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.waterBonusPct}% Água Pura`);
  }
  if (bonuses.expeditionSpeedBonusPct > 0) {
    activeBonusPills.push(`-${bonuses.expeditionSpeedBonusPct}% Tempo Expedição`);
  }
  if (bonuses.artifactFindBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.artifactFindBonusPct}% Chance Artefato`);
  }
  if (bonuses.capsRewardBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.capsRewardBonusPct}% Caps (Pedidos/Nave)`);
  }
  if (bonuses.maxEnergyBonus > 0) {
    activeBonusPills.push(`+${bonuses.maxEnergyBonus}⚡ Energia Máx.`);
  }
  if (bonuses.xpBonusPct > 0) {
    activeBonusPills.push(`+${bonuses.xpBonusPct}% XP`);
  }

  return (
    <div className="space-y-4">
      {/* Museum Summary Header */}
      <div className="widi-parchment-sub rounded-2xl p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl widi-btn-epic flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11]">
                Museu de Relíquias do Oásis ({bonuses.completedCount}/{bonuses.totalCount})
              </h3>
              <p className="text-[11px] sm:text-xs font-medium text-[#7A4E24]">
                Encontre relíquias nas <strong className="text-sky-700">Expedições Raras/Épicas</strong> ou nos{' '}
                <strong className="text-purple-700">Baús & Cápsulas da Loja</strong> ({artifactsFoundCount} fragmentos descobertos).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToExpeditions}
            className="btn-tactile px-3 py-1.5 rounded-xl widi-btn-amber font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Ir para Expedições</span>
          </button>
        </div>

        {/* Active Passives Strip */}
        <div className="pt-2 border-t border-[#C87D32]/50">
          {activeBonusPills.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-[#8C5220] inline-flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Passivos Permanentes Ativos:
              </span>
              {activeBonusPills.map((pill) => (
                <span
                  key={pill}
                  className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-600 text-emerald-900 font-extrabold text-[11px]"
                >
                  {pill}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] font-semibold text-[#7A4E24]">
              Complete relíquias nas <strong className="text-sky-700">Expedições</strong> ou nos{' '}
              <strong className="text-purple-700">Baús da Loja</strong> para ativar bônus passivos permanentes em toda a base!
            </p>
          )}
        </div>
      </div>

      {/* Stylized Relic Pedestals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {artifactList.map((cfg) => {
          const collected = museumArtifacts?.[cfg.id] ?? 0;
          const isComplete = collected >= cfg.requiredFragments;
          const isDiscovered = collected > 0;
          const progressPct = Math.min(100, Math.round((collected / cfg.requiredFragments) * 100));
          const cardClass =
            cfg.rarity === 'epic'
              ? isDiscovered
                ? 'widi-card-epic'
                : 'widi-wood-card'
              : isDiscovered
                ? 'widi-card-rare'
                : 'widi-wood-card';
          const badgeClass =
            cfg.rarity === 'epic' ? 'widi-rarity-badge-epic' : 'widi-rarity-badge-rare';

          return (
            <div
              key={cfg.id}
              className={`${cardClass} rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 ${
                isComplete ? 'ring-2 ring-emerald-500 shadow-lg' : ''
              }`}
            >
              {/* Top Row: Rarity + Fragment Counter */}
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${badgeClass}`}
                >
                  {RARITIES.meta[cfg.rarity].charLabel}
                </span>
                <span className="font-mono-num text-[11px] font-extrabold text-[#8C5220]">
                  {collected}/{cfg.requiredFragments} frag.
                </span>
              </div>

              {/* Stylized Visual Pedestal */}
              <div className="relative flex flex-col items-center justify-end pt-2 pb-1">
                {/* Aura halo behind relic */}
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all ${
                    isComplete
                      ? cfg.rarity === 'epic'
                        ? 'bg-gradient-to-b from-purple-100 to-amber-100 border-amber-500 shadow-[0_0_18px_rgba(245,158,11,0.55)]'
                        : 'bg-gradient-to-b from-sky-100 to-emerald-100 border-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.45)]'
                      : isDiscovered
                        ? 'bg-[#FFFDF7] border-sky-400'
                        : 'bg-[#EAD6B3] border-[#B48A5A]'
                  }`}
                >
                  <ArtifactArtwork id={cfg.id} discovered={isDiscovered} complete={isComplete} />
                </div>

                {/* Stepped Stone/Gold Pedestal Base with Socketed Fragment Gems */}
                <div className="w-24 h-3 rounded-t-md bg-gradient-to-b from-[#D7B382] to-[#A67038] border-2 border-b-0 border-[#6B421B] -mt-1 flex items-center justify-center gap-1.5">
                  {Array.from({ length: cfg.requiredFragments }).map((_, idx) => {
                    const filled = idx < collected;
                    return (
                      <span
                        key={idx}
                        className={`w-2 h-2 rounded-full border ${
                          filled
                            ? cfg.rarity === 'epic'
                              ? 'bg-amber-300 border-purple-900 shadow-[0_0_4px_#f59e0b]'
                              : 'bg-sky-300 border-sky-900 shadow-[0_0_4px_#38bdf8]'
                            : 'bg-[#5A3514] border-[#3E240D]'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="w-28 h-2.5 rounded-b-lg bg-gradient-to-b from-[#8C5220] to-[#5D3411] border-2 border-[#4A2C11] shadow" />
              </div>

              {/* Title & Description */}
              <div className="text-center space-y-0.5">
                <h4 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] truncate">
                  {cfg.name}
                </h4>
                <p className="text-[10px] font-bold text-[#8C5220] uppercase tracking-wider">
                  {cfg.eraTag}
                </p>
                <p className="text-[11px] text-[#6B421B] leading-snug pt-0.5">{cfg.description}</p>
              </div>

              {/* Progress Bar + Permanent Passive Bonus */}
              <div className="space-y-1.5 pt-1">
                <div className="h-2 w-full rounded-full bg-[#E5CCA3] border border-[#8C5220] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isComplete
                        ? 'bg-emerald-500'
                        : cfg.rarity === 'epic'
                          ? 'bg-purple-500'
                          : 'bg-sky-500'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold flex items-center justify-between gap-1.5 ${
                    isComplete
                      ? 'bg-emerald-100 border-emerald-600 text-emerald-900'
                      : 'bg-[#FFFDF7] border-[#C87D32] text-[#8C5220]'
                  }`}
                >
                  <span className="flex items-center gap-1 min-w-0 truncate">
                    {isComplete ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    )}
                    <span className="truncate">{cfg.bonusLabel}</span>
                  </span>
                  <span className="text-[9px] uppercase tracking-wide shrink-0 px-1.5 py-0.5 rounded bg-black/5">
                    {isComplete ? 'Ativo' : 'Passivo'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
