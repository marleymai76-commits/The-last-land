import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/game';

interface ToastOverlayProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastOverlay: React.FC<ToastOverlayProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-3 sm:right-5 z-40 flex flex-col gap-2 w-[calc(100vw-24px)] max-w-xs pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-2.5 p-3 rounded-2xl border-2 shadow-lg text-xs sm:text-sm transition-all ${
            t.tone === 'success'
              ? 'bg-[#ECFDF5] border-emerald-700 text-emerald-950'
              : t.tone === 'warning'
                ? 'bg-[#FFFBEB] border-[#C87D32] text-[#4A2C11]'
                : t.tone === 'error'
                  ? 'bg-[#FFF1F2] border-rose-700 text-rose-950'
                  : 'bg-[#FFF7E6] border-[#8C5220] text-[#4A2C11]'
          }`}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : t.tone === 'warning' || t.tone === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-extrabold leading-snug">{t.title}</p>
            {t.detail && <p className="text-xs font-medium opacity-85 mt-0.5">{t.detail}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Fechar notificação"
            className="p-0.5 text-[#7A4E24] hover:text-[#4A2C11] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
