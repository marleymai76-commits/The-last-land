import React from 'react';
import { ClipboardList, Landmark, Plane, Search } from 'lucide-react';
import { BUILDINGS, GAME_BALANCE } from '../config/gameConfig';
import type {
  BaseLandmarkId,
  BuildingId,
  CargoAirshipState,
  CropId,
  DynamicBaseEvent,
  FloatingFeedback,
  ItemId,
  LeaderId,
  PlotTile,
  SurvivorState,
  TradeOrder,
} from '../types/game';
import { formatCountdown, hasEnoughItems } from '../utils/stateHelpers';
import { IsometricBaseCanvas } from '../three/IsometricBaseCanvas';
import { DynamicEventBanner } from './DynamicEventBanner';

interface BaseGridProps {
  plots: PlotTile[];
  survivors: SurvivorState[];
  leaderId: LeaderId;
  siloUsed: number;
  siloCapacity: number;
  orders: TradeOrder[];
  cargoAirship: CargoAirshipState;
  inventory: Record<ItemId, number>;
  activeEvent: DynamicBaseEvent | null;
  selectedPlotIndex: number | null;
  pendingBuildId: BuildingId | null;
  now: number;
  energy: number;
  foodTotal: number;
  scrap: number;
  lastScavengeAt: number;
  museumCompleted: number;
  museumTotal: number;
  floatingPopups: FloatingFeedback[];
  onTileClick: (index: number) => void;
  onLandmarkClick: (landmarkId: BaseLandmarkId) => void;
  onOpenMuseum: () => void;
  onPlantCrop: (plotIndex: number, cropId: CropId) => void;
  onOpenPlotInspector: (plotIndex: number) => void;
  onCloseSelection: () => void;
  onCancelPendingBuild: () => void;
  onEmergencyScavenge: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onEventAction: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onDismissEvent: () => void;
}

export const BaseGrid: React.FC<BaseGridProps> = ({
  plots,
  survivors,
  leaderId,
  siloUsed,
  siloCapacity,
  orders,
  cargoAirship,
  inventory,
  activeEvent,
  selectedPlotIndex,
  pendingBuildId,
  now,
  energy,
  foodTotal,
  scrap,
  lastScavengeAt,
  museumCompleted,
  museumTotal,
  floatingPopups,
  onTileClick,
  onLandmarkClick,
  onOpenMuseum,
  onPlantCrop,
  onOpenPlotInspector,
  onCloseSelection,
  onCancelPendingBuild,
  onEmergencyScavenge,
  onEventAction,
  onDismissEvent,
}) => {
  const cooldownMs = GAME_BALANCE.economy.emergencyScavengeCooldownMs;
  const scavengeReadyAt = lastScavengeAt + cooldownMs;
  const scavengeRemMs = Math.max(0, scavengeReadyAt - now);
  const canScavenge = scavengeRemMs === 0;
  const isEmergencyState = (energy < 5 && foodTotal === 0) || scrap < 5;
  const stormDepositsLeft = plots.filter((p) => Boolean(p.stormDeposit)).length;
  const isStormActive = Boolean(
    activeEvent?.type === 'sandstorm' && now < activeEvent.expiresAt
  );
  const readyOrdersCount = orders.filter(
    (o) => !o.cooldownUntil && hasEnoughItems(inventory, o.requirements)
  ).length;

  return (
    <div className="relative flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden bg-[#22B8F7]">
      {/* WidiLand Stylized Isometric 3D Diorama */}
      <IsometricBaseCanvas
        plots={plots}
        survivors={survivors}
        leaderId={leaderId}
        siloUsed={siloUsed}
        siloCapacity={siloCapacity}
        orders={orders}
        cargoAirship={cargoAirship}
        inventory={inventory}
        energy={energy}
        selectedPlotIndex={selectedPlotIndex}
        pendingBuildId={pendingBuildId}
        now={now}
        isStormActive={isStormActive}
        floatingPopups={floatingPopups}
        onTileClick={onTileClick}
        onLandmarkClick={onLandmarkClick}
        onPlantCrop={onPlantCrop}
        onOpenPlotInspector={onOpenPlotInspector}
        onCloseSelection={onCloseSelection}
      />

      {/* Top Overlay Below Floating HUD: Dynamic Base Events & Pending Build Prompt */}
      {(activeEvent || pendingBuildId) && (
        <div className="pointer-events-none absolute top-[86px] sm:top-[76px] inset-x-2.5 sm:inset-x-4 z-20 flex flex-col items-center gap-2">
          {activeEvent && (
            <div className="pointer-events-auto w-full flex justify-center">
              <DynamicEventBanner
                event={activeEvent}
                inventory={inventory}
                now={now}
                stormDepositsLeft={stormDepositsLeft}
                onAction={onEventAction}
                onDismiss={onDismissEvent}
              />
            </div>
          )}

          {pendingBuildId && (
            <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl widi-parchment font-bold text-xs sm:text-sm shadow-xl">
              <span className="text-[#4A2C11]">
                Toque em um lote verde 3D para construir:{' '}
                <strong className="text-[#8C5220]">{BUILDINGS[pendingBuildId].name}</strong>
              </span>
              <button
                type="button"
                onClick={onCancelPendingBuild}
                className="btn-tactile px-2.5 py-1 rounded-xl widi-btn-amber text-xs font-extrabold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom-Left Compact Floating Action Dock (Mural, Nave, Museu & Soft-Lock Vasculhar) */}
      <div className="pointer-events-none absolute left-2.5 sm:left-4 bottom-3 z-20 flex flex-col items-start gap-1.5 max-w-[172px] sm:max-w-[285px]">
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => onLandmarkClick('order_board')}
            title="Abrir Mural de Pedidos & Expedições"
            className={`btn-tactile px-2.5 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 shadow-md cursor-pointer ${
              readyOrdersCount > 0 ? 'widi-btn-green' : 'widi-pill'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span>{readyOrdersCount > 0 ? `Pedidos (${readyOrdersCount})` : 'Pedidos'}</span>
          </button>

          <button
            type="button"
            onClick={() => onLandmarkClick('airship')}
            title="Abrir Nave de Carga"
            className={`btn-tactile px-2.5 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 shadow-md cursor-pointer ${
              cargoAirship.status === 'ready_to_claim'
                ? 'widi-btn-amber'
                : cargoAirship.status === 'in_flight'
                  ? 'widi-btn-blue'
                  : 'widi-pill'
            }`}
          >
            <Plane className="w-3.5 h-3.5 shrink-0" />
            <span>{cargoAirship.status === 'ready_to_claim' ? 'Carga!' : 'Nave'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMuseum}
            title="Abrir Museu do Oásis (Artefatos & Bônus Permanentes)"
            className={`btn-tactile px-2.5 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 shadow-md cursor-pointer ${
              museumCompleted > 0 ? 'widi-btn-epic' : 'widi-pill'
            }`}
          >
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            <span>
              Museu {museumCompleted}/{museumTotal}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onEmergencyScavenge}
          disabled={!canScavenge}
          title="Coleta grátis de emergência (0⚡)"
          className={`pointer-events-auto btn-tactile px-3 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed shadow-md ${
            isEmergencyState && canScavenge ? 'widi-btn-amber' : 'widi-pill'
          }`}
        >
          <Search className="w-3.5 h-3.5 shrink-0 text-[#8C5220]" />
          <span className="whitespace-nowrap">
            {canScavenge ? 'Vasculhar (0⚡)' : `Aguarde ${formatCountdown(scavengeRemMs)}`}
          </span>
        </button>
      </div>
    </div>
  );
};
