import React, { useEffect, useState } from 'react';
import { LogOut, Play, Sparkles, User, Users, Volume2, VolumeX } from 'lucide-react';
import { LEADER_PORTRAITS, LEADERS, RARITIES } from '../config/gameConfig';
import { TitleIslandBackdrop } from '../three/TitleIslandBackdrop';
import type { LeaderId } from '../types/game';

interface TitleScreenProps {
  hasExistingSave: boolean;
  savedLevel: number;
  savedBaseName: string;
  savedLeaderId: LeaderId;
  muted: boolean;
  onToggleMute: () => void;
  onStartOrContinue: () => void;
  onNewGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasExistingSave,
  savedLevel,
  savedBaseName,
  savedLeaderId,
  muted,
  onToggleMute,
  onStartOrContinue,
  onNewGame,
}) => {
  const [showFarewell, setShowFarewell] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const leaderCfg = LEADERS[savedLeaderId] ?? LEADERS.common_survivor;
  const leaderPortrait = LEADER_PORTRAITS[savedLeaderId] ?? LEADER_PORTRAITS.common_survivor;
  const rarityMeta = RARITIES.meta[leaderCfg.rarity];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (showFarewell) {
        if (e.key === 'Escape') setShowFarewell(false);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartOrContinue();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartOrContinue, showFarewell]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gradient-to-b from-[#0EA5E9] via-[#38BDF8] to-[#BAE6FD] select-none flex flex-col justify-between">
      {/* Animated 3D WidiLand Floating Island Diorama */}
      <TitleIslandBackdrop leaderId={savedLeaderId} />

      {/* Subtle Solar Halo & Top/Bottom Readability Vignettes (no blur over WebGL) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 16%, rgba(254, 249, 195, 0.42) 0%, rgba(254, 240, 138, 0.08) 38%, rgba(12, 74, 110, 0.14) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
        style={{
          background:
            'linear-gradient(180deg, rgba(14, 116, 144, 0) 0%, rgba(12, 74, 110, 0.28) 100%)',
        }}
      />

      {/* Top Controls Bar: Discreet Exit (left) & Audio Toggle (right) */}
      <div className="relative z-20 w-full px-3.5 pt-3.5 sm:px-6 sm:pt-5 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setShowFarewell(true)}
          aria-label="Sair do jogo"
          className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full widi-pill text-xs sm:text-sm font-extrabold text-[#4A2C11] cursor-pointer hover:brightness-105"
        >
          <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8C5220]" />
          <span>Sair</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="btn-tactile flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full widi-pill text-xs sm:text-sm font-extrabold text-[#4A2C11] cursor-pointer hover:brightness-105"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7A4E24]" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-700" />
          )}
          <span className="whitespace-nowrap">{muted ? 'Mudo' : 'Som'}</span>
        </button>
      </div>

      {/* Upper-Center Stylized 3D/Cartoon WidiLand Title Emblem + Active Save Pill */}
      <div className="relative z-10 w-full max-w-xl mx-auto px-4 pt-1 sm:pt-2 flex flex-col items-center text-center pointer-events-none">
        <div className="relative inline-flex flex-col items-center">
          {/* Solar burst glow behind logo */}
          <div
            className="absolute -inset-x-8 -inset-y-4 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(254, 240, 138, 0.65) 0%, rgba(251, 191, 36, 0.18) 48%, rgba(251, 191, 36, 0) 75%)',
            }}
          />

          {/* Wooden & Gold Plaquard Crest */}
          <div className="relative px-4 py-1 rounded-full bg-gradient-to-b from-[#FFF8EB] to-[#EAD1AA] border-2 border-[#8C5220] shadow-[0_3px_0_rgba(74,44,17,0.75)] mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-[10px] sm:text-xs font-extrabold tracking-widest uppercase text-[#6B3A10]">
              Edição Oásis 3D
            </span>
          </div>

          <svg
            viewBox="0 0 520 144"
            className="relative w-[300px] sm:w-[430px] max-w-[92vw] h-auto drop-shadow-[0_6px_0_rgba(65,35,10,0.9)]"
            role="img"
            aria-label="The Last Land"
          >
            <defs>
              <linearGradient id="widiGoldTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="45%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
              <linearGradient id="widiWoodBanner" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D99B52" />
                <stop offset="100%" stopColor="#8C5220" />
              </linearGradient>
            </defs>

            {/* Wooden Top Ribbon for "THE LAST" */}
            <rect
              x="132"
              y="8"
              width="256"
              height="38"
              rx="19"
              fill="url(#widiWoodBanner)"
              stroke="#4A2C11"
              strokeWidth="4.5"
            />
            <text
              x="260"
              y="34"
              textAnchor="middle"
              fill="#FFFDF7"
              stroke="#4A2C11"
              strokeWidth="1.5"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="22"
              letterSpacing="6"
            >
              THE LAST
            </text>

            {/* Sprouting Oasis Leaves */}
            <path
              d="M66 64 C66 42 88 33 96 33 C96 52 82 64 66 64 Z"
              fill="#22C55E"
              stroke="#14532D"
              strokeWidth="3.5"
            />
            <path
              d="M66 64 C66 45 48 40 42 40 C42 56 53 64 66 64 Z"
              fill="#4ADE80"
              stroke="#14532D"
              strokeWidth="3.5"
            />
            <line
              x1="66"
              y1="61"
              x2="66"
              y2="84"
              stroke="#4A2C11"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Chunky 3D Gold Cartoon "LAND" */}
            <text
              x="268"
              y="124"
              textAnchor="middle"
              fill="#4A2C11"
              stroke="#4A2C11"
              strokeWidth="15"
              strokeLinejoin="round"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="82"
              letterSpacing="4"
            >
              LAND
            </text>
            <text
              x="268"
              y="120"
              textAnchor="middle"
              fill="url(#widiGoldTop)"
              stroke="#78350F"
              strokeWidth="4"
              strokeLinejoin="round"
              fontFamily="Outfit, sans-serif"
              fontWeight="900"
              fontSize="82"
              letterSpacing="4"
            >
              LAND
            </text>
          </svg>
        </div>

        {/* Compact Active Save Badge (Avatar + Base Name + Level) */}
        {hasExistingSave && (
          <div className="pointer-events-auto mt-1.5 inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full widi-pill max-w-[92vw]">
            <div
              className={`p-[2px] rounded-full shrink-0 ${
                leaderCfg.rarity === 'epic'
                  ? 'bg-gradient-to-b from-purple-400 to-amber-500'
                  : leaderCfg.rarity === 'rare'
                    ? 'bg-gradient-to-b from-sky-300 to-blue-700'
                    : 'bg-gradient-to-b from-amber-300 to-amber-700'
              }`}
            >
              {!portraitFailed ? (
                <img
                  src={leaderPortrait}
                  alt={leaderCfg.name}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="w-8 h-8 rounded-full object-cover block bg-[#FFF7E6]"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#FFF7E6] flex items-center justify-center">
                  <User className="w-4 h-4 text-[#8C5220]" />
                </div>
              )}
            </div>
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-display font-extrabold text-[#4A2C11] truncate max-w-[165px] sm:max-w-[230px]">
                  {savedBaseName}
                </span>
                <span className="text-xs font-mono-num font-black text-emerald-800 whitespace-nowrap">
                  • Nv.{savedLevel}
                </span>
              </div>
              <p className="text-[10px] font-bold text-[#7A4E24] truncate">
                {leaderCfg.name} · {rarityMeta.charLabel}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Spacer keeping center viewport unobstructed for the spinning 3D Island */}
      <div className="flex-1 min-h-[120px] pointer-events-none" />

      {/* Bottom Tactile WidiLand Action Buttons */}
      <div className="relative z-20 w-full max-w-md mx-auto px-4 pb-6 sm:pb-9 flex flex-col gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onStartOrContinue}
          className="btn-tactile w-full py-3.5 sm:py-4 px-6 rounded-2xl widi-btn-green font-display font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
        >
          <Play className="w-5 h-5 fill-white shrink-0" />
          <span>{hasExistingSave ? 'CONTINUAR BASE' : 'ENTRAR NO JOGO'}</span>
        </button>

        <button
          type="button"
          onClick={onNewGame}
          className="btn-tactile w-full py-3 px-5 rounded-2xl widi-btn-amber font-display font-extrabold text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-lg"
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>NOVO JOGO / TROCAR LÍDER</span>
        </button>
      </div>

      {/* Clean Farewell Modal ("Sair" button on Title Screen for browser/mobile PWA) */}
      {showFarewell && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="farewell-title"
        >
          <div className="widi-parchment rounded-3xl p-5 sm:p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 border-2 border-emerald-700 flex items-center justify-center shadow">
              <LogOut className="w-7 h-7 text-emerald-800" />
            </div>
            <div className="space-y-1.5">
              <h2
                id="farewell-title"
                className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline"
              >
                Até a próxima expedição!
              </h2>
              <p className="text-xs sm:text-sm font-bold text-[#4A2C11] leading-relaxed">
                Progresso salvo com segurança! Você já pode fechar esta aba ou voltar quando quiser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFarewell(false)}
              className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-green font-display font-extrabold text-sm cursor-pointer"
            >
              Voltar à Tela Inicial
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
