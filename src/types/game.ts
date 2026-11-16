export type ScreenMode = 'TITLE_MENU' | 'CHARACTER_SELECT' | 'PLAYING' | 'PAUSED';

export type Rarity = 'common' | 'rare' | 'epic';

export type LeaderId =
  | 'common_survivor'
  | 'desert_nomad'
  | 'botanical_mutant'
  | 'scrap_cyborg';

export type NavTab = 'base' | 'build' | 'craft' | 'survivors' | 'quests';

export type BaseLandmarkId = 'silo' | 'order_board' | 'airship';

export type ItemId =
  | 'caps'
  | 'scrap'
  | 'water'
  | 'wheat'
  | 'corn'
  | 'tomato'
  | 'cactus'
  | 'bread'
  | 'cloth'
  | 'mechParts'
  | 'bolts'
  | 'metalPlates'
  | 'blueprint'
  | 'solarCell';

export type CropId = 'wheat' | 'corn' | 'tomato' | 'cactus';

export type BuildingId =
  | 'farm_plot'
  | 'dew_collector'
  | 'furnace'
  | 'workbench'
  | 'shelter'
  | 'windmill'
  | 'purifier'
  | 'biodome';

export type RecipeId =
  | 'bake_bread'
  | 'tomato_ration'
  | 'craft_parts'
  | 'weave_cloth'
  | 'extract_water'
  | 'assemble_solar_cell';

export type SurvivorClass = 'engineer' | 'farmer' | 'explorer';

export type ZoneId = 'gas_station' | 'ruined_market' | 'solar_plant';

export type ArtifactId =
  | 'chrono_dynamo'
  | 'hydro_prism'
  | 'solar_compass'
  | 'trade_ledger'
  | 'seed_vault'
  | 'oasis_heart';

export interface MuseumBonuses {
  completedCount: number;
  totalCount: number;
  globalSpeedBonusPct: number;
  cropSpeedBonusPct: number;
  extraHarvestChance: number;
  waterBonusPct: number;
  expeditionSpeedBonusPct: number;
  artifactFindBonusPct: number;
  capsRewardBonusPct: number;
  xpBonusPct: number;
  maxEnergyBonus: number;
}

export interface ActiveCropState {
  cropId: CropId;
  plantedAt: number;
  endsAt: number;
  durationMs: number;
}

export interface ActiveCraftState {
  recipeId: RecipeId;
  startedAt: number;
  endsAt: number;
  durationMs: number;
}

export interface QueuedCraftSlot {
  id: string;
  recipeId: RecipeId;
  startedAt: number; // 0 while waiting in queue
  endsAt: number; // 0 while waiting in queue
  durationMs: number;
}

export interface ReadyCraftOutput {
  id: string;
  recipeId: RecipeId;
  outputs: Partial<Record<ItemId, number>>;
}

export interface PassiveGeneratorState {
  lastCycleAt: number;
  cycleMs: number;
  storedCycles: number;
  maxStored: number;
}

export interface StormScrapDeposit {
  scrap: number;
  caps: number;
}

export type TileKind = 'rubble' | 'empty' | 'building';

export interface PlotTile {
  index: number; // 0..15 (4x4 grid)
  kind: TileKind;
  rarity?: Rarity; // common (Simples), rare (Rara), epic (Épica)
  rubbleVariant: number; // 0..2 visual variety
  buildingId: BuildingId | null;
  level?: number; // 1..3 for upgraded buildings
  crop: ActiveCropState | null;
  craft: ActiveCraftState | null; // Legacy active slot (mirrored with craftQueue[0])
  craftQueue?: QueuedCraftSlot[]; // Up to 3 queued/active slots
  readyCrafts?: ReadyCraftOutput[]; // Completed outputs floating over 3D building
  generator: PassiveGeneratorState | null;
  assignedSurvivorId: string | null;
  stormDeposit?: StormScrapDeposit | null;
}

export interface SurvivorState {
  id: string;
  name: string;
  survivorClass: SurvivorClass;
  rarity?: Rarity; // common (Simples), rare (Raro), epic (Épico)
  level: number;
  stars?: number; // 1..5 star rank (★ to ★★★★★)
  assignedPlotIndex: number | null;
  expeditionId: string | null;
}

export interface ActiveExpedition {
  id: string;
  zoneId: ZoneId;
  survivorId: string;
  startedAt: number;
  endsAt: number;
  durationMs: number;
}

export interface TradeOrder {
  id: string;
  merchantName: string;
  merchantRole: string;
  title: string;
  requirements: Partial<Record<ItemId, number>>;
  rewardCaps: number;
  rewardXp: number;
  rewardGems?: number;
  bonusItem?: { itemId: ItemId; amount: number };
  cooldownUntil?: number; // Set when discarded for 30s refresh wait
}

export interface CargoCrate {
  id: string;
  label: string;
  requirements: Partial<Record<ItemId, number>>;
  filled: boolean;
  packCaps: number;
  packXp: number;
}

export type CargoAirshipStatus = 'docked' | 'in_flight' | 'ready_to_claim';

export interface CargoAirshipState {
  status: CargoAirshipStatus;
  crates: CargoCrate[];
  departedAt: number;
  returnsAt: number;
  flightDurationMs: number;
  rewards: Partial<Record<ItemId, number>>;
  rewardXp: number;
  rewardGems?: number;
}

export type DynamicEventType = 'nomad_trader' | 'sandstorm' | 'lost_traveler';

export interface DynamicBaseEvent {
  id: string;
  type: DynamicEventType;
  title: string;
  description: string;
  startedAt: number;
  expiresAt: number;
  cost?: Partial<Record<ItemId, number>>;
  reward?: Partial<Record<ItemId, number>>;
  rewardXp?: number;
}

export type SurvivalTipId =
  | 'first_rubble_cleared'
  | 'first_harvest'
  | 'first_dew_collector'
  | 'first_workshop_built'
  | 'first_order_completed'
  | 'first_expedition_started';

export interface GameStats {
  rubbleCleared: number;
  cropsHarvested: number;
  itemsCrafted: number;
  ordersCompleted: number;
  expeditionsCompleted: number;
  airshipsSent?: number;
  artifactsFound?: number;
}

/**
 * Single serializable JSON state ready for localStorage, Firebase Firestore, or Supabase.
 */
export interface GameState {
  version: number;
  characterSelected: boolean;
  leaderId: LeaderId;
  baseName: string;
  level: number;
  xp: number;
  energy: number;
  maxEnergy: number;
  lastEnergyAt: number;
  siloLevel: number;
  gems: number;
  lastShopGiftAt?: number;
  inventory: Record<ItemId, number>;
  plots: PlotTile[];
  survivors: SurvivorState[];
  expeditions: ActiveExpedition[];
  orders: TradeOrder[];
  cargoAirship: CargoAirshipState;
  museumArtifacts?: Record<ArtifactId, number>;
  stats: GameStats;
  seenTips: SurvivalTipId[];
  lastScavengeAt: number;
  activeEvent: DynamicBaseEvent | null;
  nextEventInMs: number;
  muted: boolean;
  lastSavedAt: number;
}

export interface FloatingFeedback {
  id: string;
  plotIndex: number;
  text: string;
  tone: 'amber' | 'emerald' | 'sky' | 'rose';
  offsetY?: number;
}

export interface ScreenFloatingFeedback {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'amber' | 'emerald' | 'sky' | 'rose';
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface OfflineSummary {
  deltaSeconds: number;
  energyGained: number;
  generatorCyclesGained: number;
  cropsReady: number;
  craftsReady: number;
  expeditionsReady: number;
  airshipReturned?: boolean;
}
