import React from 'react';
import { CloudLightning, HeartHandshake, ShoppingBag, Timer, X } from 'lucide-react';
import { ITEMS } from '../config/gameConfig';
import type { DynamicBaseEvent, ItemId } from '../types/game';
import { formatCountdown, hasEnoughItems } from '../utils/stateHelpers';

interface DynamicEventBannerProps {
  event: DynamicBaseEvent;
  inventory: Record<ItemId, number>;
  now: number;
  stormDepositsLeft: number;
  onAction: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onDismiss: () => void;
}

export const DynamicEventBanner: React.FC<DynamicEventBannerProps> = ({
  event,
  inventory,
  now,
  stormDepositsLeft,
  onAction,
  onDismiss,
}) => {
  const remainingMs = Math.max(0, event.expiresAt - now);
  const totalMs = Math.max(1, event.expiresAt - event.startedAt);
  const progressPct = Math.min(100, Math.max(0, (remainingMs / totalMs) * 100));

  const isStorm = event.type === 'sandstorm';
  const isTrader = event.type === 'nomad_trader';
  const canAfford = event.cost ? hasEnoughItems(inventory, event.cost) : true;

  const barTone = isStorm
    ? 'bg-amber-500'
    : isTrader
      ? 'bg-sky-500'
      : 'bg-emerald-500';

  const Icon = isStorm
    ? CloudLightning
    : isTrader
      ? ShoppingBag
      : HeartHandshake;

  const formatBundle = (bundle?: Partial<Record<ItemId, number>>) =>
    bundle
      ? Object.entries(bundle)
          .filter(([, amt]) => Boolean(amt))
          .map(([id, amt]) => `${amt} ${ITEMS[id as ItemId].shortName}`)
          .join(' + ')
      : '';

  return (
    <div className="widi-parchment w-full max-w-[560px] rounded-2xl p-2.5 sm:p-3 pointer-events-auto">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl widi-slot-wood flex items-center justify-center shrink-0">
            <Icon
              className={`w-5 h-5 ${
                isStorm ? 'text-amber-700' : isTrader ? 'text-sky-700' : 'text-emerald-700'
              }`}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-extrabold text-xs sm:text-sm text-[#4A2C11] leading-tight">
                {event.title}
              </h3>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-num text-[#8C5220] font-extrabold">
                <Timer className="w-3 h-3" />
                {formatCountdown(remainingMs)}
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#5D3816] mt-0.5 leading-snug">
              {event.description}
            </p>

            {!isStorm && (event.cost || event.reward) && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-num">
                {event.cost && (
                  <span className={canAfford ? 'text-[#4A2C11]' : 'text-rose-700'}>
                    Entrega: <strong>{formatBundle(event.cost)}</strong>
                  </span>
                )}
                {event.reward && (
                  <span className="text-emerald-800">
                    Recebe: <strong>{formatBundle(event.reward)}</strong>
                    {event.rewardXp ? ` + ${event.rewardXp} XP` : ''}
                  </span>
                )}
              </div>
            )}

            {isStorm && (
              <p className="mt-1 text-[11px] font-mono-num font-bold text-[#8C5220]">
                Depósitos restantes no mapa: <strong>{stormDepositsLeft}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isStorm && (
            <button
              type="button"
              onClick={onAction}
              disabled={!canAfford}
              className={`btn-tactile px-3 py-1.5 rounded-xl font-extrabold text-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isTrader ? 'widi-btn-blue' : 'widi-btn-green'
              }`}
            >
              {isTrader ? 'Aceitar Troca' : 'Acolher'}
            </button>
          )}
          {!isStorm && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dispensar evento"
              className="btn-tactile p-1 rounded-full widi-btn-wood cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Countdown strip */}
      <div className="mt-2 h-1.5 w-full bg-[#E5CCA3] border border-[#C87D32]/60 rounded-full overflow-hidden">
        <div
          className={`h-full ${barTone} transition-all duration-200`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
