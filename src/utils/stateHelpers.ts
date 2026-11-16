import {
  ARTIFACTS,
  BASE_MAX_ENERGY,
  BUILDINGS,
  ENERGY_PER_LEVEL,
  ENERGY_REGEN_MS,
  EXPEDITION_ZONES,
  GAME_BALANCE,
  GAME_VERSION,
  getXpForNextLevel,
  ITEMS,
  LEADERS,
  LEVEL_UP_BONUS_CAPS,
  LEVEL_UP_BONUS_GEMS,
  ORDER_POOL,
  RARITIES,
  RECIPES,
  RECRUIT_NAMES,
  SAVE_STORAGE_KEY,
  SHOP_CONFIG,
  STARTING_GEMS,
  SURVIVOR_CLASSES,
  TOTAL_PLOTS,
} from '../config/gameConfig';
import type {
  ArtifactId,
  BuildingId,
  CargoAirshipState,
  CargoCrate,
  DynamicBaseEvent,
  DynamicEventType,
  GameState,
  ItemId,
  LeaderId,
  MuseumBonuses,
  OfflineSummary,
  PlotTile,
  QueuedCraftSlot,
  Rarity,
  ReadyCraftOutput,
  SurvivorClass,
  SurvivorState,
  TradeOrder,
  ZoneId,
} from '../types/game';

let orderSeq = 1;
let crateSeq = 1;

export function rollNextEventDelayMs(): number {
  const { minIntervalMs, maxIntervalMs } = GAME_BALANCE.economy.dynamicEvents;
  return Math.round(minIntervalMs + Math.random() * (maxIntervalMs - minIntervalMs));
}

export function getPlotLevel(plot: Pick<PlotTile, 'level'>): number {
  const maxLvl = GAME_BALANCE.economy.buildingUpgrade.maxLevel;
  return Math.min(maxLvl, Math.max(1, plot.level ?? 1));
}

export function getPlotRarity(plot?: Pick<PlotTile, 'rarity'> | null): Rarity {
  const r = plot?.rarity;
  if (r === 'rare' || r === 'epic' || r === 'common') return r;
  return 'common';
}

export function getSurvivorRarity(survivor?: Pick<SurvivorState, 'rarity'> | null): Rarity {
  const r = survivor?.rarity;
  if (r === 'rare' || r === 'epic' || r === 'common') return r;
  return 'common';
}

export function getPlotEnergyDiscount(plot?: Pick<PlotTile, 'rarity'> | null): number {
  return RARITIES.meta[getPlotRarity(plot)].energyDiscount;
}

export function getEffectivePlotEnergyCost(
  baseCost: number,
  plot?: Pick<PlotTile, 'rarity'> | null
): number {
  return Math.max(0, baseCost - getPlotEnergyDiscount(plot));
}

export function getLandUpgradeCost(
  currentRarity: Rarity,
  leaderId: LeaderId = 'common_survivor'
): Partial<Record<ItemId, number>> | null {
  if (currentRarity === 'epic') return null;
  const raw =
    currentRarity === 'common'
      ? RARITIES.landUpgradeCost.common
      : RARITIES.landUpgradeCost.rare;
  return getEffectiveBuildCost(raw, leaderId);
}

export function getNextRarity(rarity: Rarity): Rarity | null {
  if (rarity === 'common') return 'rare';
  if (rarity === 'rare') return 'epic';
  return null;
}

export function getSiloCapacity(siloLevel: number): number {
  const { baseCapacity, capacityPerLevel } = GAME_BALANCE.economy.silo;
  const lvl = Math.max(1, siloLevel || 1);
  return baseCapacity + (lvl - 1) * capacityPerLevel;
}

export function getSiloUsed(inventory: Record<ItemId, number>): number {
  let total = 0;
  for (const [id, amt] of Object.entries(inventory)) {
    const meta = ITEMS[id as ItemId];
    if (meta?.storesInSilo && amt && amt > 0) {
      total += amt;
    }
  }
  return total;
}

export function getPhysicalBundleSize(bundle: Partial<Record<ItemId, number>>): number {
  let total = 0;
  for (const [id, amt] of Object.entries(bundle)) {
    const meta = ITEMS[id as ItemId];
    if (meta?.storesInSilo && amt && amt > 0) {
      total += amt;
    }
  }
  return total;
}

export function canFitInSilo(
  inventory: Record<ItemId, number>,
  siloLevel: number,
  gains: Partial<Record<ItemId, number>>
): boolean {
  const adding = getPhysicalBundleSize(gains);
  if (adding <= 0) return true;
  return getSiloUsed(inventory) + adding <= getSiloCapacity(siloLevel);
}

export function getRoadsideSellValue(itemId: ItemId, amount: number): number {
  if (amount <= 0) return 0;
  const unitPrice = GAME_BALANCE.economy.roadsidePrices[itemId] ?? 1.5;
  return Math.max(amount, Math.round(amount * unitPrice));
}

export function getRoadsideBatchAmount(currentCount: number): number {
  if (currentCount <= 0) return 0;
  if (currentCount >= 10) return 10;
  if (currentCount >= 5) return 5;
  return currentCount;
}

export function getSiloUpgradeCost(
  currentSiloLevel: number,
  leaderId: LeaderId = 'common_survivor'
): Partial<Record<ItemId, number>> {
  const lvl = Math.max(1, currentSiloLevel);
  const rawCost: Partial<Record<ItemId, number>> = {
    bolts: lvl + 1,
    metalPlates: lvl + 1,
    mechParts: lvl + 1,
    caps: 35 + (lvl - 1) * 30,
  };
  return getEffectiveBuildCost(rawCost, leaderId);
}

export function createInitialMuseumArtifacts(): Record<ArtifactId, number> {
  return {
    chrono_dynamo: 0,
    hydro_prism: 0,
    solar_compass: 0,
    trade_ledger: 0,
    seed_vault: 0,
    oasis_heart: 0,
  };
}

export function sanitizeMuseumArtifacts(
  raw?: Partial<Record<ArtifactId, number>> | null
): Record<ArtifactId, number> {
  const base = createInitialMuseumArtifacts();
  if (!raw || typeof raw !== 'object') return base;
  for (const id of Object.keys(ARTIFACTS) as ArtifactId[]) {
    const val = raw[id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      base[id] = Math.max(0, Math.min(ARTIFACTS[id].requiredFragments, Math.floor(val)));
    }
  }
  return base;
}

export function getMuseumBonuses(
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): MuseumBonuses {
  const artifactsList = Object.values(ARTIFACTS);
  let completedCount = 0;
  let globalSpeedBonusPct = 0;
  let cropSpeedBonusPct = 0;
  let extraHarvestChance = 0;
  let waterBonusPct = 0;
  let expeditionSpeedBonusPct = 0;
  let artifactFindBonusPct = 0;
  let capsRewardBonusPct = 0;
  let xpBonusPct = 0;
  let maxEnergyBonus = 0;

  for (const cfg of artifactsList) {
    const count = museumArtifacts?.[cfg.id] ?? 0;
    if (count >= cfg.requiredFragments) {
      completedCount += 1;
      globalSpeedBonusPct += cfg.globalSpeedBonusPct ?? 0;
      cropSpeedBonusPct += cfg.cropSpeedBonusPct ?? 0;
      extraHarvestChance += cfg.extraHarvestChance ?? 0;
      waterBonusPct += cfg.waterBonusPct ?? 0;
      expeditionSpeedBonusPct += cfg.expeditionSpeedBonusPct ?? 0;
      artifactFindBonusPct += cfg.artifactFindBonusPct ?? 0;
      capsRewardBonusPct += cfg.capsRewardBonusPct ?? 0;
      xpBonusPct += cfg.xpBonusPct ?? 0;
      maxEnergyBonus += cfg.maxEnergyBonus ?? 0;
    }
  }

  return {
    completedCount,
    totalCount: artifactsList.length,
    globalSpeedBonusPct,
    cropSpeedBonusPct,
    extraHarvestChance,
    waterBonusPct,
    expeditionSpeedBonusPct,
    artifactFindBonusPct,
    capsRewardBonusPct,
    xpBonusPct,
    maxEnergyBonus,
  };
}

export function getExpeditionArtifactChance(
  zoneId: ZoneId,
  survivor?: Pick<SurvivorState, 'rarity'> | null,
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const zone = EXPEDITION_ZONES[zoneId];
  const survRarity = getSurvivorRarity(survivor);
  const survBonus =
    zone.zoneRarity === 'common'
      ? survRarity === 'epic'
        ? 0.35
        : survRarity === 'rare'
          ? 0.18
          : 0
      : survRarity === 'epic'
        ? 0.42
        : survRarity === 'rare'
          ? 0.22
          : 0;

  // Ensure solar_plant guarantees at least 45% base artifact chance
  const zoneBaseChance =
    zoneId === 'solar_plant' ? Math.max(0.45, zone.artifactChance) : zone.artifactChance;
  const baseTotal = zoneBaseChance + survBonus;
  if (baseTotal <= 0) return 0;

  const museumBonus = getMuseumBonuses(museumArtifacts).artifactFindBonusPct / 100;
  return Math.min(0.95, Number((baseTotal + museumBonus).toFixed(2)));
}

export function rollExpeditionArtifact(
  zoneRarity: Rarity,
  currentArtifacts?: Partial<Record<ArtifactId, number>> | null
): { artifactId: ArtifactId | null; completedNow: boolean } {
  const incomplete = Object.values(ARTIFACTS).filter(
    (cfg) => (currentArtifacts?.[cfg.id] ?? 0) < cfg.requiredFragments
  );
  if (incomplete.length === 0) {
    return { artifactId: null, completedNow: false };
  }

  // Strictly prioritize uncollected (0 fragments) artifacts first so the player's Museum collection advances visibly!
  const unstarted = incomplete.filter((cfg) => (currentArtifacts?.[cfg.id] ?? 0) === 0);
  const candidatePool = unstarted.length > 0 ? unstarted : incomplete;

  const weights = candidatePool.map((cfg) => {
    if (zoneRarity === 'epic') {
      return cfg.rarity === 'epic' ? 2.2 : 1;
    }
    return cfg.rarity === 'rare' ? 2 : 0.75;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let roll = Math.random() * totalWeight;
  let picked = candidatePool[candidatePool.length - 1];
  for (let i = 0; i < candidatePool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) {
      picked = candidatePool[i];
      break;
    }
  }

  const prevCount = currentArtifacts?.[picked.id] ?? 0;
  return {
    artifactId: picked.id,
    completedNow: prevCount + 1 >= picked.requiredFragments,
  };
}

export function applyMuseumCapsBonus(
  amount: number,
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const bonusPct = getMuseumBonuses(museumArtifacts).capsRewardBonusPct;
  if (bonusPct <= 0 || amount <= 0) return amount;
  return Math.max(amount, Math.ceil(amount * (1 + bonusPct / 100)));
}

export function applyLeaderXpBonus(
  baseXp: number,
  leaderId: LeaderId = 'common_survivor',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const leaderMult = LEADERS[leaderId]?.xpMultiplier ?? 1;
  const museumPct = getMuseumBonuses(museumArtifacts).xpBonusPct / 100;
  const mult = leaderMult + museumPct;
  return mult > 1 ? Math.max(baseXp, Math.ceil(baseXp * mult)) : baseXp;
}

export function applyLeaderWaterBonus(
  amount: number,
  leaderId: LeaderId = 'common_survivor',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const leaderMult = LEADERS[leaderId]?.waterMultiplier ?? 1;
  const museumPct = getMuseumBonuses(museumArtifacts).waterBonusPct / 100;
  const mult = leaderMult + museumPct;
  return mult > 1 ? Math.max(amount, Math.ceil(amount * mult)) : amount;
}

export function applyLeaderScrapBonus(
  amount: number,
  leaderId: LeaderId = 'common_survivor'
): number {
  const mult = LEADERS[leaderId]?.scrapMultiplier ?? 1;
  return mult > 1 ? Math.max(amount, Math.ceil(amount * mult)) : amount;
}

export function getEffectiveBuildCost(
  cost: Partial<Record<ItemId, number>>,
  leaderId: LeaderId = 'common_survivor'
): Partial<Record<ItemId, number>> {
  const mult = LEADERS[leaderId]?.buildCostMultiplier ?? 1;
  if (mult === 1) return cost;
  const discounted: Partial<Record<ItemId, number>> = {};
  for (const [id, amt] of Object.entries(cost)) {
    if (amt) {
      discounted[id as ItemId] = Math.max(1, Math.round(amt * mult));
    }
  }
  return discounted;
}

export function getBuildingUpgradeCost(
  buildingId: BuildingId,
  currentLevel: number,
  leaderId: LeaderId = 'common_survivor'
): Partial<Record<ItemId, number>> {
  const b = BUILDINGS[buildingId];
  const baseScrap = b.cost.scrap ?? 8;
  const rawCost: Partial<Record<ItemId, number>> =
    currentLevel <= 1
      ? {
          scrap: Math.max(8, Math.round(baseScrap * 0.85)),
          mechParts: 2,
        }
      : {
          scrap: Math.max(15, Math.round(baseScrap * 1.5)),
          mechParts: 4,
        };
  return getEffectiveBuildCost(rawCost, leaderId);
}

export function getGeneratorMaxStored(buildingId: BuildingId, plotLevel: number): number {
  const baseMax = BUILDINGS[buildingId].generatorMaxStored ?? 4;
  return (
    baseMax +
    Math.max(0, plotLevel - 1) * GAME_BALANCE.economy.buildingUpgrade.storageBonusPerLevel
  );
}

export function getSurvivorStars(
  survivor?: Pick<SurvivorState, 'stars' | 'level' | 'rarity'> | null
): number {
  const maxStars = GAME_BALANCE.economy.survivorTraining.maxStars;
  if (typeof survivor?.stars === 'number' && Number.isFinite(survivor.stars)) {
    return Math.min(maxStars, Math.max(1, Math.floor(survivor.stars)));
  }
  const r = getSurvivorRarity(survivor);
  const defaultByRarity = r === 'epic' ? 3 : r === 'rare' ? 2 : 1;
  return Math.min(maxStars, Math.max(1, defaultByRarity));
}

export function getSurvivorStarUpgradeCost(
  currentStars: number
): { caps: number; blueprint: number } | null {
  const maxStars = GAME_BALANCE.economy.survivorTraining.maxStars;
  if (currentStars >= maxStars) return null;
  return (
    GAME_BALANCE.economy.survivorTraining.starUpgradeCosts[currentStars] ?? {
      caps: 35 * currentStars,
      blueprint: currentStars >= 3 ? 2 : 1,
    }
  );
}

export function getSurvivorTrainingCost(
  currentLevel: number,
  rarity: Rarity = 'common'
): {
  caps: number;
  bread: number;
} {
  const { baseCapsCost, baseBreadCost } = GAME_BALANCE.economy.survivorTraining;
  const rarityCfg = RARITIES.characterBonus[rarity];
  return {
    caps: Math.max(15, Math.round(baseCapsCost * currentLevel * rarityCfg.trainCostCapsMult)),
    bread: Math.max(1, Math.round(baseBreadCost * currentLevel * rarityCfg.trainCostBreadMult)),
  };
}

export function getSurvivorWorkSpeedBonusPct(survivor: SurvivorState): number {
  const rarity = getSurvivorRarity(survivor);
  const baseBonus = RARITIES.characterBonus[rarity].workSpeedBonus; // 0.15, 0.35, 0.60
  const extraLevels = Math.max(0, (survivor.level ?? 1) - 1);
  const levelBonus = extraLevels * GAME_BALANCE.economy.survivorTraining.speedBonusPerLevel;
  const extraStars = Math.max(0, getSurvivorStars(survivor) - 1);
  const starBonus = extraStars * GAME_BALANCE.economy.survivorTraining.starSpeedBonusPerStar;
  return Math.round((baseBonus + levelBonus + starBonus) * 100);
}

export function getSurvivorSpeedMultiplier(survivor: SurvivorState): number {
  const pct = getSurvivorWorkSpeedBonusPct(survivor) / 100;
  return Math.max(0.28, Number((1 / (1 + pct)).toFixed(3)));
}

export function getSurvivorExpeditionMultiplier(
  survivor: SurvivorState,
  leaderId: LeaderId = 'common_survivor',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const rarity = getSurvivorRarity(survivor);
  const rarityExpBonus = RARITIES.characterBonus[rarity].expeditionSpeedBonus;
  const clsBonus = SURVIVOR_CLASSES[survivor.survivorClass].expeditionClassBonus;
  const extraLevels = Math.max(0, (survivor.level ?? 1) - 1);
  const levelBonus = extraLevels * GAME_BALANCE.economy.survivorTraining.expeditionBonusPerLevel;
  const extraStars = Math.max(0, getSurvivorStars(survivor) - 1);
  const starBonus = extraStars * GAME_BALANCE.economy.survivorTraining.starExpeditionBonusPerStar;
  const totalReduction = Math.min(0.72, rarityExpBonus + clsBonus + levelBonus + starBonus);
  const baseMult = Math.max(0.28, 1 - totalReduction);
  const leaderMult = LEADERS[leaderId]?.expeditionMultiplier ?? 1;
  const museumPct = getMuseumBonuses(museumArtifacts).expeditionSpeedBonusPct;
  const museumMult = museumPct > 0 ? Math.max(0.5, 1 - museumPct / 100) : 1;
  return Math.max(0.22, Number((baseMult * leaderMult * museumMult).toFixed(2)));
}

export function getSurvivorBonusPercentLabel(survivor: SurvivorState): string {
  const lvl = survivor.level ?? 1;
  const stars = getSurvivorStars(survivor);
  const rarity = getSurvivorRarity(survivor);
  const speedPct = getSurvivorWorkSpeedBonusPct(survivor);
  if (survivor.survivorClass === 'explorer') {
    const expPct = Math.round((1 - getSurvivorExpeditionMultiplier(survivor)) * 100);
    const extra = rarity === 'epic' ? ' · +1 Saque' : rarity === 'rare' ? ' · +Projeto' : '';
    return `-${expPct}% Expedição${extra} · ${stars}★ · Nv.${lvl}`;
  }
  const target =
    survivor.survivorClass === 'engineer' ? 'Oficina/Padaria' : 'Plantio & Orvalho';
  const trait =
    rarity === 'epic'
      ? ' · +1 Extra'
      : rarity === 'rare'
        ? ' · 15% Econ.'
        : '';
  return `+${speedPct}% ${target}${trait} · ${stars}★ · Nv.${lvl}`;
}

export function rollRadioRecruit(
  existingNames: Set<string>,
  existingCount: number
): {
  rarity: Rarity;
  survivorClass: SurvivorClass;
  name: string;
} {
  const roll = Math.random();
  const { common, rare } = RARITIES.radioRecruit.odds;
  const rarity: Rarity = roll < common ? 'common' : roll < common + rare ? 'rare' : 'epic';

  const classes: SurvivorClass[] = ['engineer', 'farmer', 'explorer'];
  const survivorClass = classes[Math.floor(Math.random() * classes.length)];
  const pool = RECRUIT_NAMES[survivorClass];
  const baseName =
    pool.find((n) => !existingNames.has(n)) ??
    `${SURVIVOR_CLASSES[survivorClass].label} #${existingCount + 1}`;

  return {
    rarity,
    survivorClass,
    name: baseName,
  };
}

export function rollShopCapsuleSurvivor(
  mode: 'standard' | 'elite',
  existingNames: Set<string>,
  existingCount: number
): {
  rarity: Rarity;
  survivorClass: SurvivorClass;
  name: string;
} {
  const roll = Math.random();
  let rarity: Rarity = 'common';
  if (mode === 'elite') {
    rarity = roll < SHOP_CONFIG.eliteCapsule.odds.rare ? 'rare' : 'epic';
  } else {
    const { common, rare } = SHOP_CONFIG.standardCapsule.odds;
    rarity = roll < common ? 'common' : roll < common + rare ? 'rare' : 'epic';
  }

  const classes: SurvivorClass[] = ['engineer', 'farmer', 'explorer'];
  const survivorClass = classes[Math.floor(Math.random() * classes.length)];
  const pool = RECRUIT_NAMES[survivorClass];
  const baseName =
    pool.find((n) => !existingNames.has(n)) ??
    `${SURVIVOR_CLASSES[survivorClass].label} #${existingCount + 1}`;

  return {
    rarity,
    survivorClass,
    name: baseName,
  };
}

export function generateTradeOrder(playerLevel: number, excludeTitles: string[] = []): TradeOrder {
  const levelEligible = ORDER_POOL.filter((o) => o.minLevel <= playerLevel);
  const candidates = levelEligible.filter((o) => !excludeTitles.includes(o.title));
  const pool = candidates.length > 0 ? candidates : levelEligible;
  const pick = pool[Math.floor(Math.random() * pool.length)];

  const scale = playerLevel >= 3 ? 1.25 : 1;
  const scaledReqs: Partial<Record<ItemId, number>> = {};
  for (const [k, v] of Object.entries(pick.requirements)) {
    if (v) {
      scaledReqs[k as ItemId] = Math.max(1, Math.round(v * (playerLevel >= 4 ? 1.25 : 1)));
    }
  }

  orderSeq += 1;
  return {
    id: `ord_${Date.now()}_${orderSeq}_${Math.random().toString(36).slice(2, 6)}`,
    merchantName: pick.merchantName,
    merchantRole: pick.merchantRole,
    title: pick.title,
    requirements: scaledReqs,
    rewardCaps: Math.round(pick.rewardCaps * scale),
    rewardXp: Math.round(pick.rewardXp * scale),
    rewardGems: pick.rewardGems,
    bonusItem: pick.bonusItem,
  };
}

export function generateCargoAirship(playerLevel: number): CargoAirshipState {
  const scale = playerLevel >= 3 ? 1.3 : 1;
  const templates: Array<{ label: string; reqs: Partial<Record<ItemId, number>>; caps: number; xp: number }> = [
    { label: 'Caixa Agrícola', reqs: { wheat: Math.round(3 * scale), corn: Math.round(3 * scale) }, caps: 18, xp: 12 },
    { label: 'Caixa de Alimentos', reqs: { bread: Math.round(2 * scale), tomato: Math.round(2 * scale) }, caps: 24, xp: 15 },
    { label: 'Caixa de Suprimentos', reqs: { water: Math.round(3 * scale), cloth: Math.max(1, Math.round(1 * scale)) }, caps: 22, xp: 14 },
    { label: 'Caixa de Oficina', reqs: { scrap: Math.round(5 * scale), mechParts: 1 }, caps: 24, xp: 16 },
    { label: 'Caixa Hidropônica', reqs: { cactus: Math.round(2 * scale), corn: Math.round(2 * scale) }, caps: 20, xp: 13 },
  ];

  const shuffled = [...templates].sort(() => Math.random() - 0.5).slice(0, 3);
  const crates: CargoCrate[] = shuffled.map((t) => {
    crateSeq += 1;
    return {
      id: `crate_${Date.now()}_${crateSeq}`,
      label: t.label,
      requirements: t.reqs,
      filled: false,
      packCaps: t.caps,
      packXp: t.xp,
    };
  });

  const extra = playerLevel >= 3 ? 1 : 0;
  return {
    status: 'docked',
    crates,
    departedAt: 0,
    returnsAt: 0,
    flightDurationMs: GAME_BALANCE.economy.airship.flightDurationMs,
    rewards: {
      caps: GAME_BALANCE.economy.airship.capsRewardBase + (playerLevel - 1) * 14,
      bolts: 2 + extra,
      metalPlates: 2 + extra,
      mechParts: 1 + extra,
    },
    rewardXp: GAME_BALANCE.economy.airship.xpReward + (playerLevel - 1) * 12,
    rewardGems: GAME_BALANCE.economy.airship.launchGems,
  };
}

export function getPlotCraftQueue(plot: PlotTile): QueuedCraftSlot[] {
  if (Array.isArray(plot.craftQueue) && plot.craftQueue.length > 0) {
    return plot.craftQueue;
  }
  if (plot.craft) {
    return [
      {
        id: `legacy_${plot.index}_${plot.craft.startedAt}`,
        recipeId: plot.craft.recipeId,
        startedAt: plot.craft.startedAt,
        endsAt: plot.craft.endsAt,
        durationMs: plot.craft.durationMs,
      },
    ];
  }
  return [];
}

/**
 * Advances a factory plot's 3-slot queue sequentially up to `now`,
 * moving completed items into `readyCrafts` and starting the next queued slot automatically.
 */
export function advancePlotCraftQueue(
  plot: PlotTile,
  now: number,
  leaderId: LeaderId = 'common_survivor',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): { plot: PlotTile; changed: boolean; newlyFinished: number } {
  const queue = getPlotCraftQueue(plot);
  const readyCrafts: ReadyCraftOutput[] = Array.isArray(plot.readyCrafts)
    ? [...plot.readyCrafts]
    : [];

  if (queue.length === 0) {
    if (plot.craft !== null) {
      return {
        plot: { ...plot, craft: null, craftQueue: [], readyCrafts },
        changed: true,
        newlyFinished: 0,
      };
    }
    return { plot, changed: false, newlyFinished: 0 };
  }

  let workingQueue = [...queue];
  let changed = false;
  let newlyFinished = 0;

  if (workingQueue[0] && workingQueue[0].startedAt === 0) {
    workingQueue[0] = {
      ...workingQueue[0],
      startedAt: now,
      endsAt: now + workingQueue[0].durationMs,
    };
    changed = true;
  }

  while (workingQueue.length > 0 && workingQueue[0].endsAt > 0 && now >= workingQueue[0].endsAt) {
    const finished = workingQueue.shift()!;
    const recipe = RECIPES[finished.recipeId];
    const outputs: Partial<Record<ItemId, number>> = {};
    for (const [id, amt] of Object.entries(recipe.outputs)) {
      if (!amt) continue;
      outputs[id as ItemId] =
        id === 'water' ? applyLeaderWaterBonus(amt, leaderId, museumArtifacts) : amt;
    }
    readyCrafts.push({
      id: `ready_${finished.id}_${finished.endsAt}`,
      recipeId: finished.recipeId,
      outputs,
    });
    newlyFinished += 1;
    changed = true;

    if (workingQueue.length > 0) {
      const nextStart = Math.min(now, finished.endsAt);
      const nextSlot = workingQueue[0];
      workingQueue[0] = {
        ...nextSlot,
        startedAt: nextStart,
        endsAt: nextStart + nextSlot.durationMs,
      };
    }
  }

  if (!changed) {
    return { plot, changed: false, newlyFinished: 0 };
  }

  const head = workingQueue[0];
  return {
    plot: {
      ...plot,
      craftQueue: workingQueue,
      readyCrafts,
      craft: head
        ? {
            recipeId: head.recipeId,
            startedAt: head.startedAt,
            endsAt: head.endsAt,
            durationMs: head.durationMs,
          }
        : null,
    },
    changed: true,
    newlyFinished,
  };
}

export function createDynamicEvent(playerLevel: number, now: number): DynamicBaseEvent {
  const types: DynamicEventType[] = ['nomad_trader', 'sandstorm', 'lost_traveler'];
  const type = types[Math.floor(Math.random() * types.length)];
  const durationMs = GAME_BALANCE.economy.dynamicEvents.durationMs;
  const id = `evt_${now}_${Math.random().toString(36).slice(2, 6)}`;

  if (type === 'nomad_trader') {
    const highLevel = playerLevel >= 3;
    return {
      id,
      type,
      title: 'Comerciante Nômade na Porta',
      description: highLevel
        ? 'Caravana oferece tecnologia rara e peças de Silo por sucata excedente.'
        : 'Mercador relâmpago troca Sucata excedente por Engrenagens e Parafusos de Silo.',
      startedAt: now,
      expiresAt: now + durationMs,
      cost: highLevel ? { scrap: 12 } : { scrap: 10 },
      reward: highLevel
        ? { solarCell: 1, bolts: 1, metalPlates: 1 }
        : { mechParts: 2, bolts: 1 },
      rewardXp: 25,
    };
  }

  if (type === 'sandstorm') {
    return {
      id,
      type,
      title: 'Tempestade de Areia!',
      description:
        'Ventos reduzem a regeneração em 35%, mas trouxeram depósitos de Sucata para o mapa. Toque nos caixotes brilhantes para coletar!',
      startedAt: now,
      expiresAt: now + durationMs,
    };
  }

  const extraCaps = Math.max(0, (playerLevel - 1) * 10);
  return {
    id,
    type: 'lost_traveler',
    title: 'Viajante Perdido no Deserto',
    description:
      'Um sobrevivente exausto pede água e pão em troca de Caps e reputação para sua base.',
    startedAt: now,
    expiresAt: now + durationMs,
    cost: { bread: 1, water: 2 },
    reward: { caps: 50 + extraCaps },
    rewardXp: 45,
  };
}

export function createInitialInventory(leaderId: LeaderId = 'common_survivor'): Record<ItemId, number> {
  const bonusCaps = LEADERS[leaderId]?.startingCapsBonus ?? 0;
  return {
    caps: 65 + bonusCaps,
    scrap: 16,
    water: 7,
    wheat: 3,
    corn: 3,
    tomato: 2,
    cactus: 2,
    bread: 2,
    cloth: 1,
    mechParts: 1,
    bolts: 1,
    metalPlates: 1,
    blueprint: 0,
    solarCell: 0,
  };
}

export function createInitialPlots(now: number): PlotTile[] {
  const startingOpenIndices = new Set([5, 6, 9, 10]);
  const rubbleIndices: number[] = [];
  for (let i = 0; i < TOTAL_PLOTS; i += 1) {
    if (!startingOpenIndices.has(i)) rubbleIndices.push(i);
  }

  // Distribute hidden rarities under rubble: 3 Rare + 1 Epic + remaining Common
  const rubbleRarityPool: Rarity[] = [];
  for (let i = 0; i < RARITIES.initialRubbleRarities.epicCount; i += 1) {
    rubbleRarityPool.push('epic');
  }
  for (let i = 0; i < RARITIES.initialRubbleRarities.rareCount; i += 1) {
    rubbleRarityPool.push('rare');
  }
  while (rubbleRarityPool.length < rubbleIndices.length) {
    rubbleRarityPool.push('common');
  }
  for (let i = rubbleRarityPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [rubbleRarityPool[i], rubbleRarityPool[j]] = [rubbleRarityPool[j], rubbleRarityPool[i]];
  }
  const hiddenRarityByIndex = new Map<number, Rarity>();
  rubbleIndices.forEach((plotIdx, idx) => {
    hiddenRarityByIndex.set(plotIdx, rubbleRarityPool[idx] ?? 'common');
  });

  const plots: PlotTile[] = [];
  for (let i = 0; i < TOTAL_PLOTS; i += 1) {
    plots.push({
      index: i,
      kind: 'rubble',
      rarity: hiddenRarityByIndex.get(i) ?? 'common',
      rubbleVariant: i % 3,
      buildingId: null,
      level: 1,
      crop: null,
      craft: null,
      craftQueue: [],
      readyCrafts: [],
      generator: null,
      assignedSurvivorId: null,
      stormDeposit: null,
    });
  }

  plots[5] = {
    index: 5,
    kind: 'building',
    rarity: 'common',
    rubbleVariant: 0,
    buildingId: 'shelter',
    level: 1,
    crop: null,
    craft: null,
    craftQueue: [],
    readyCrafts: [],
    generator: null,
    assignedSurvivorId: null,
    stormDeposit: null,
  };

  plots[6] = {
    index: 6,
    kind: 'building',
    rarity: 'common',
    rubbleVariant: 0,
    buildingId: 'farm_plot',
    level: 1,
    crop: {
      cropId: 'wheat',
      plantedAt: now - 8000,
      endsAt: now + 7000,
      durationMs: 15000,
    },
    craft: null,
    craftQueue: [],
    readyCrafts: [],
    generator: null,
    assignedSurvivorId: 'surv_farmer',
    stormDeposit: null,
  };

  plots[9] = {
    index: 9,
    kind: 'building',
    rarity: 'common',
    rubbleVariant: 0,
    buildingId: 'dew_collector',
    level: 1,
    crop: null,
    craft: null,
    craftQueue: [],
    readyCrafts: [],
    generator: {
      lastCycleAt: now - 10000,
      cycleMs: 18000,
      storedCycles: 1,
      maxStored: 4,
    },
    assignedSurvivorId: null,
    stormDeposit: null,
  };

  plots[10] = {
    index: 10,
    kind: 'empty',
    rarity: 'common',
    rubbleVariant: 1,
    buildingId: null,
    level: 1,
    crop: null,
    craft: null,
    craftQueue: [],
    readyCrafts: [],
    generator: null,
    assignedSurvivorId: null,
    stormDeposit: null,
  };

  return plots;
}

export function createInitialSurvivors(): SurvivorState[] {
  return [
    {
      id: 'surv_engineer',
      name: 'Kaia Vance',
      survivorClass: 'engineer',
      rarity: 'common',
      level: 1,
      stars: 1,
      assignedPlotIndex: null,
      expeditionId: null,
    },
    {
      id: 'surv_farmer',
      name: 'Theo Verde',
      survivorClass: 'farmer',
      rarity: 'common',
      level: 1,
      stars: 1,
      assignedPlotIndex: 6,
      expeditionId: null,
    },
    {
      id: 'surv_explorer',
      name: 'Rylan Duna',
      survivorClass: 'explorer',
      rarity: 'common',
      level: 1,
      stars: 1,
      assignedPlotIndex: null,
      expeditionId: null,
    },
  ];
}

export interface CreateInitialStateOptions {
  leaderId?: LeaderId;
  baseName?: string;
  characterSelected?: boolean;
}

export function createInitialGameState(
  now = Date.now(),
  options: CreateInitialStateOptions = {}
): GameState {
  const leaderId: LeaderId = options.leaderId ?? 'common_survivor';
  const cleanName = options.baseName?.trim();
  const baseName = cleanName && cleanName.length > 0 ? cleanName.slice(0, 24) : 'Oásis Esperança';
  const characterSelected = options.characterSelected ?? false;

  const ord1: TradeOrder = {
    id: 'ord_init_1',
    merchantName: 'Mercador Rael',
    merchantRole: 'Caravana do Leste',
    title: 'Pão e Água para Viagem',
    requirements: { bread: 2, water: 2 },
    rewardCaps: 45,
    rewardXp: 40,
  };
  const ord2: TradeOrder = {
    id: 'ord_init_2',
    merchantName: 'Médica Vera',
    merchantRole: 'Posto Nômade',
    title: 'Colheita Fresca do Oásis',
    requirements: { wheat: 3, tomato: 2 },
    rewardCaps: 38,
    rewardXp: 35,
  };
  const ord3: TradeOrder = {
    id: 'ord_init_3',
    merchantName: 'Cozinheiro Breno',
    merchantRole: 'Vila do Oásis',
    title: 'Espigas & Fibras',
    requirements: { corn: 3, cloth: 1 },
    rewardCaps: 44,
    rewardXp: 36,
    bonusItem: { itemId: 'bolts', amount: 1 },
  };
  const ord4: TradeOrder = {
    id: 'ord_init_4',
    merchantName: 'Mecânico Ferro',
    merchantRole: 'Oficina da Estrada',
    title: 'Reforço de Peças',
    requirements: { scrap: 6, mechParts: 1 },
    rewardCaps: 50,
    rewardXp: 45,
    rewardGems: 1,
    bonusItem: { itemId: 'metalPlates', amount: 1 },
  };

  return {
    version: GAME_VERSION,
    characterSelected,
    leaderId,
    baseName,
    level: 1,
    xp: 0,
    gems: STARTING_GEMS,
    energy: BASE_MAX_ENERGY,
    maxEnergy: BASE_MAX_ENERGY,
    lastEnergyAt: now,
    siloLevel: 1,
    inventory: createInitialInventory(leaderId),
    plots: createInitialPlots(now),
    survivors: createInitialSurvivors(),
    expeditions: [],
    orders: [ord1, ord2, ord3, ord4],
    cargoAirship: generateCargoAirship(1),
    museumArtifacts: createInitialMuseumArtifacts(),
    stats: {
      rubbleCleared: 0,
      cropsHarvested: 0,
      itemsCrafted: 0,
      ordersCompleted: 0,
      expeditionsCompleted: 0,
      airshipsSent: 0,
      artifactsFound: 0,
    },
    seenTips: [],
    lastScavengeAt: 0,
    lastShopGiftAt: 0,
    activeEvent: null,
    nextEventInMs: rollNextEventDelayMs(),
    muted: false,
    lastSavedAt: now,
  };
}

export function computeMaxEnergy(
  level: number,
  plots: PlotTile[],
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  let bonus = getMuseumBonuses(museumArtifacts).maxEnergyBonus;
  const perUpgrade = GAME_BALANCE.economy.buildingUpgrade.energyBonusPerLevel;
  for (const plot of plots) {
    if (plot.kind === 'building' && plot.buildingId) {
      const baseBonus = BUILDINGS[plot.buildingId].energyBonus ?? 0;
      if (baseBonus > 0) {
        bonus += baseBonus + (getPlotLevel(plot) - 1) * perUpgrade;
      }
    }
  }
  return BASE_MAX_ENERGY + (level - 1) * ENERGY_PER_LEVEL + bonus;
}

export function computeSurvivorCapacity(plots: PlotTile[]): number {
  let cap = 1;
  for (const plot of plots) {
    if (plot.kind === 'building' && plot.buildingId === 'shelter') {
      cap += (BUILDINGS.shelter.shelterCapacityBonus ?? 2) + (getPlotLevel(plot) - 1);
    }
  }
  return Math.max(3, cap);
}

export function computeFoodTotal(inventory: Record<ItemId, number>): number {
  return (inventory.bread ?? 0) + (inventory.tomato ?? 0);
}

export function spendEnergy(
  prev: Pick<GameState, 'energy' | 'maxEnergy' | 'lastEnergyAt'>,
  cost: number,
  now: number
): { energy: number; lastEnergyAt: number } {
  const wasFull = prev.energy >= prev.maxEnergy;
  const nextEnergy = Math.max(0, prev.energy - cost);
  const lastEnergyAt =
    wasFull && nextEnergy < prev.maxEnergy ? now : prev.lastEnergyAt;
  return { energy: nextEnergy, lastEnergyAt };
}

export function applyXpAndLevelUps(
  state: GameState,
  gainedXp: number,
  now = Date.now()
): {
  level: number;
  xp: number;
  xpAwarded: number;
  levelsGained: number;
  leveledUpTo: number | null;
  maxEnergy: number;
  energy: number;
  lastEnergyAt: number;
  bonusCaps: number;
  bonusGems: number;
} {
  const xpAwarded = applyLeaderXpBonus(gainedXp, state.leaderId, state.museumArtifacts);
  let level = state.level;
  let xp = state.xp + xpAwarded;
  let levelsGained = 0;
  let leveledUpTo: number | null = null;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
    leveledUpTo = level;
  }

  const maxEnergy = computeMaxEnergy(level, state.plots, state.museumArtifacts);
  const wasFull = state.energy >= state.maxEnergy;
  const energy = leveledUpTo ? Math.max(maxEnergy, state.energy) : state.energy;
  const lastEnergyAt =
    leveledUpTo || (wasFull && energy < maxEnergy) ? now : state.lastEnergyAt;
  const bonusCaps = levelsGained * LEVEL_UP_BONUS_CAPS;
  const bonusGems = levelsGained * LEVEL_UP_BONUS_GEMS;

  return {
    level,
    xp,
    xpAwarded,
    levelsGained,
    leveledUpTo,
    maxEnergy,
    energy,
    lastEnergyAt,
    bonusCaps,
    bonusGems,
  };
}

export function getBuildingSpeedMultiplier(
  buildingId: BuildingId,
  assignedSurvivor: SurvivorState | undefined,
  plots: PlotTile[],
  plotLevel = 1,
  leaderId: LeaderId = 'common_survivor',
  plotRarity: Rarity = 'common',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  let mult = 1;
  if (assignedSurvivor) {
    const cls = SURVIVOR_CLASSES[assignedSurvivor.survivorClass];
    const survMult = getSurvivorSpeedMultiplier(assignedSurvivor);
    if (cls.speedBonusBuildings.includes(buildingId)) {
      mult *= survMult;
    } else {
      // Off-specialty still gets half of the rarity/training speed boost
      const speedBonus = (1 / survMult - 1) * 0.5;
      mult *= 1 / (1 + speedBonus);
    }
  }
  if (plotLevel > 1) {
    const speedFactor =
      1 + (plotLevel - 1) * GAME_BALANCE.economy.buildingUpgrade.speedBonusPerLevel;
    mult *= 1 / speedFactor;
  }
  const landSpeedPct = RARITIES.meta[plotRarity]?.speedBonusPct ?? 0;
  if (landSpeedPct > 0) {
    mult *= 1 / (1 + landSpeedPct / 100);
  }
  if (buildingId === 'farm_plot') {
    const cropBonus = LEADERS[leaderId]?.cropSpeedBonus ?? 0;
    if (cropBonus > 0) {
      mult *= 1 / (1 + cropBonus);
    }
  }
  if (buildingId === 'farm_plot' && plots.some((p) => p.buildingId === 'biodome')) {
    mult *= 0.8;
  }
  const museum = getMuseumBonuses(museumArtifacts);
  const museumPct =
    museum.globalSpeedBonusPct + (buildingId === 'farm_plot' ? museum.cropSpeedBonusPct : 0);
  if (museumPct > 0) {
    mult *= 1 / (1 + museumPct / 100);
  }
  return mult;
}

export function getCombinedPlotSpeedFactor(
  buildingId: BuildingId,
  assignedSurvivor: SurvivorState | undefined,
  plots: PlotTile[],
  plotLevel = 1,
  leaderId: LeaderId = 'common_survivor',
  plotRarity: Rarity = 'common',
  museumArtifacts?: Partial<Record<ArtifactId, number>> | null
): number {
  const mult = getBuildingSpeedMultiplier(
    buildingId,
    assignedSurvivor,
    plots,
    plotLevel,
    leaderId,
    plotRarity,
    museumArtifacts
  );
  return Number((1 / Math.max(0.15, mult)).toFixed(2));
}

export function isAdvancedBuilding(buildingId: BuildingId): boolean {
  return buildingId === 'windmill' || buildingId === 'purifier' || buildingId === 'biodome';
}

export function getDirectEvolutionTargets(currentBuildingId: BuildingId | null): BuildingId[] {
  if (currentBuildingId === 'farm_plot') {
    return ['biodome', 'windmill'];
  }
  if (currentBuildingId === 'dew_collector') {
    return ['purifier', 'windmill', 'biodome'];
  }
  return [];
}

export function canReplacePlotWithAdvancedBuilding(
  plot: Pick<PlotTile, 'kind' | 'buildingId'>,
  targetBuildingId: BuildingId
): boolean {
  if (plot.kind === 'empty') return true;
  if (plot.kind !== 'building' || !plot.buildingId) return false;
  return getDirectEvolutionTargets(plot.buildingId).includes(targetBuildingId);
}

/**
 * Computes the net cost of evolving an existing farm_plot or dew_collector directly
 * into an advanced building (windmill, purifier, biodome), crediting 100% of the
 * base cost and upgrade materials already invested in the existing plot!
 */
export function getBuildingEvolutionCost(
  fromBuildingId: BuildingId,
  toBuildingId: BuildingId,
  fromLevel = 1,
  leaderId: LeaderId = 'common_survivor'
): Partial<Record<ItemId, number>> {
  const targetEffective = getEffectiveBuildCost(BUILDINGS[toBuildingId].cost, leaderId);
  const baseInvested = getEffectiveBuildCost(BUILDINGS[fromBuildingId].cost, leaderId);

  const totalInvested: Partial<Record<ItemId, number>> = { ...baseInvested };
  for (let lvl = 1; lvl < fromLevel; lvl += 1) {
    const upgCost = getBuildingUpgradeCost(fromBuildingId, lvl, leaderId);
    for (const [id, amt] of Object.entries(upgCost)) {
      if (amt) {
        totalInvested[id as ItemId] = (totalInvested[id as ItemId] ?? 0) + amt;
      }
    }
  }

  const netCost: Partial<Record<ItemId, number>> = {};
  for (const [id, amt] of Object.entries(targetEffective)) {
    if (!amt) continue;
    const credit = totalInvested[id as ItemId] ?? 0;
    const remaining = Math.max(0, amt - credit);
    if (remaining > 0) {
      netCost[id as ItemId] = remaining;
    }
  }
  return netCost;
}

export function hasEnoughItems(
  inventory: Record<ItemId, number>,
  cost: Partial<Record<ItemId, number>>
): boolean {
  for (const [id, amount] of Object.entries(cost)) {
    if ((amount ?? 0) > (inventory[id as ItemId] ?? 0)) {
      return false;
    }
  }
  return true;
}

export function subtractItems(
  inventory: Record<ItemId, number>,
  cost: Partial<Record<ItemId, number>>
): Record<ItemId, number> {
  const next = { ...inventory };
  for (const [id, amount] of Object.entries(cost)) {
    if (amount) {
      next[id as ItemId] = Math.max(0, (next[id as ItemId] ?? 0) - amount);
    }
  }
  return next;
}

export function addItems(
  inventory: Record<ItemId, number>,
  gains: Partial<Record<ItemId, number>>
): Record<ItemId, number> {
  const next = { ...inventory };
  for (const [id, amount] of Object.entries(gains)) {
    if (amount) {
      next[id as ItemId] = (next[id as ItemId] ?? 0) + amount;
    }
  }
  return next;
}

export interface LoadedSaveResult {
  state: GameState;
  offlineSummary: OfflineSummary | null;
}

export function migrateAndReconcileGameState(parsed: Partial<GameState>): LoadedSaveResult | null {
  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  const now = Date.now();
  const defaults = createInitialGameState(now);

  const mergedInventory: Record<ItemId, number> = {
    ...defaults.inventory,
    ...(parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {}),
  };

  const mergedStats = {
    ...defaults.stats,
    ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}),
  };

  const rawPlots =
    Array.isArray(parsed.plots) && parsed.plots.length === TOTAL_PLOTS
      ? parsed.plots
      : defaults.plots;

  const mergedPlots: PlotTile[] = rawPlots.map((p, idx) => ({
    ...defaults.plots[idx],
    ...p,
    index: idx,
    rarity:
      p?.rarity === 'rare' || p?.rarity === 'epic' || p?.rarity === 'common'
        ? p.rarity
        : 'common',
    level: typeof p?.level === 'number' ? Math.max(1, Math.min(3, p.level)) : 1,
    craftQueue: Array.isArray(p?.craftQueue) ? p.craftQueue : p?.craft ? getPlotCraftQueue(p) : [],
    readyCrafts: Array.isArray(p?.readyCrafts) ? p.readyCrafts : [],
    stormDeposit: p?.stormDeposit ?? null,
  }));

  // Legacy Save Migration: if all 16 plots are still 'common', convert 2 uncleared rubble plots
  // to 'rare' (Terra Rara) and 1 uncleared rubble plot to 'epic' (Terra Épica), preserving all built/cleared plots.
  if (mergedPlots.every((p) => getPlotRarity(p) === 'common')) {
    const unclearedRubbleIndices = mergedPlots
      .filter((p) => p.kind === 'rubble')
      .map((p) => p.index);
    if (unclearedRubbleIndices.length > 0) {
      // Deterministic spread across uncleared rubble plots so the player discovers Rare & Epic lands
      const pickOrder = [...unclearedRubbleIndices].sort(
        (a, b) => ((a * 7 + 3) % 16) - ((b * 7 + 3) % 16)
      );
      if (pickOrder[0] !== undefined) {
        mergedPlots[pickOrder[0]] = { ...mergedPlots[pickOrder[0]], rarity: 'epic' };
      }
      if (pickOrder[1] !== undefined) {
        mergedPlots[pickOrder[1]] = { ...mergedPlots[pickOrder[1]], rarity: 'rare' };
      }
      if (pickOrder[2] !== undefined) {
        mergedPlots[pickOrder[2]] = { ...mergedPlots[pickOrder[2]], rarity: 'rare' };
      }
    }
  }

  const mergedSurvivors: SurvivorState[] =
    Array.isArray(parsed.survivors) && parsed.survivors.length > 0
      ? parsed.survivors.map((s) => {
          const baseRarity: Rarity =
            s?.rarity === 'rare' || s?.rarity === 'epic' || s?.rarity === 'common'
              ? s.rarity
              : 'common';
          const stars = getSurvivorStars({
            stars: s?.stars,
            level: s?.level,
            rarity: baseRarity,
          });
          const effectiveRarity: Rarity =
            stars >= 5 ? 'epic' : stars >= 3 && baseRarity === 'common' ? 'rare' : baseRarity;
          return {
            ...s,
            rarity: effectiveRarity,
            level: typeof s.level === 'number' ? Math.max(1, s.level) : 1,
            stars,
          };
        })
      : defaults.survivors;

  const rawEvent =
    parsed.activeEvent && typeof parsed.activeEvent === 'object' && parsed.activeEvent.expiresAt > now
      ? parsed.activeEvent
      : null;

  const sanitizedPlots =
    rawEvent?.type === 'sandstorm'
      ? mergedPlots
      : mergedPlots.map((p) => (p.stormDeposit ? { ...p, stormDeposit: null } : p));

  const validLeaderId: LeaderId =
    parsed.leaderId && parsed.leaderId in LEADERS
      ? (parsed.leaderId as LeaderId)
      : 'common_survivor';

  const validLevel = Math.max(1, Number(parsed.level) || defaults.level);

  let ordersList: TradeOrder[] =
    Array.isArray(parsed.orders) && parsed.orders.length > 0
      ? parsed.orders.map((o) => {
          if (o.cooldownUntil && now >= o.cooldownUntil) {
            return generateTradeOrder(validLevel, []);
          }
          return o;
        })
      : [...defaults.orders];

  while (ordersList.length < GAME_BALANCE.economy.maxOrderCards) {
    const existingTitles = ordersList.map((o) => o.title);
    ordersList.push(generateTradeOrder(validLevel, existingTitles));
  }
  ordersList = ordersList.slice(0, GAME_BALANCE.economy.maxOrderCards);

  let cargoAirship: CargoAirshipState =
    parsed.cargoAirship && typeof parsed.cargoAirship === 'object' && Array.isArray(parsed.cargoAirship.crates)
      ? { ...parsed.cargoAirship }
      : generateCargoAirship(validLevel);

  let airshipReturned = false;
  if (cargoAirship.status === 'in_flight' && now >= cargoAirship.returnsAt) {
    cargoAirship = { ...cargoAirship, status: 'ready_to_claim' };
    airshipReturned = true;
  }

  const migratedUsed = getSiloUsed(mergedInventory);
  let siloLevel =
    typeof parsed.siloLevel === 'number'
      ? Math.max(1, Math.min(GAME_BALANCE.economy.silo.maxLevel, parsed.siloLevel))
      : 1;
  while (
    migratedUsed > getSiloCapacity(siloLevel) &&
    siloLevel < GAME_BALANCE.economy.silo.maxLevel
  ) {
    siloLevel += 1;
  }

  const museumArtifacts = sanitizeMuseumArtifacts(parsed.museumArtifacts);

  const mergedBase: GameState = {
    ...defaults,
    ...parsed,
    version: GAME_VERSION,
    leaderId: validLeaderId,
    characterSelected:
      typeof parsed.characterSelected === 'boolean' ? parsed.characterSelected : true,
    baseName:
      typeof parsed.baseName === 'string' && parsed.baseName.trim().length > 0
        ? parsed.baseName.trim().slice(0, 24)
        : defaults.baseName,
    level: validLevel,
    xp: Math.max(0, Number(parsed.xp) || defaults.xp),
    gems:
      typeof parsed.gems === 'number' && Number.isFinite(parsed.gems)
        ? Math.max(0, Math.floor(parsed.gems))
        : STARTING_GEMS,
    siloLevel,
    inventory: mergedInventory,
    stats: mergedStats,
    plots: sanitizedPlots,
    survivors: mergedSurvivors,
    expeditions: Array.isArray(parsed.expeditions) ? parsed.expeditions : defaults.expeditions,
    orders: ordersList,
    cargoAirship,
    museumArtifacts,
    seenTips: Array.isArray(parsed.seenTips) ? parsed.seenTips : defaults.seenTips,
    lastScavengeAt: typeof parsed.lastScavengeAt === 'number' ? parsed.lastScavengeAt : 0,
    lastShopGiftAt:
      typeof parsed.lastShopGiftAt === 'number' && Number.isFinite(parsed.lastShopGiftAt)
        ? parsed.lastShopGiftAt
        : 0,
    activeEvent: rawEvent,
    nextEventInMs:
      typeof parsed.nextEventInMs === 'number' && parsed.nextEventInMs > 0
        ? parsed.nextEventInMs
        : rollNextEventDelayMs(),
    muted: Boolean(parsed.muted),
  };

  const lastSavedAt = mergedBase.lastSavedAt || now;
  const deltaSeconds = Math.max(0, Math.floor((now - lastSavedAt) / 1000));

  const maxEnergy = computeMaxEnergy(mergedBase.level, mergedBase.plots, museumArtifacts);
  const prevEnergy = Math.max(0, mergedBase.energy ?? 0);
  let energy = prevEnergy;
  let energyGained = 0;
  let lastEnergyAt = now;

  if (prevEnergy < maxEnergy) {
    const anchor = Math.min(now, mergedBase.lastEnergyAt || lastSavedAt);
    const regenCount = Math.floor(Math.max(0, now - anchor) / ENERGY_REGEN_MS);
    energy = Math.min(maxEnergy, prevEnergy + regenCount);
    energyGained = energy - prevEnergy;
    lastEnergyAt =
      energy >= maxEnergy ? now : anchor + regenCount * ENERGY_REGEN_MS;
  }

  let generatorCyclesGained = 0;
  let cropsReady = 0;
  let craftsReady = 0;

  const reconciledPlots = mergedBase.plots.map((plot) => {
    let nextPlot = plot;
    if (plot.crop && now >= plot.crop.endsAt) {
      cropsReady += 1;
    }

    const adv = advancePlotCraftQueue(nextPlot, now, validLeaderId, museumArtifacts);
    nextPlot = adv.plot;
    if ((nextPlot.readyCrafts?.length ?? 0) > 0) {
      craftsReady += nextPlot.readyCrafts!.length;
    }

    if (nextPlot.generator && nextPlot.generator.storedCycles < nextPlot.generator.maxStored) {
      const genAnchor = Math.min(now, nextPlot.generator.lastCycleAt || lastSavedAt);
      const genElapsed = Math.max(0, now - genAnchor);
      const cyclesDone = Math.floor(genElapsed / nextPlot.generator.cycleMs);
      if (cyclesDone > 0) {
        const nextStored = Math.min(
          nextPlot.generator.maxStored,
          nextPlot.generator.storedCycles + cyclesDone
        );
        generatorCyclesGained += nextStored - nextPlot.generator.storedCycles;
        const nextLastCycle =
          nextStored >= nextPlot.generator.maxStored
            ? now
            : genAnchor + cyclesDone * nextPlot.generator.cycleMs;
        nextPlot = {
          ...nextPlot,
          generator: {
            ...nextPlot.generator,
            storedCycles: nextStored,
            lastCycleAt: nextLastCycle,
          },
        };
      }
    } else if (
      nextPlot.generator &&
      nextPlot.generator.storedCycles >= nextPlot.generator.maxStored
    ) {
      nextPlot = {
        ...nextPlot,
        generator: {
          ...nextPlot.generator,
          lastCycleAt: now,
        },
      };
    }
    return nextPlot;
  });

  const expeditionsReady = mergedBase.expeditions.filter((e) => now >= e.endsAt).length;

  const state: GameState = {
    ...mergedBase,
    plots: reconciledPlots,
    maxEnergy,
    energy,
    lastEnergyAt,
  };

  const offlineSummary =
    deltaSeconds > 60
      ? {
          deltaSeconds,
          energyGained,
          generatorCyclesGained,
          cropsReady,
          craftsReady,
          expeditionsReady,
          airshipReturned,
        }
      : null;

  return { state, offlineSummary };
}

export function loadSavedGameState(): LoadedSaveResult | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return migrateAndReconcileGameState(parsed);
  } catch {
    return null;
  }
}

export function encodeSaveToBase64(state: GameState): string {
  const payload = JSON.stringify({ ...state, lastSavedAt: Date.now() });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildBackupJsonFilename(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `the-last-land-backup-${year}-${month}-${day}.json`;
}

export function parseAndValidateSaveJson(rawJson: string): LoadedSaveResult | null {
  try {
    const clean = rawJson.trim();
    if (!clean) return null;
    const parsedRaw = JSON.parse(clean) as unknown;
    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return null;
    }

    const candidate = (
      'state' in parsedRaw &&
      parsedRaw.state &&
      typeof parsedRaw.state === 'object' &&
      !Array.isArray(parsedRaw.state)
        ? parsedRaw.state
        : parsedRaw
    ) as Partial<GameState>;

    if (
      !Array.isArray(candidate.plots) ||
      candidate.plots.length !== TOTAL_PLOTS ||
      !candidate.inventory ||
      typeof candidate.inventory !== 'object' ||
      Array.isArray(candidate.inventory) ||
      typeof candidate.inventory.caps !== 'number' ||
      typeof candidate.level !== 'number' ||
      !Number.isFinite(candidate.level) ||
      candidate.level < 1
    ) {
      return null;
    }

    return migrateAndReconcileGameState(candidate);
  } catch {
    return null;
  }
}

export function decodeSaveFromBase64(code: string): LoadedSaveResult | null {
  try {
    const clean = code.trim();
    if (!clean) return null;
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const jsonStr = new TextDecoder().decode(bytes);
    return parseAndValidateSaveJson(jsonStr);
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSavedGameState(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  }
  return `${secs}s`;
}
