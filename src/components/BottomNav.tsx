import React from 'react';
import { Hammer, HardHat, ShoppingBag, Warehouse } from 'lucide-react';

export type CornerActionId = 'build' | 'silo' | 'survivors' | 'shop';

interface BottomNavProps {
  siloUsed: number;
  siloCapacity: number;
  survivorsCount: number;
  hasActiveBuildPlacement: boolean;
  isDailyGiftReady: boolean;
  onOpenAction: (action: CornerActionId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  siloUsed,
  siloCapacity,
  survivorsCount,
  hasActiveBuildPlacement,
  isDailyGiftReady,
  onOpenAction,
}) => {
  const siloPct = siloCapacity > 0 ? siloUsed / siloCapacity : 0;

  return (
    <>
      {/* Golden Circular Floating Shop ("Loja") Button */}
      <div className="fixed bottom-[86px] sm:bottom-[98px] right-3 z-20 pointer-events-none">
        <button
          type="button"
          onClick={() => onOpenAction('shop')}
          aria-label="Abrir Loja do Oásis"
          className="pointer-events-auto btn-tactile group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full widi-btn-amber border-[3px] border-[#8C5220] flex items-center justify-center shadow-xl">
            <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
            {isDailyGiftReady && (
              <span className="absolute -top-1.5 -left-2 px-1.5 py-0.5 rounded-full bg-emerald-500 border border-emerald-900 text-white text-[8px] sm:text-[9px] font-black tracking-tight shadow animate-pulse">
                GRÁTIS
              </span>
            )}
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FFF7E6] border-2 border-[#8C5220] text-[10px] font-display font-extrabold text-[#4A2C11] shadow">
            Loja
          </span>
        </button>
      </div>

      <nav
        aria-label="Ações rápidas da base"
        className="fixed bottom-3 right-3 z-30 flex items-end gap-2 sm:gap-3 pointer-events-none"
      >
        {/* Construir (Hammer) */}
        <button
          type="button"
          onClick={() => onOpenAction('build')}
          className="pointer-events-auto btn-tactile group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <div
            className={`relative w-13 h-13 sm:w-15 sm:h-15 rounded-full flex items-center justify-center shadow-xl ${
              hasActiveBuildPlacement
                ? 'widi-btn-green border-[3px] border-[#14532D]'
                : 'widi-btn-amber border-[3px] border-[#8C5220]'
            }`}
          >
            <Hammer className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FFF7E6] border-2 border-[#8C5220] text-[10px] font-display font-extrabold text-[#4A2C11] shadow">
            Construir
          </span>
        </button>

        {/* Armazém / Silo */}
        <button
          type="button"
          onClick={() => onOpenAction('silo')}
          className="pointer-events-auto btn-tactile group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <div className="relative w-13 h-13 sm:w-15 sm:h-15 rounded-full widi-btn-wood border-[3px] border-[#8C5220] flex items-center justify-center shadow-xl">
            <Warehouse className="w-6 h-6 sm:w-7 sm:h-7 text-[#8C5220]" />
            <span
              className={`absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full border font-mono-num text-[9px] font-extrabold shadow ${
                siloPct >= 0.9
                  ? 'bg-rose-500 border-rose-900 text-white'
                  : 'bg-[#FFFDF7] border-[#8C5220] text-[#4A2C11]'
              }`}
            >
              {siloUsed}/{siloCapacity}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FFF7E6] border-2 border-[#8C5220] text-[10px] font-display font-extrabold text-[#4A2C11] shadow">
            Silo
          </span>
        </button>

        {/* Equipe (Sobreviventes) */}
        <button
          type="button"
          onClick={() => onOpenAction('survivors')}
          className="pointer-events-auto btn-tactile group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <div className="relative w-13 h-13 sm:w-15 sm:h-15 rounded-full widi-btn-green border-[3px] border-[#14532D] flex items-center justify-center shadow-xl">
            <HardHat className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            <span className="absolute -top-1.5 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#FFFDF7] border-2 border-[#14532D] font-mono-num text-[10px] font-extrabold text-[#14532D] flex items-center justify-center shadow">
              {survivorsCount}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FFF7E6] border-2 border-[#8C5220] text-[10px] font-display font-extrabold text-[#4A2C11] shadow">
            Equipe
          </span>
        </button>
      </nav>
    </>
  );
};
