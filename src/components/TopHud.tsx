import React, { useState } from 'react';
import {
  Coins,
  Gem,
  Menu,
  Plus,
  Star,
  User,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ENERGY_REGEN_MS,
  GAME_BALANCE,
  getXpForNextLevel,
  LEADER_PORTRAITS,
  LEADERS,
} from '../config/gameConfig';
import type { GameState } from '../types/game';
import {
  computeFoodTotal,
  formatCountdown,
} from '../utils/stateHelpers';

interface TopHudProps {
  state: GameState;
  now: number;
  energyFlash: string | null;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onQuickRecoverEnergy: () => void;
  onOpenShop: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  state,
  now,
  energyFlash,
  onToggleMute,
  onOpenPause,
  onQuickRecoverEnergy,
  onOpenShop,
}) => {
  const [portraitFailed, setPortraitFailed] = useState(false);
  const leaderCfg = LEADERS[state.leaderId] ?? LEADERS.common_survivor;
  const leaderPortrait = LEADER_PORTRAITS[state.leaderId] ?? LEADER_PORTRAITS.common_survivor;

  const xpNeeded = getXpForNextLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / xpNeeded) * 100));
  const foodTotal = computeFoodTotal(state.inventory);
  const canConsumeWater =
    (state.inventory.water ?? 0) >= GAME_BALANCE.economy.waterConsumeCost;
  const canRecover = state.energy < state.maxEnergy && (foodTotal > 0 || canConsumeWater);

  const effectiveEnergyRegenMs =
    state.activeEvent?.type === 'sandstorm' && now < state.activeEvent.expiresAt
      ? Math.round(ENERGY_REGEN_MS / GAME_BALANCE.economy.dynamicEvents.sandstormEnergySlowFactor)
      : ENERGY_REGEN_MS;

  const energyRemainingMs =
    state.energy < state.maxEnergy
      ? Math.max(0, state.lastEnergyAt + effectiveEnergyRegenMs - now)
      : 0;

  return (
    <header className="fixed top-0 inset-x-0 z-30 pointer-events-none w-full max-w-full overflow-x-hidden px-2 sm:px-4 pt-2 sm:pt-3">
      <div className="w-full max-w-6xl mx-auto flex items-start justify-between gap-1.5 sm:gap-3 min-w-0">
        {/* Top-Left: Circular Leader Avatar + Star Level Badge + Glowing Green XP Bar + Sound/Menu */}
        <div className="pointer-events-auto flex items-start gap-1.5 min-w-0 shrink">
          {/* Circular Avatar with Rarity Frame & Overlapping Star Level */}
          <button
            type="button"
            onClick={onOpenPause}
            title={`${leaderCfg.name} (${leaderCfg.speciesTag}) — Ficha do Líder`}
            className={`relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full p-[3px] border-2 shadow-lg cursor-pointer ${
              leaderCfg.rarity === 'epic'
                ? 'bg-gradient-to-b from-[#E9D5FF] via-[#A855F7] to-[#FACC15] border-[#581C87]'
                : leaderCfg.rarity === 'rare'
                  ? 'bg-gradient-to-b from-[#BAE6FD] via-[#0284C7] to-[#1D4ED8] border-[#1E3A8A]'
                  : 'bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#8C5220] border-[#6B3A10]'
            }`}
          >
            {!portraitFailed ? (
              <img
                src={leaderPortrait}
                alt={leaderCfg.name}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-full h-full rounded-full object-cover block bg-[#FFF7E6]"
              />
            ) : (
              <span className="w-full h-full rounded-full bg-[#FFF7E6] flex items-center justify-center">
                <User className="w-5 h-5 text-[#8C5220]" />
              </span>
            )}
            {/* Star Level Badge */}
            <span
              title={`Nível ${state.level}`}
              className="absolute -bottom-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-gradient-to-b from-[#FDE047] to-[#D97706] border-2 border-[#6B3A10] text-[#4A2C11] font-display font-black text-[11px] flex items-center justify-center gap-0.5 shadow"
            >
              <Star className="w-2.5 h-2.5 fill-[#4A2C11] text-[#4A2C11] shrink-0" />
              <span>{state.level}</span>
            </span>
          </button>

          {/* Base Name + Green XP Pill + Compact Mute/Menu Row */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="widi-pill rounded-2xl px-2 sm:px-2.5 py-1 w-[98px] sm:w-[164px]">
              <div className="flex items-center justify-between gap-1 leading-none">
                <span className="font-display font-extrabold text-[10px] sm:text-xs text-[#4A2C11] truncate">
                  {state.baseName}
                </span>
                <span className="hidden sm:inline font-mono-num text-[10px] font-extrabold text-[#7A4E24] shrink-0">
                  {state.xp}/{xpNeeded}
                </span>
              </div>
              <div className="mt-1 h-2 w-full rounded-full bg-[#E5CCA3] border border-[#8C5220] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#16A34A] via-[#22C55E] to-[#86EFAC] transition-all duration-200"
                  style={{ width: `${Math.max(6, xpPct)}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={state.muted ? 'Ativar som' : 'Silenciar som'}
                title={state.muted ? 'Ativar som (M)' : 'Silenciar som (M)'}
                className="btn-tactile w-7 h-7 sm:w-8 sm:h-8 rounded-full widi-pill flex items-center justify-center cursor-pointer"
              >
                {state.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#7A4E24]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#8C5220]" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenPause}
                aria-label="Menu e Opções"
                title="Menu / Ficha do Líder (Esc)"
                className="btn-tactile w-7 h-7 sm:w-8 sm:h-8 rounded-full widi-pill flex items-center justify-center cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5 text-[#4A2C11]" />
              </button>
            </div>
          </div>
        </div>

        {/* Top-Right: Primary Resources in WidiLand Pills (Caps, Cristais, Sucata, Energia) */}
        <div className="pointer-events-auto flex items-center justify-end gap-1 sm:gap-1.5 shrink-0 flex-wrap max-w-[65vw]">
          {/* Caps */}
          <div
            className="widi-pill rounded-full px-1.5 sm:px-2.5 py-1 flex items-center gap-1"
            title="Caps"
          >
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
            <span className="font-mono-num text-[11px] sm:text-xs font-extrabold text-[#4A2C11] whitespace-nowrap">
              {state.inventory.caps}
            </span>
          </div>

          {/* Cristais Solares (Gems) — clickable shortcut to Loja */}
          <button
            type="button"
            onClick={onOpenShop}
            className="btn-tactile widi-pill rounded-full px-1.5 sm:px-2.5 py-1 flex items-center gap-1 cursor-pointer"
            title="Cristais Solares — Abrir Loja"
          >
            <Gem className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-fuchsia-600 fill-fuchsia-300 shrink-0" />
            <span className="font-mono-num text-[11px] sm:text-xs font-extrabold text-fuchsia-900 whitespace-nowrap">
              {state.gems ?? 0}
            </span>
          </button>

          {/* Scrap */}
          <div
            className="widi-pill rounded-full px-1.5 sm:px-2.5 py-1 flex items-center gap-1"
            title="Sucata"
          >
            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5D534B] shrink-0" />
            <span className="font-mono-num text-[11px] sm:text-xs font-extrabold text-[#4A2C11] whitespace-nowrap">
              {state.inventory.scrap}
            </span>
          </div>

          {/* Energy + Quick Recover Trigger */}
          <div
            className="relative widi-pill rounded-full px-2 sm:px-3 py-1 flex items-center gap-1"
            title={
              state.energy < state.maxEnergy
                ? `Regenera +1 Energia em ${formatCountdown(energyRemainingMs)}`
                : 'Energia máxima'
            }
          >
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 fill-amber-400 shrink-0" />
            <span className="font-mono-num text-[11px] sm:text-xs font-extrabold text-[#4A2C11] whitespace-nowrap">
              {state.energy}/{state.maxEnergy}
            </span>
            <button
              type="button"
              onClick={onQuickRecoverEnergy}
              disabled={!canRecover}
              aria-label="Recuperar Energia com Comida ou Água"
              title="Consumir Comida (+10/+5⚡) ou Água (+4⚡)"
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#DFC9A4] disabled:text-[#9A744C] border border-emerald-900 disabled:border-[#B68D5E] text-white flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
            </button>

            {energyFlash && (
              <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-500 border border-emerald-900 text-white font-mono-num text-[10px] font-extrabold shadow-lg whitespace-nowrap pointer-events-none z-40">
                {energyFlash}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
