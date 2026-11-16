import React from 'react';
import { Lightbulb, X } from 'lucide-react';
import type { SurvivalTipConfig } from '../config/gameConfig';

interface SurvivalTipPopupProps {
  tip: SurvivalTipConfig | null;
  queueCount: number;
  hasInspectorOpen?: boolean;
  onDismiss: () => void;
}

export const SurvivalTipPopup: React.FC<SurvivalTipPopupProps> = ({
  tip,
  queueCount,
  hasInspectorOpen = false,
  onDismiss,
}) => {
  if (!tip) return null;

  return (
    <div
      className={`fixed z-35 pointer-events-none w-[calc(100vw-24px)] max-w-sm ${
        hasInspectorOpen
          ? 'top-[76px] left-3 lg:top-auto lg:bottom-[92px] lg:left-5'
          : 'bottom-[92px] left-3 sm:left-5'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto widi-parchment rounded-3xl p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl widi-slot-wood flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4 text-amber-700" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8C5220]">
                Dica de Sobrevivência
                {queueCount > 0 ? ` · +${queueCount} na fila` : ''}
              </p>
              <h3 className="font-display font-extrabold text-sm text-[#4A2C11] truncate">
                {tip.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar dica"
            className="btn-tactile p-1 rounded-full widi-btn-wood cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs sm:text-[13px] font-medium text-[#5D3816] leading-relaxed">
          {tip.body}
        </p>

        <div className="flex justify-end pt-0.5">
          <button
            type="button"
            onClick={onDismiss}
            className="btn-tactile px-4 py-1.5 rounded-xl widi-btn-amber font-extrabold text-xs cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
