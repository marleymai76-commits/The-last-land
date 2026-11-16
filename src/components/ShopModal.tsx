import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  Clock,
  Coins,
  Gem,
  Gift,
  Layers,
  Package,
  ShoppingBag,
  Sparkles,
  Sprout,
  Users,
  Warehouse,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  ITEMS,
  RARITIES,
  SHOP_CONFIG,
  SURVIVOR_CLASSES,
  SURVIVOR_PORTRAITS,
} from '../config/gameConfig';
import type { GameState, ItemId, PlotTile, Rarity, SurvivorState } from '../types/game';
import {
  formatCountdown,
  getPlotRarity,
  getSiloCapacity,
  getSiloUsed,
  getSurvivorBonusPercentLabel,
  getSurvivorRarity,
} from '../utils/stateHelpers';
import { ItemIcon } from './ItemIcon';

export type ShopTabId = 'capsules' | 'boosts' | 'materials' | 'exchange';

interface ShopModalProps {
  state: GameState;
  now: number;
  survivorCapacity: number;
  onClose: () => void;
  onBuyCapsule: (mode: 'standard' | 'elite') => SurvivorState | null;
  onBuyBuilderChest: () => boolean;
  onClaimDailyGift: () => boolean;
  onBuyEnergyTonic: (payment: 'caps' | 'gems') => boolean;
  onBuySuperFertilizer: () => boolean;
  onBuyMaterialPack: (packId: 'bolts' | 'metalPlates' | 'mechParts') => boolean;
  onBuyLandEvolution: (
    plotIndex: number,
    targetRarity: 'rare' | 'epic',
    payment: 'caps' | 'gems'
  ) => boolean;
  onShopExchange: (
    exchangeId: 'scrapToCaps' | 'waterToCaps' | 'cropsToCaps' | 'capsToGems' | 'gemsToCaps'
  ) => boolean;
}

const FRAME_BY_RARITY: Record<Rarity, { ring: string; card: string; badge: string }> = {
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

function formatPlotOptionLabel(plot: PlotTile): string {
  const baseLabel =
    plot.kind === 'building' && plot.buildingId
      ? BUILDINGS[plot.buildingId].name
      : 'Terreno Limpo';
  return `Lote #${plot.index + 1} · ${baseLabel}`;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  state,
  now,
  survivorCapacity,
  onClose,
  onBuyCapsule,
  onBuyBuilderChest,
  onClaimDailyGift,
  onBuyEnergyTonic,
  onBuySuperFertilizer,
  onBuyMaterialPack,
  onBuyLandEvolution,
  onShopExchange,
}) => {
  const [activeTab, setActiveTab] = useState<ShopTabId>('capsules');
  const [flashedCardId, setFlashedCardId] = useState<string | null>(null);
  const [capsuleReveal, setCapsuleReveal] = useState<
    | null
    | { phase: 'opening'; mode: 'standard' | 'elite' }
    | { phase: 'revealed'; survivor: SurvivorState }
  >(null);

  const commonLandPlots = state.plots.filter(
    (p) => p.kind !== 'rubble' && getPlotRarity(p) === 'common'
  );
  const rareLandPlots = state.plots.filter(
    (p) => p.kind !== 'rubble' && getPlotRarity(p) === 'rare'
  );

  const [selectedRarePlotIdx, setSelectedRarePlotIdx] = useState<number>(
    () => commonLandPlots[0]?.index ?? -1
  );
  const [selectedEpicPlotIdx, setSelectedEpicPlotIdx] = useState<number>(
    () => rareLandPlots[0]?.index ?? -1
  );

  const flashTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  const triggerCardFlash = (cardId: string) => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    setFlashedCardId(cardId);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashedCardId(null);
    }, 650);
  };

  const effectiveRarePlotIdx = commonLandPlots.some((p) => p.index === selectedRarePlotIdx)
    ? selectedRarePlotIdx
    : (commonLandPlots[0]?.index ?? -1);

  const effectiveEpicPlotIdx = rareLandPlots.some((p) => p.index === selectedEpicPlotIdx)
    ? selectedEpicPlotIdx
    : (rareLandPlots[0]?.index ?? -1);

  const siloUsed = getSiloUsed(state.inventory);
  const siloCapacity = getSiloCapacity(state.siloLevel);
  const gems = state.gems ?? 0;
  const caps = state.inventory.caps ?? 0;
  const canRecruitMore = state.survivors.length < survivorCapacity;

  const giftNextAt = (state.lastShopGiftAt ?? 0) + SHOP_CONFIG.dailyGift.cooldownMs;
  const giftRemainingMs = Math.max(0, giftNextAt - now);
  const isGiftReady = giftRemainingMs <= 0;

  const activeGrowingCropsCount = state.plots.filter(
    (p) => p.crop && now < p.crop.endsAt - 1200
  ).length;

  const handleOpenCapsule = (mode: 'standard' | 'elite') => {
    const recruited = onBuyCapsule(mode);
    if (!recruited) return;
    triggerCardFlash(mode === 'standard' ? 'cap_std' : 'cap_elite');
    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    setCapsuleReveal({ phase: 'opening', mode });
    revealTimerRef.current = window.setTimeout(() => {
      setCapsuleReveal({ phase: 'revealed', survivor: recruited });
    }, 520);
  };

  const tabs: Array<{ id: ShopTabId; label: string; badge?: string }> = [
    { id: 'capsules', label: 'Cápsulas & Baús' },
    { id: 'boosts', label: 'Impulsos', badge: isGiftReady ? 'GRÁTIS' : undefined },
    { id: 'materials', label: 'Materiais & Solo' },
    { id: 'exchange', label: 'Câmbio' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-black/45 flex items-center justify-center p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Loja do Oásis"
    >
      <div className="widi-parchment w-full max-w-4xl max-h-[88vh] rounded-3xl flex flex-col overflow-hidden relative">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 bg-[#EBD4AE] border-b-2 border-[#C87D32] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl widi-btn-amber flex items-center justify-center shadow shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline truncate">
                Empório do Oásis
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-[#7A4E24] truncate">
                Cápsulas, tônicos, peças do Silo, evolução de terras e câmbio.
              </p>
            </div>
          </div>

          {/* Currency & Silo Pills + Close */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <div className="widi-pill px-2.5 py-1 rounded-full flex items-center gap-1 text-xs font-mono-num font-extrabold text-[#4A2C11]">
              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{caps}</span>
            </div>
            <div
              className="widi-pill px-2.5 py-1 rounded-full flex items-center gap-1 text-xs font-mono-num font-extrabold text-fuchsia-900"
              title="Cristais Solares"
            >
              <Gem className="w-3.5 h-3.5 text-fuchsia-600 fill-fuchsia-300 shrink-0" />
              <span>{gems}</span>
            </div>
            <div
              className="widi-pill px-2.5 py-1 rounded-full flex items-center gap-1 text-xs font-mono-num font-extrabold text-[#4A2C11]"
              title="Armazém / Silo"
            >
              <Warehouse className="w-3.5 h-3.5 text-[#8C5220] shrink-0" />
              <span>
                {siloUsed}/{siloCapacity}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Loja"
              className="btn-tactile p-2 rounded-full widi-btn-wood cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Shop Tabs */}
        <div className="px-3 sm:px-5 pt-2.5 pb-2 bg-[#F2DEC0] border-b-2 border-[#C87D32] flex items-center gap-1.5 overflow-x-auto game-scroll shrink-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3 sm:px-4 py-1.5 rounded-2xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 shrink-0 ${
                  active
                    ? 'widi-btn-amber shadow'
                    : 'bg-[#FFF7E6] border-2 border-[#C87D32] text-[#4A2C11] hover:bg-[#FFFDF7]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 border border-emerald-900 text-white text-[9px] font-black leading-none animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Cards Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-4 game-scroll">
          {/* TAB 1: Cápsulas & Baús */}
          {activeTab === 'capsules' && (
            <div className="space-y-3.5">
              <div className="widi-parchment-sub rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-[#4A2C11]">
                  <Users className="w-4 h-4 text-[#8C5220]" />
                  Vagas no Abrigo:{' '}
                  <strong className="font-mono-num">
                    {state.survivors.length}/{survivorCapacity}
                  </strong>
                </span>
                {!canRecruitMore && (
                  <span className="text-[11px] font-extrabold text-rose-700">
                    Construa ou melhore um Abrigo Reforçado para liberar novas vagas!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* Cápsula Padrão */}
                <div
                  className={`widi-wood-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    flashedCardId === 'cap_std' ? 'anim-shop-flash' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="widi-rarity-badge-common px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                        Invocação
                      </span>
                      <span className="text-[11px] font-mono-num font-extrabold text-[#8C5220]">
                        {SHOP_CONFIG.standardCapsule.capsCost} Caps
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl widi-btn-amber flex items-center justify-center shrink-0">
                        <Package className="w-6 h-6" />
                      </div>
                      <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                        Cápsula de Sobrevivente Padrão
                      </h3>
                    </div>
                    <p className="text-xs text-[#6B421B] leading-relaxed">
                      Recruta um novo especialista aleatório para trabalhar ou explorar ruínas.
                    </p>
                    <div className="flex flex-wrap gap-1 text-[10px] font-extrabold">
                      <span className="widi-rarity-badge-common px-2 py-0.5 rounded-full">
                        70% Simples
                      </span>
                      <span className="widi-rarity-badge-rare px-2 py-0.5 rounded-full">
                        25% Raro
                      </span>
                      <span className="widi-rarity-badge-epic px-2 py-0.5 rounded-full">
                        5% Épico
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenCapsule('standard')}
                    disabled={!canRecruitMore || caps < SHOP_CONFIG.standardCapsule.capsCost}
                    className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Coins className="w-4 h-4 shrink-0" />
                    <span>
                      {canRecruitMore
                        ? `Abrir (${SHOP_CONFIG.standardCapsule.capsCost} Caps)`
                        : 'Abrigo Cheio'}
                    </span>
                  </button>
                </div>

                {/* Cápsula de Elite */}
                <div
                  className={`widi-card-epic rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    flashedCardId === 'cap_elite' ? 'anim-shop-flash' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="widi-rarity-badge-epic px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                        Garantido Raro+
                      </span>
                      <span className="text-[11px] font-mono-num font-extrabold text-purple-900 flex items-center gap-1">
                        <Gem className="w-3 h-3 text-fuchsia-600" />
                        {SHOP_CONFIG.eliteCapsule.gemsCost} Cristais
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl widi-btn-epic flex items-center justify-center shrink-0">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                        Cápsula de Elite
                      </h3>
                    </div>
                    <p className="text-xs text-[#5D3816] leading-relaxed">
                      Transmissão de alta frequência! Garante especialista Raro ou Épico para a
                      sua equipe.
                    </p>
                    <div className="flex flex-wrap gap-1 text-[10px] font-extrabold">
                      <span className="widi-rarity-badge-rare px-2 py-0.5 rounded-full">
                        75% Raro
                      </span>
                      <span className="widi-rarity-badge-epic px-2 py-0.5 rounded-full">
                        25% Épico
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenCapsule('elite')}
                    disabled={!canRecruitMore || gems < SHOP_CONFIG.eliteCapsule.gemsCost}
                    className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Gem className="w-4 h-4 shrink-0" />
                    <span>
                      {canRecruitMore
                        ? `Invocar (${SHOP_CONFIG.eliteCapsule.gemsCost} Cristais)`
                        : 'Abrigo Cheio'}
                    </span>
                  </button>
                </div>

                {/* Baú de Construtor */}
                <div
                  className={`widi-card-rare rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    flashedCardId === 'builder_chest' ? 'anim-shop-flash' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="widi-rarity-badge-rare px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                        Suprimentos Silo
                      </span>
                      <span className="text-[11px] font-mono-num font-extrabold text-sky-900">
                        {SHOP_CONFIG.builderChest.capsCost} Caps
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl widi-btn-blue flex items-center justify-center shrink-0">
                        <Box className="w-6 h-6" />
                      </div>
                      <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                        Baú de Construtor
                      </h3>
                    </div>
                    <p className="text-xs text-[#5D3816] leading-relaxed">
                      Entrega 3 materiais aleatórios de expansão do Silo (Parafusos, Placas de Metal
                      ou Engrenagens).
                    </p>
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FFFDF7] border border-sky-400">
                      <ItemIcon itemId="bolts" className="w-4 h-4" />
                      <ItemIcon itemId="metalPlates" className="w-4 h-4" />
                      <ItemIcon itemId="mechParts" className="w-4 h-4" />
                      <span className="text-[11px] font-extrabold text-sky-900">
                        +3 Peças aleatórias
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onBuyBuilderChest()) triggerCardFlash('builder_chest');
                    }}
                    disabled={caps < SHOP_CONFIG.builderChest.capsCost}
                    className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-blue disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Coins className="w-4 h-4 shrink-0" />
                    <span>Abrir Baú ({SHOP_CONFIG.builderChest.capsCost} Caps)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Impulsos & Energia */}
          {activeTab === 'boosts' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {/* Regalo Diário Gratuito */}
              <div
                className={`widi-wood-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  isGiftReady ? 'ring-2 ring-emerald-500' : ''
                } ${flashedCardId === 'daily_gift' ? 'anim-shop-flash' : ''}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                      Bônus a cada 5m
                    </span>
                    <span className="text-[11px] font-mono-num font-extrabold text-emerald-800">
                      GRÁTIS
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-2xl widi-btn-green flex items-center justify-center shrink-0">
                      <Gift className="w-6 h-6" />
                    </div>
                    <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                      Regalo Diário Gratuito
                    </h3>
                  </div>
                  <p className="text-xs text-[#6B421B] leading-relaxed">
                    Receba +{SHOP_CONFIG.dailyGift.caps} Caps, +{SHOP_CONFIG.dailyGift.energy}⚡
                    Energia e +1 Material aleatório da caravana!
                  </p>
                  <div className="p-2 rounded-xl bg-[#FFFDF7] border border-[#C87D32] flex items-center justify-between text-xs font-mono-num font-bold text-[#4A2C11]">
                    <span>+{SHOP_CONFIG.dailyGift.caps} Caps</span>
                    <span>+{SHOP_CONFIG.dailyGift.energy}⚡</span>
                    <span>+1 Item</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onClaimDailyGift()) triggerCardFlash('daily_gift');
                  }}
                  disabled={!isGiftReady}
                  className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-green disabled:opacity-55 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isGiftReady ? (
                    <>
                      <Gift className="w-4 h-4 shrink-0" />
                      <span>Resgatar Grátis!</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 shrink-0" />
                      <span className="font-mono-num">{formatCountdown(giftRemainingMs)}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Tônico Energético */}
              <div
                className={`widi-wood-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  flashedCardId === 'tonic' ? 'anim-shop-flash' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="widi-rarity-badge-common px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                      Consumível
                    </span>
                    <span className="text-[11px] font-mono-num font-extrabold text-amber-800">
                      +{SHOP_CONFIG.energyTonic.energyGain}⚡
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-2xl widi-btn-amber flex items-center justify-center shrink-0">
                      <Zap className="w-6 h-6 fill-current" />
                    </div>
                    <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                      Tônico Energético
                    </h3>
                  </div>
                  <p className="text-xs text-[#6B421B] leading-relaxed">
                    Restaura <strong>+{SHOP_CONFIG.energyTonic.energyGain} Energia</strong> na
                    hora! Pode ultrapassar temporariamente o limite máximo ({state.energy}/
                    {state.maxEnergy}⚡).
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (onBuyEnergyTonic('caps')) triggerCardFlash('tonic');
                    }}
                    disabled={caps < SHOP_CONFIG.energyTonic.capsCost}
                    className="btn-tactile py-2 px-2 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>{SHOP_CONFIG.energyTonic.capsCost} Caps</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onBuyEnergyTonic('gems')) triggerCardFlash('tonic');
                    }}
                    disabled={gems < SHOP_CONFIG.energyTonic.gemsCost}
                    className="btn-tactile py-2 px-2 rounded-xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Gem className="w-3.5 h-3.5 shrink-0" />
                    <span>{SHOP_CONFIG.energyTonic.gemsCost} Cristais</span>
                  </button>
                </div>
              </div>

              {/* Super Fertilizante */}
              <div
                className={`widi-wood-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  flashedCardId === 'fertilizer' ? 'anim-shop-flash' : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="widi-rarity-badge-common px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                      Impulso Agrícola
                    </span>
                    <span className="text-[11px] font-mono-num font-extrabold text-emerald-800">
                      -50% Tempo
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-2xl widi-btn-green flex items-center justify-center shrink-0">
                      <Sprout className="w-6 h-6" />
                    </div>
                    <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11] leading-tight">
                      Super Fertilizante
                    </h3>
                  </div>
                  <p className="text-xs text-[#6B421B] leading-relaxed">
                    Reduz pela metade o tempo restante de todas as plantações ativas na ilha.
                  </p>
                  <div className="p-2 rounded-xl bg-[#FFFDF7] border border-[#C87D32] text-xs font-bold text-[#4A2C11]">
                    Plantações crescendo agora:{' '}
                    <span className="font-mono-num font-extrabold text-emerald-700">
                      {activeGrowingCropsCount}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onBuySuperFertilizer()) triggerCardFlash('fertilizer');
                  }}
                  disabled={
                    activeGrowingCropsCount === 0 || caps < SHOP_CONFIG.superFertilizer.capsCost
                  }
                  className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-green disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Coins className="w-4 h-4 shrink-0" />
                  <span>
                    {activeGrowingCropsCount === 0
                      ? 'Sem Cultivos Ativos'
                      : `Aplicar (${SHOP_CONFIG.superFertilizer.capsCost} Caps)`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: Materiais de Evolução */}
          {activeTab === 'materials' && (
            <div className="space-y-4">
              {/* Direct Material Packs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      key: 'bolts' as const,
                      cfg: SHOP_CONFIG.materialPacks.bolts,
                      desc: 'Essencial para expandir o Silo e evoluir solo.',
                    },
                    {
                      key: 'metalPlates' as const,
                      cfg: SHOP_CONFIG.materialPacks.metalPlates,
                      desc: 'Reforço estrutural para Silo e Terras Épicas.',
                    },
                    {
                      key: 'mechParts' as const,
                      cfg: SHOP_CONFIG.materialPacks.mechParts,
                      desc: 'Componente de precisão para melhorias de fábrica.',
                    },
                  ] as const
                ).map(({ key, cfg, desc }) => (
                  <div
                    key={key}
                    className={`widi-wood-card rounded-2xl p-3.5 flex flex-col justify-between gap-3 ${
                      flashedCardId === `pack_${key}` ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border-2 border-[#C87D32] flex items-center justify-center shrink-0">
                            <ItemIcon itemId={cfg.itemId} className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                              {ITEMS[cfg.itemId].name} (x{cfg.amount})
                            </h3>
                            <p className="text-[11px] font-mono-num font-bold text-[#8C5220]">
                              No Silo: {state.inventory[cfg.itemId] ?? 0}
                            </p>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-[#6B421B]">{desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onBuyMaterialPack(key)) triggerCardFlash(`pack_${key}`);
                      }}
                      disabled={caps < cfg.capsCost}
                      className="btn-tactile w-full py-2 px-3 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" />
                      <span>Comprar ({cfg.capsCost} Caps)</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Land Evolution Cores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Núcleo de Terra Rara */}
                <div
                  className={`widi-card-rare rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    flashedCardId === 'core_rare' ? 'anim-shop-flash' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="widi-rarity-badge-rare px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                        Simples → Rara
                      </span>
                      <span className="text-[11px] font-mono-num font-extrabold text-sky-900">
                        +25% vel. · 15% Duplo
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl widi-btn-blue flex items-center justify-center shrink-0">
                        <Layers className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11]">
                          Núcleo de Terra Rara
                        </h3>
                        <p className="text-xs text-[#5D3816]">
                          Evolui imediatamente qualquer lote Simples limpo ou construído.
                        </p>
                      </div>
                    </div>

                    {commonLandPlots.length > 0 ? (
                      <select
                        value={effectiveRarePlotIdx}
                        onChange={(e) => setSelectedRarePlotIdx(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-sky-700 text-xs font-bold text-[#4A2C11] cursor-pointer"
                      >
                        {commonLandPlots.map((p) => (
                          <option key={p.index} value={p.index}>
                            {formatPlotOptionLabel(p)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs font-bold text-[#7A4E24]">
                        Nenhum lote Simples limpo disponível (limpe entulhos primeiro).
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          effectiveRarePlotIdx >= 0 &&
                          onBuyLandEvolution(effectiveRarePlotIdx, 'rare', 'caps')
                        ) {
                          triggerCardFlash('core_rare');
                        }
                      }}
                      disabled={
                        effectiveRarePlotIdx < 0 || caps < SHOP_CONFIG.rareLandCore.capsCost
                      }
                      className="btn-tactile py-2 px-2 rounded-xl widi-btn-blue disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" />
                      <span>{SHOP_CONFIG.rareLandCore.capsCost} Caps</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          effectiveRarePlotIdx >= 0 &&
                          onBuyLandEvolution(effectiveRarePlotIdx, 'rare', 'gems')
                        ) {
                          triggerCardFlash('core_rare');
                        }
                      }}
                      disabled={
                        effectiveRarePlotIdx < 0 || gems < SHOP_CONFIG.rareLandCore.gemsCost
                      }
                      className="btn-tactile py-2 px-2 rounded-xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Gem className="w-3.5 h-3.5 shrink-0" />
                      <span>{SHOP_CONFIG.rareLandCore.gemsCost} Cristais</span>
                    </button>
                  </div>
                </div>

                {/* Essência de Terra Épica */}
                <div
                  className={`widi-card-epic rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                    flashedCardId === 'core_epic' ? 'anim-shop-flash' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="widi-rarity-badge-epic px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                        Rara → Épica
                      </span>
                      <span className="text-[11px] font-mono-num font-extrabold text-purple-900">
                        +50% vel. · +1 Extra · -1⚡
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl widi-btn-epic flex items-center justify-center shrink-0">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-display font-extrabold text-sm sm:text-base text-[#4A2C11]">
                          Essência de Terra Épica
                        </h3>
                        <p className="text-xs text-[#5D3816]">
                          Transforma uma Terra Rara em Solo Oásis Épico com pedras rúnicas.
                        </p>
                      </div>
                    </div>

                    {rareLandPlots.length > 0 ? (
                      <select
                        value={effectiveEpicPlotIdx}
                        onChange={(e) => setSelectedEpicPlotIdx(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-purple-700 text-xs font-bold text-[#4A2C11] cursor-pointer"
                      >
                        {rareLandPlots.map((p) => (
                          <option key={p.index} value={p.index}>
                            {formatPlotOptionLabel(p)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs font-bold text-[#7A4E24]">
                        Evolua ou descubra uma Terra Rara primeiro para usar a Essência.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        effectiveEpicPlotIdx >= 0 &&
                        onBuyLandEvolution(effectiveEpicPlotIdx, 'epic', 'gems')
                      ) {
                        triggerCardFlash('core_epic');
                      }
                    }}
                    disabled={
                      effectiveEpicPlotIdx < 0 || gems < SHOP_CONFIG.epicLandEssence.gemsCost
                    }
                    className="btn-tactile w-full py-2.5 px-3 rounded-2xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Gem className="w-4 h-4 shrink-0" />
                    <span>Evoluir ({SHOP_CONFIG.epicLandEssence.gemsCost} Cristais)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Câmbio & Pacotes */}
          {activeTab === 'exchange' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* 20 Sucatas -> 45 Caps */}
              {(() => {
                const ex = SHOP_CONFIG.exchanges.scrapToCaps;
                const have = state.inventory.scrap ?? 0;
                const ok = have >= ex.scrapCost;
                return (
                  <div
                    className={`widi-wood-card rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                      flashedCardId === 'ex_scrap' ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border-2 border-[#C87D32] flex items-center justify-center shrink-0">
                        <ItemIcon itemId="scrap" className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                          {ex.scrapCost} Sucatas → +{ex.rewardCaps} Caps
                        </h3>
                        <p className="text-xs font-mono-num font-bold text-[#7A4E24]">
                          Estoque: {have}/{ex.scrapCost} (libera Silo)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onShopExchange('scrapToCaps')) triggerCardFlash('ex_scrap');
                      }}
                      disabled={!ok}
                      className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Trocar
                    </button>
                  </div>
                );
              })()}

              {/* 12 Água -> 32 Caps */}
              {(() => {
                const ex = SHOP_CONFIG.exchanges.waterToCaps;
                const have = state.inventory.water ?? 0;
                const ok = have >= ex.waterCost;
                return (
                  <div
                    className={`widi-wood-card rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                      flashedCardId === 'ex_water' ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border-2 border-[#C87D32] flex items-center justify-center shrink-0">
                        <ItemIcon itemId="water" className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                          {ex.waterCost} Água → +{ex.rewardCaps} Caps
                        </h3>
                        <p className="text-xs font-mono-num font-bold text-[#7A4E24]">
                          Estoque: {have}/{ex.waterCost} (libera Silo)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onShopExchange('waterToCaps')) triggerCardFlash('ex_water');
                      }}
                      disabled={!ok}
                      className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-blue disabled:opacity-45 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Trocar
                    </button>
                  </div>
                );
              })()}

              {/* 8 Trigo + 8 Milho -> 50 Caps */}
              {(() => {
                const ex = SHOP_CONFIG.exchanges.cropsToCaps;
                const haveW = state.inventory.wheat ?? 0;
                const haveC = state.inventory.corn ?? 0;
                const ok = haveW >= ex.wheatCost && haveC >= ex.cornCost;
                return (
                  <div
                    className={`widi-wood-card rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                      flashedCardId === 'ex_crops' ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#FFFDF7] border-2 border-[#C87D32] flex items-center justify-center shrink-0">
                        <ItemIcon itemId="wheat" className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                          {ex.wheatCost} Trigo + {ex.cornCost} Milho → +{ex.rewardCaps} Caps
                        </h3>
                        <p className="text-xs font-mono-num font-bold text-[#7A4E24]">
                          Trigo {haveW}/{ex.wheatCost} · Milho {haveC}/{ex.cornCost}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onShopExchange('cropsToCaps')) triggerCardFlash('ex_crops');
                      }}
                      disabled={!ok}
                      className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-green disabled:opacity-45 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Vender
                    </button>
                  </div>
                );
              })()}

              {/* 120 Caps -> 5 Cristais */}
              {(() => {
                const ex = SHOP_CONFIG.exchanges.capsToGems;
                const ok = caps >= ex.capsCost;
                return (
                  <div
                    className={`widi-card-epic rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                      flashedCardId === 'ex_c2g' ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl widi-btn-epic flex items-center justify-center shrink-0">
                        <Gem className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                          {ex.capsCost} Caps → +{ex.rewardGems} Cristais
                        </h3>
                        <p className="text-xs font-mono-num font-bold text-purple-900">
                          Converta Caps em Cristais Solares
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onShopExchange('capsToGems')) triggerCardFlash('ex_c2g');
                      }}
                      disabled={!ok}
                      className="btn-tactile px-3.5 py-2 rounded-xl widi-btn-epic disabled:opacity-45 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Converter
                    </button>
                  </div>
                );
              })()}

              {/* 5 Cristais -> 100 Caps */}
              {(() => {
                const ex = SHOP_CONFIG.exchanges.gemsToCaps;
                const ok = gems >= ex.gemsCost;
                return (
                  <div
                    className={`widi-card-rare rounded-2xl p-3.5 flex items-center justify-between gap-3 md:col-span-2 ${
                      flashedCardId === 'ex_g2c' ? 'anim-shop-flash' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl widi-btn-amber flex items-center justify-center shrink-0">
                        <ArrowLeftRight className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-extrabold text-sm text-[#4A2C11]">
                          Pacote de Reserva: {ex.gemsCost} Cristais → +{ex.rewardCaps} Caps
                        </h3>
                        <p className="text-xs font-bold text-[#5D3816]">
                          Troca rápida de Cristais Solares por Caps para construções e pedidos.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onShopExchange('gemsToCaps')) triggerCardFlash('ex_g2c');
                      }}
                      disabled={!ok}
                      className="btn-tactile px-4 py-2 rounded-xl widi-btn-amber disabled:opacity-45 font-extrabold text-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Trocar
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Capsule Opening Reveal Sub-Overlay */}
        {capsuleReveal && (
          <div className="absolute inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
            {capsuleReveal.phase === 'opening' ? (
              <div className="widi-parchment rounded-3xl p-6 max-w-xs w-full text-center space-y-3">
                <div
                  className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center animate-bounce ${
                    capsuleReveal.mode === 'elite' ? 'widi-btn-epic' : 'widi-btn-amber'
                  }`}
                >
                  <Sparkles className="w-7 h-7" />
                </div>
                <h3 className="font-display font-extrabold text-base text-[#4A2C11]">
                  Abrindo Cápsula {capsuleReveal.mode === 'elite' ? 'de Elite' : 'Padrão'}...
                </h3>
                <p className="text-xs font-bold text-[#7A4E24]">
                  Descriptografando sinal do sobrevivente...
                </p>
              </div>
            ) : (
              (() => {
                const s = capsuleReveal.survivor;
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

                    <div className={`mx-auto w-22 h-22 p-1 rounded-2xl ${frame.ring}`}>
                      <img
                        src={SURVIVOR_PORTRAITS[s.survivorClass]}
                        alt={s.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-[13px] object-cover bg-[#FFF7E6]"
                      />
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
                      onClick={() => setCapsuleReveal(null)}
                      className="btn-tactile w-full py-2.5 rounded-xl widi-btn-green font-extrabold text-sm cursor-pointer"
                    >
                      Adicionar à Base!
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
