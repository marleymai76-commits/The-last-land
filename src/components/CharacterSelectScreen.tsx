import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Droplets,
  Flag,
  Hammer,
  Sparkles,
  Sprout,
  User,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  LEADER_PORTRAITS,
  LEADERS,
  RARITIES,
  TITLE_BACKDROP_IMAGE,
} from '../config/gameConfig';
import type { LeaderConfig } from '../config/gameConfig';
import type { LeaderId } from '../types/game';

interface CharacterSelectScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onConfirmLeader: (leaderId: LeaderId, baseName: string) => void;
  onBackToTitle?: () => void;
}

const LEADER_ORDER: LeaderId[] = [
  'common_survivor',
  'desert_nomad',
  'botanical_mutant',
  'scrap_cyborg',
];

const ACCENT_ICONS: Record<LeaderConfig['accentColor'], React.ReactNode> = {
  amber: <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />,
  sky: <Droplets className="w-4 h-4 text-sky-700 shrink-0" />,
  emerald: <Sprout className="w-4 h-4 text-emerald-700 shrink-0" />,
  orange: <Wrench className="w-4 h-4 text-orange-700 shrink-0" />,
};

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  muted,
  onToggleMute,
  onConfirmLeader,
  onBackToTitle,
}) => {
  const [selectedLeader, setSelectedLeader] = useState<LeaderId | null>(null);
  const [baseName, setBaseName] = useState<string>('Oásis Esperança');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const activeLeaderCfg = selectedLeader ? LEADERS[selectedLeader] : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeader) return;
    const cleanBase = baseName.trim() || 'Oásis Esperança';
    onConfirmLeader(selectedLeader, cleanBase);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#BAE6FD] to-[#FDE68A] text-[#4A2C11] select-none flex flex-col">
      {/* Sunlit Backdrop */}
      <img
        src={TITLE_BACKDROP_IMAGE}
        alt="Horizonte do deserto de The Last Land"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 247, 230, 0.72) 0%, rgba(255, 247, 230, 0.88) 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 sm:pt-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBackToTitle && (
            <button
              type="button"
              onClick={onBackToTitle}
              aria-label="Voltar à tela inicial"
              className="btn-tactile flex items-center gap-1 px-2.5 py-1.5 rounded-full widi-pill text-[#4A2C11] cursor-pointer text-xs font-extrabold shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#8C5220]" />
              <span>Voltar</span>
            </button>
          )}
          <span className="px-3 py-1 rounded-full widi-pill text-[11px] sm:text-xs font-extrabold tracking-wider uppercase text-[#4A2C11] truncate">
            Nova Expedição
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 rounded-full widi-pill text-[#4A2C11] cursor-pointer text-xs font-extrabold"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#7A4E24]" />
          ) : (
            <Volume2 className="w-4 h-4 text-emerald-700" />
          )}
          <span className="hidden sm:inline">{muted ? 'Som Desligado' : 'Som Ligado'}</span>
        </button>
      </div>

      {/* Main Content */}
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden game-scroll px-3 sm:px-6 py-3 sm:py-4"
      >
        <div className="max-w-6xl mx-auto flex flex-col gap-4 pb-4">
          {/* Header + Base Name Box */}
          <div className="widi-parchment rounded-3xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 48 48"
                className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-[0_2px_0_rgba(107,58,16,0.5)]"
                aria-hidden="true"
              >
                <path
                  d="M24 34 C24 18 38 11 44 11 C44 25 35 34 24 34 Z"
                  fill="#22C55E"
                  stroke="#14532D"
                  strokeWidth="2.5"
                />
                <path
                  d="M24 34 C24 20 11 16 6 16 C6 28 14 34 24 34 Z"
                  fill="#4ADE80"
                  stroke="#14532D"
                  strokeWidth="2.5"
                />
                <line
                  x1="24"
                  y1="32"
                  x2="24"
                  y2="45"
                  stroke="#854D0E"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#FFFDF7] widi-title-outline tracking-tight">
                  THE LAST LAND · ESCOLHA SEU LÍDER
                </h1>
                <p className="text-xs sm:text-sm text-[#6B421B] font-bold">
                  Cada líder possui uma raridade (Simples, Raro ou Épico) e bônus exclusivos na ilha 3D.
                </p>
              </div>
            </div>

            <div className="widi-parchment-sub rounded-2xl p-2.5 sm:min-w-[280px] lg:w-[320px]">
              <label
                htmlFor="base-name-input"
                className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#8C5220] mb-1"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Nome da Base (Opcional)</span>
              </label>
              <input
                id="base-name-input"
                type="text"
                maxLength={24}
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="Ex: Oásis Esperança"
                className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#8C5220] focus:outline-none text-sm font-display font-extrabold text-[#4A2C11] placeholder:text-[#9A744C]"
              />
            </div>
          </div>

          {/* 4 Leader Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {LEADER_ORDER.map((id) => {
              const leader = LEADERS[id];
              const isSelected = selectedLeader === id;
              const rarityMeta = RARITIES.meta[leader.rarity];
              const cardSurface =
                leader.rarity === 'epic'
                  ? 'widi-card-epic'
                  : leader.rarity === 'rare'
                    ? 'widi-card-rare'
                    : 'widi-wood-card';
              const badgeClass =
                leader.rarity === 'epic'
                  ? 'widi-rarity-badge-epic'
                  : leader.rarity === 'rare'
                    ? 'widi-rarity-badge-rare'
                    : 'widi-rarity-badge-common';
              const frameGrad =
                leader.rarity === 'epic'
                  ? 'from-fuchsia-300 via-purple-600 to-amber-500'
                  : leader.rarity === 'rare'
                    ? 'from-sky-300 via-blue-500 to-indigo-800'
                    : 'from-emerald-300 via-amber-500 to-amber-800';

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedLeader(id)}
                  aria-pressed={isSelected}
                  className={`${cardSurface} text-left rounded-3xl p-4 flex flex-col justify-between gap-3 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'ring-4 ring-emerald-500 -translate-y-1 shadow-2xl'
                      : 'hover:-translate-y-0.5'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-[3px] rounded-2xl bg-gradient-to-b ${frameGrad} shadow-md shrink-0 relative`}
                      >
                        {!imgErrors[id] ? (
                          <img
                            src={LEADER_PORTRAITS[id]}
                            alt={leader.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [id]: true }))
                            }
                            className="w-16 h-16 rounded-[13px] object-cover block bg-[#FFF7E6]"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-[13px] bg-[#FFF7E6] flex items-center justify-center">
                            <User className="w-8 h-8 text-[#8C5220]" />
                          </div>
                        )}
                        {isSelected && (
                          <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center shadow">
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span
                            className={`${badgeClass} text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full`}
                          >
                            {rarityMeta.charLabel}
                          </span>
                          <span className="text-[10px] font-extrabold text-[#7A4E24]">
                            {leader.speciesTag}
                          </span>
                        </div>
                        <h2 className="font-display font-extrabold text-base text-[#4A2C11] leading-tight break-words">
                          {leader.name}
                        </h2>
                        <p className="text-[11px] font-extrabold text-[#8C5220]">
                          {leader.subtitle}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs font-medium text-[#5D3816] leading-relaxed break-words">
                      {leader.visualDesc}
                    </p>
                  </div>

                  <div className="widi-parchment-sub rounded-2xl p-2.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[#8C5220]">
                      {ACCENT_ICONS[leader.accentColor]}
                      <span>Bônus de Liderança</span>
                    </div>
                    <ul className="space-y-1">
                      {leader.bonusesSummary.map((line) => (
                        <li
                          key={line}
                          className="text-[11px] font-bold text-[#4A2C11] leading-snug flex items-start gap-1.5"
                        >
                          <span className="text-emerald-700 font-black leading-none mt-0.5">•</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Confirmation Footer */}
          <div className="widi-parchment rounded-3xl p-3.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3.5">
            {activeLeaderCfg ? (
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl widi-slot-wood flex items-center justify-center shrink-0">
                  {activeLeaderCfg.id === 'common_survivor' ? (
                    <Sparkles className="w-5 h-5 text-amber-700" />
                  ) : activeLeaderCfg.id === 'desert_nomad' ? (
                    <Compass className="w-5 h-5 text-sky-700" />
                  ) : activeLeaderCfg.id === 'botanical_mutant' ? (
                    <Sprout className="w-5 h-5 text-emerald-700" />
                  ) : (
                    <Hammer className="w-5 h-5 text-orange-700" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-display font-extrabold text-[#4A2C11] truncate">
                    Líder: {activeLeaderCfg.name} · Base "{baseName.trim() || 'Oásis Esperança'}"
                  </p>
                  <p className="text-xs text-emerald-800 font-bold break-words">
                    Ativo: {activeLeaderCfg.bonusesSummary.join(' | ')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-[#4A2C11]">
                <User className="w-5 h-5 text-[#8C5220] shrink-0" />
                <p className="text-xs sm:text-sm font-bold">
                  Toque em um dos <strong>4 líderes</strong> acima para visualizar seus bônus e fundar a base.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedLeader}
              className="btn-tactile px-6 py-3 rounded-2xl widi-btn-green disabled:opacity-45 font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Flag className="w-4 h-4" />
              <span>Fundar Assentamento</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
