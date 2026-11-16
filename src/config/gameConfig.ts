import type {
  ArtifactId,
  BuildingId,
  CropId,
  ItemId,
  LeaderId,
  Rarity,
  RecipeId,
  SurvivalTipId,
  SurvivorClass,
  TradeOrder,
  ZoneId,
} from '../types/game';

export const GAME_VERSION = 2;
export const SAVE_STORAGE_KEY = 'the_last_land_save_v1';

export const GRID_SIZE = 4; // 4x4 = 16 plots
export const TOTAL_PLOTS = GRID_SIZE * GRID_SIZE;

export const SURVIVOR_PORTRAITS: Record<SurvivorClass, string> = {
  engineer: '/src/assets/images/survivor_engineer_1794824613370.jpg',
  farmer: '/src/assets/images/survivor_farmer_1794824612982.jpg',
  explorer: '/src/assets/images/survivor_explorer_1794824615558.jpg',
};

export const LEADER_PORTRAITS: Record<LeaderId, string> = {
  common_survivor: '/src/assets/images/leader_common_survivor_1794827826757.jpg',
  desert_nomad: '/src/assets/images/leader_desert_nomad_1794827826880.jpg',
  botanical_mutant: '/src/assets/images/leader_botanical_mutant_1794827827801.jpg',
  scrap_cyborg: '/src/assets/images/leader_scrap_cyborg_1794827827414.jpg',
};

export const TITLE_BACKDROP_IMAGE =
  '/src/assets/images/wasteland_oasis_backdrop_1794824612580.jpg';

export interface ItemMeta {
  id: ItemId;
  name: string;
  shortName: string;
  description: string;
  edibleEnergy?: number;
  storesInSilo: boolean;
  category: 'currency' | 'material' | 'crop' | 'food' | 'upgrade' | 'rare';
}

export interface CropConfig {
  id: CropId;
  name: string;
  description: string;
  energyCost: number;
  waterCost: number;
  durationSec: number;
  yields: Partial<Record<ItemId, number>>;
  xp: number;
  requiredLevel: number;
}

export interface BuildingConfig {
  id: BuildingId;
  name: string;
  shortDesc: string;
  role: 'farming' | 'generator' | 'crafting' | 'housing';
  requiredLevel: number;
  cost: Partial<Record<ItemId, number>>;
  buildXp: number;
  generatorIntervalSec?: number;
  generatorOutput?: Partial<Record<ItemId, number>>;
  generatorMaxStored?: number;
  shelterCapacityBonus?: number;
  energyBonus?: number;
}

export interface RecipeConfig {
  id: RecipeId;
  name: string;
  buildingId: 'furnace' | 'workbench';
  description: string;
  inputs: Partial<Record<ItemId, number>>;
  outputs: Partial<Record<ItemId, number>>;
  durationSec: number;
  energyCost: number;
  xp: number;
  requiredLevel: number;
}

export interface SurvivorClassConfig {
  id: SurvivorClass;
  label: string;
  bonusLabel: string;
  description: string;
  speedBonusBuildings: BuildingId[];
  expeditionClassBonus: number;
  recruitCostCaps: number;
  recruitCostBread: number;
}

export interface ExpeditionZoneConfig {
  id: ZoneId;
  name: string;
  subtitle: string;
  zoneRarity: Rarity;
  artifactChance: number;
  durationSec: number;
  energyCost: number;
  requiredLevel: number;
  guaranteedRewards: Partial<Record<ItemId, number>>;
  blueprintChance: number;
  bonusScrapMax: number;
  xp: number;
}

export interface ArtifactConfig {
  id: ArtifactId;
  name: string;
  eraTag: string;
  rarity: 'rare' | 'epic';
  requiredFragments: number;
  bonusLabel: string;
  description: string;
  globalSpeedBonusPct?: number;
  cropSpeedBonusPct?: number;
  extraHarvestChance?: number;
  waterBonusPct?: number;
  expeditionSpeedBonusPct?: number;
  artifactFindBonusPct?: number;
  capsRewardBonusPct?: number;
  xpBonusPct?: number;
  maxEnergyBonus?: number;
}

export interface OrderTemplate extends Omit<TradeOrder, 'id' | 'cooldownUntil'> {
  minLevel: number;
}

export interface SurvivalTipConfig {
  id: SurvivalTipId;
  title: string;
  body: string;
}

export interface LeaderConfig {
  id: LeaderId;
  rarity: Rarity;
  name: string;
  speciesTag: string;
  subtitle: string;
  visualDesc: string;
  bonusesSummary: string[];
  accentColor: 'amber' | 'sky' | 'emerald' | 'orange';
  xpMultiplier: number;
  startingCapsBonus: number;
  waterMultiplier: number;
  expeditionMultiplier: number;
  cropSpeedBonus: number;
  extraHarvestChance: number;
  scrapMultiplier: number;
  buildCostMultiplier: number;
}

export interface RarityMeta {
  id: Rarity;
  label: string;
  landTitle: string;
  landLabel: string;
  landDesc: string;
  charTitle: string;
  charLabel: string;
  charDesc: string;
  speedBonusPct: number;
  doubleDropChance: number;
  guaranteedExtraItem: number;
  energyDiscount: number;
}

export interface CharacterRarityBonusConfig {
  workSpeedBonus: number;
  expeditionSpeedBonus: number;
  ingredientSaveChance: number;
  guaranteedExtraOutput: number;
  trainCostCapsMult: number;
  trainCostBreadMult: number;
}

/**
 * Single centralized balance & progression configuration for The Last Land.
 * Adjust economy, Silo capacity, queues, rarities, timers, and rewards in one place.
 */
export const GAME_BALANCE = {
  economy: {
    baseMaxEnergy: 30,
    energyPerLevel: 4,
    energyRegenMs: 12000, // +1 Energy every 12s
    startingGems: 15,
    levelUpBonusCaps: 15,
    levelUpBonusGems: 3,
    rubbleClearEnergyCost: 2,
    rubbleClearRewardScrap: 5,
    rubbleClearRewardCaps: 5,
    rubbleClearXp: 10,
    speedupCostCapsPer10s: 4,
    orderRefreshCostCaps: 5,
    orderDiscardCooldownMs: 30000, // 30s cooldown on discarded order card
    maxOrderCards: 4,
    maxCraftQueueSlots: 3,
    waterConsumeCost: 2,
    waterConsumeEnergyGain: 4,
    emergencyScavengeCooldownMs: 20000,
    emergencyScavengeRewards: {
      scrap: 4,
      water: 2,
      caps: 3,
      lowEnergyBonus: 4, // granted when energy < 5
    },
    silo: {
      baseCapacity: 55,
      capacityPerLevel: 25,
      maxLevel: 6,
      xpPerUpgrade: 35,
    },
    airship: {
      flightDurationMs: 32000, // 32s flight round-trip
      xpReward: 55,
      capsRewardBase: 48,
      launchGems: 2,
    },
    buildingUpgrade: {
      maxLevel: 3,
      speedBonusPerLevel: 0.2, // +20% production speed per level above 1
      energyBonusPerLevel: 2, // +2 max energy per level on energy-boosting buildings
      storageBonusPerLevel: 1, // +1 stored cycle per level on generators
      xpPerUpgrade: 30,
    },
    survivorTraining: {
      maxLevel: 5,
      speedBonusPerLevel: 0.08,
      expeditionBonusPerLevel: 0.06,
      baseCapsCost: 25,
      baseBreadCost: 1,
      maxStars: 5,
      starSpeedBonusPerStar: 0.12, // +12% permanent work efficiency per star above 1★
      starExpeditionBonusPerStar: 0.06,
      starUpgradeCosts: {
        1: { caps: 35, blueprint: 1 }, // 1★ -> 2★
        2: { caps: 60, blueprint: 1 }, // 2★ -> 3★ (promotes Common -> Rare)
        3: { caps: 95, blueprint: 2 }, // 3★ -> 4★
        4: { caps: 140, blueprint: 2 }, // 4★ -> 5★ (promotes Rare -> Epic)
      } as Record<number, { caps: number; blueprint: number }>,
    },
    roadsidePrices: {
      caps: 1,
      scrap: 1.5,
      water: 1.5, // 10 Águas = +15 Caps
      wheat: 1.5,
      corn: 1.6,
      tomato: 2,
      cactus: 2,
      bread: 4,
      cloth: 4,
      mechParts: 5,
      bolts: 6,
      metalPlates: 6,
      blueprint: 15,
      solarCell: 18,
    } as Record<ItemId, number>,
    dynamicEvents: {
      minIntervalMs: 120000,
      maxIntervalMs: 240000,
      durationMs: 45000,
      sandstormEnergySlowFactor: 0.65,
      sandstormDepositCount: 3,
      sandstormDepositScrap: 4,
      sandstormDepositCaps: 4,
    },
    xpThresholds: {
      1: 100,
      2: 220,
      3: 380,
      4: 580,
      5: 850,
    } as Record<number, number>,
  },

  rarities: {
    meta: {
      common: {
        id: 'common',
        label: 'SIMPLES',
        landTitle: 'Terra Simples',
        landLabel: 'Simples',
        landDesc: 'Solo fértil padrão (1.0x velocidade e colheita).',
        charTitle: 'Simples',
        charLabel: 'Simples',
        charDesc: 'Bônus base (+15% vel.) e treino econômico.',
        speedBonusPct: 0,
        doubleDropChance: 0,
        guaranteedExtraItem: 0,
        energyDiscount: 0,
      },
      rare: {
        id: 'rare',
        label: 'RARO',
        landTitle: 'Terra Rara',
        landLabel: 'Rara',
        landDesc: 'Solo mineral safira: +25% velocidade e +15% chance de drop duplo.',
        charTitle: 'Raro',
        charLabel: 'Raro',
        charDesc: 'Bônus forte (+35% vel.) e +15% chance de economizar insumos.',
        speedBonusPct: 25,
        doubleDropChance: 0.15,
        guaranteedExtraItem: 0,
        energyDiscount: 0,
      },
      epic: {
        id: 'epic',
        label: 'ÉPICO',
        landTitle: 'Terra Épica',
        landLabel: 'Épica',
        landDesc: 'Solo rúnico dourado: +50% velocidade, +1 item extra garantido e -1⚡ de custo.',
        charTitle: 'Épico',
        charLabel: 'Épico',
        charDesc: 'Bônus máximo (+60% vel.), +1 produção extra garantida e habilidade dupla.',
        speedBonusPct: 50,
        doubleDropChance: 0,
        guaranteedExtraItem: 1,
        energyDiscount: 1,
      },
    } as Record<Rarity, RarityMeta>,
    landUpgradeCost: {
      common: { caps: 65, bolts: 2, blueprint: 1 } as Partial<Record<ItemId, number>>,
      rare: { caps: 135, metalPlates: 3, blueprint: 2, solarCell: 1 } as Partial<
        Record<ItemId, number>
      >,
    },
    landUpgradeXp: {
      common: 45,
      rare: 95,
    },
    characterBonus: {
      common: {
        workSpeedBonus: 0.15,
        expeditionSpeedBonus: 0.12,
        ingredientSaveChance: 0,
        guaranteedExtraOutput: 0,
        trainCostCapsMult: 0.85,
        trainCostBreadMult: 1,
      },
      rare: {
        workSpeedBonus: 0.35,
        expeditionSpeedBonus: 0.25,
        ingredientSaveChance: 0.15,
        guaranteedExtraOutput: 0,
        trainCostCapsMult: 1.25,
        trainCostBreadMult: 1.5,
      },
      epic: {
        workSpeedBonus: 0.6,
        expeditionSpeedBonus: 0.4,
        ingredientSaveChance: 0.25,
        guaranteedExtraOutput: 1,
        trainCostCapsMult: 1.75,
        trainCostBreadMult: 2,
      },
    } as Record<Rarity, CharacterRarityBonusConfig>,
    radioRecruit: {
      capsCost: 60,
      blueprintCost: 1,
      odds: {
        common: 0.6,
        rare: 0.3,
        epic: 0.1,
      },
    },
    initialRubbleRarities: {
      rareCount: 3,
      epicCount: 1,
    },
  },

  items: {
    caps: {
      id: 'caps',
      name: 'Caps',
      shortName: 'Caps',
      description: 'Moeda padrão de troca entre os assentamentos do deserto.',
      storesInSilo: false,
      category: 'currency',
    },
    scrap: {
      id: 'scrap',
      name: 'Sucata',
      shortName: 'Sucata',
      description: 'Metal reciclado de ruínas e entulhos. Essencial para construir.',
      storesInSilo: true,
      category: 'material',
    },
    water: {
      id: 'water',
      name: 'Água Pura',
      shortName: 'Água',
      description: 'Recurso vital coletado do orvalho e de cactos filtrados.',
      storesInSilo: true,
      category: 'material',
    },
    wheat: {
      id: 'wheat',
      name: 'Trigo Mutante',
      shortName: 'Trigo',
      description: 'Grão resistente ao sol. Base para assar Pão na Padaria.',
      storesInSilo: true,
      category: 'crop',
    },
    corn: {
      id: 'corn',
      name: 'Milho Dourado',
      shortName: 'Milho',
      description: 'Espiga suculenta e versátil para pedidos do Quadro e Nave de Carga.',
      storesInSilo: true,
      category: 'crop',
    },
    tomato: {
      id: 'tomato',
      name: 'Tomate Hidropônico',
      shortName: 'Tomate',
      description: 'Fruto nutritivo que abastece a base e repõe Energia rapidamente.',
      edibleEnergy: 5,
      storesInSilo: true,
      category: 'food',
    },
    cactus: {
      id: 'cactus',
      name: "Cacto d'Água",
      shortName: 'Cacto',
      description: 'Polpa rica em umidade usada para extrair Água e fibras.',
      storesInSilo: true,
      category: 'crop',
    },
    bread: {
      id: 'bread',
      name: 'Pão de Sobrevivência',
      shortName: 'Pão',
      description: 'Assado na Padaria. Nutritivo (+10⚡) e muito requisitado em pedidos.',
      edibleEnergy: 10,
      storesInSilo: true,
      category: 'food',
    },
    cloth: {
      id: 'cloth',
      name: 'Tecido Reforçado',
      shortName: 'Tecido',
      description: 'Lona trançada na Oficina a partir de fibras de Cacto e Sucata.',
      storesInSilo: true,
      category: 'material',
    },
    mechParts: {
      id: 'mechParts',
      name: 'Engrenagens',
      shortName: 'Engren.',
      description: 'Peças mecânicas forjadas na Oficina. Usadas em obras e upgrades do Silo.',
      storesInSilo: true,
      category: 'upgrade',
    },
    bolts: {
      id: 'bolts',
      name: 'Parafusos',
      shortName: 'Parafusos',
      description: 'Fixadores reforçados trazidos pela Nave de Carga para expandir o Silo e solo.',
      storesInSilo: true,
      category: 'upgrade',
    },
    metalPlates: {
      id: 'metalPlates',
      name: 'Placas de Metal',
      shortName: 'Placas',
      description: 'Chapas de aço trazidas pela Nave de Carga para ampliar o Armazém e solo.',
      storesInSilo: true,
      category: 'upgrade',
    },
    blueprint: {
      id: 'blueprint',
      name: 'Projeto Antigo',
      shortName: 'Projeto',
      description: 'Diagrama técnico raro encontrado em expedições e usado no Rádio ou evolução de solo.',
      storesInSilo: true,
      category: 'rare',
    },
    solarCell: {
      id: 'solarCell',
      name: 'Célula Solar',
      shortName: 'Célula',
      description: 'Componente fotovoltaico de alta eficiência para Estufas, solo Épico e comércio.',
      storesInSilo: true,
      category: 'rare',
    },
  } as Record<ItemId, ItemMeta>,

  crops: {
    wheat: {
      id: 'wheat',
      name: 'Trigo Mutante',
      description: 'Cresce rápido sob o sol. Base para fazer Pão na Padaria.',
      energyCost: 2,
      waterCost: 1,
      durationSec: 15,
      yields: { wheat: 3 },
      xp: 12,
      requiredLevel: 1,
    },
    corn: {
      id: 'corn',
      name: 'Milho Dourado',
      description: 'Safra farta muito pedida por moradores e pela Nave de Carga.',
      energyCost: 2,
      waterCost: 1,
      durationSec: 20,
      yields: { corn: 3 },
      xp: 15,
      requiredLevel: 1,
    },
    tomato: {
      id: 'tomato',
      name: 'Tomate Hidropônico',
      description: 'Cultivo nutritivo que abastece o estoque de comida da base.',
      energyCost: 3,
      waterCost: 2,
      durationSec: 24,
      yields: { tomato: 3 },
      xp: 18,
      requiredLevel: 1,
    },
    cactus: {
      id: 'cactus',
      name: "Cacto d'Água",
      description: 'Não consome água para plantar e rende água + fibras para Tecido.',
      energyCost: 2,
      waterCost: 0,
      durationSec: 18,
      yields: { water: 2, cactus: 2 },
      xp: 14,
      requiredLevel: 1,
    },
  } as Record<CropId, CropConfig>,

  buildings: {
    farm_plot: {
      id: 'farm_plot',
      name: 'Lote Agrícola',
      shortDesc: 'Canteiro irrigado para plantar Trigo, Milho, Tomate e Cacto.',
      role: 'farming',
      requiredLevel: 1,
      cost: { caps: 15, scrap: 5 },
      buildXp: 15,
    },
    dew_collector: {
      id: 'dew_collector',
      name: 'Coletor de Orvalho',
      shortDesc: 'Condensa a umidade do ar e gera +2 Água periodicamente.',
      role: 'generator',
      requiredLevel: 1,
      cost: { caps: 20, scrap: 10 },
      buildXp: 20,
      generatorIntervalSec: 18,
      generatorOutput: { water: 2 },
      generatorMaxStored: 4,
    },
    furnace: {
      id: 'furnace',
      name: 'Padaria & Forno',
      shortDesc: 'Fábrica com 3 slots de fila para assar Pão e Pão Temperado.',
      role: 'crafting',
      requiredLevel: 1,
      cost: { caps: 25, scrap: 12 },
      buildXp: 22,
    },
    workbench: {
      id: 'workbench',
      name: 'Oficina Mecânica',
      shortDesc: 'Fábrica com 3 slots de fila para Engrenagens, Tecido, Água e Células.',
      role: 'crafting',
      requiredLevel: 1,
      cost: { caps: 30, scrap: 14 },
      buildXp: 25,
    },
    shelter: {
      id: 'shelter',
      name: 'Abrigo Reforçado',
      shortDesc: 'Aumenta em +2 o limite de sobreviventes na base.',
      role: 'housing',
      requiredLevel: 1,
      cost: { caps: 35, scrap: 18 },
      buildXp: 28,
      shelterCapacityBonus: 2,
    },
    windmill: {
      id: 'windmill',
      name: 'Moinho de Vento',
      shortDesc: 'Torre eólica que recupera +2 Sucata e +10 Caps por ciclo (+5 Energia máx.).',
      role: 'generator',
      requiredLevel: 2,
      cost: { caps: 55, scrap: 20, mechParts: 2 },
      buildXp: 40,
      generatorIntervalSec: 22,
      generatorOutput: { scrap: 2, caps: 10 },
      generatorMaxStored: 4,
      energyBonus: 5,
    },
    purifier: {
      id: 'purifier',
      name: 'Purificador Solar',
      shortDesc: 'Produz +4 Água Pura por ciclo e amplia Energia máxima (+6).',
      role: 'generator',
      requiredLevel: 3,
      cost: { caps: 85, scrap: 26, mechParts: 4, blueprint: 1 },
      buildXp: 60,
      generatorIntervalSec: 16,
      generatorOutput: { water: 4 },
      generatorMaxStored: 5,
      energyBonus: 6,
    },
    biodome: {
      id: 'biodome',
      name: 'Estufa Oásis',
      shortDesc: 'Cúpula verde que acelera cultivos em 20%, gera Tomates e amplia Energia (+8).',
      role: 'generator',
      requiredLevel: 5,
      cost: { caps: 140, scrap: 40, mechParts: 6, solarCell: 2, blueprint: 2 },
      buildXp: 100,
      generatorIntervalSec: 20,
      generatorOutput: { tomato: 3, water: 2 },
      generatorMaxStored: 4,
      energyBonus: 8,
    },
  } as Record<BuildingId, BuildingConfig>,

  recipes: {
    bake_bread: {
      id: 'bake_bread',
      name: 'Pão de Sobrevivência',
      buildingId: 'furnace',
      description: 'Assa 2 Pães quentinhos usando Trigo Mutante e Água.',
      inputs: { wheat: 2, water: 1 },
      outputs: { bread: 2 },
      durationSec: 12,
      energyCost: 1,
      xp: 18,
      requiredLevel: 1,
    },
    tomato_ration: {
      id: 'tomato_ration',
      name: 'Pão Temperado',
      buildingId: 'furnace',
      description: 'Combina Trigo e Tomate para assar 4 Pães valiosos.',
      inputs: { wheat: 2, tomato: 2 },
      outputs: { bread: 4 },
      durationSec: 15,
      energyCost: 2,
      xp: 32,
      requiredLevel: 2,
    },
    craft_parts: {
      id: 'craft_parts',
      name: 'Engrenagens',
      buildingId: 'workbench',
      description: 'Forja sucata retorcida em engrenagens para máquinas e Silo.',
      inputs: { scrap: 4 },
      outputs: { mechParts: 2 },
      durationSec: 14,
      energyCost: 2,
      xp: 20,
      requiredLevel: 1,
    },
    weave_cloth: {
      id: 'weave_cloth',
      name: 'Tecido Reforçado',
      buildingId: 'workbench',
      description: 'Tece fibras de Cacto em Tecido resistente para cargas e pedidos.',
      inputs: { cactus: 2, water: 1 },
      outputs: { cloth: 2 },
      durationSec: 13,
      energyCost: 1,
      xp: 19,
      requiredLevel: 1,
    },
    extract_water: {
      id: 'extract_water',
      name: 'Prensa de Cacto',
      buildingId: 'workbench',
      description: 'Extrai 5 Águas limpas da polpa de Cactos d’Água sem gastar sucata.',
      inputs: { cactus: 2 },
      outputs: { water: 5 },
      durationSec: 10,
      energyCost: 1,
      xp: 16,
      requiredLevel: 1,
    },
    assemble_solar_cell: {
      id: 'assemble_solar_cell',
      name: 'Célula Solar',
      buildingId: 'workbench',
      description: 'Monta células fotovoltaicas para Estufas Oásis e encomendas de alto valor.',
      inputs: { mechParts: 2, scrap: 3 },
      outputs: { solarCell: 1 },
      durationSec: 20,
      energyCost: 3,
      xp: 38,
      requiredLevel: 3,
    },
  } as Record<RecipeId, RecipeConfig>,

  survivorClasses: {
    engineer: {
      id: 'engineer',
      label: 'Engenheiro',
      bonusLabel: 'Oficina, Padaria & Moinho',
      description: 'Especialista em mecânica. Acelera oficinas, padarias, moinhos e coleta mais sucata.',
      speedBonusBuildings: ['workbench', 'furnace', 'windmill', 'purifier'],
      expeditionClassBonus: 0.05,
      recruitCostCaps: 65,
      recruitCostBread: 3,
    },
    farmer: {
      id: 'farmer',
      label: 'Agricultor',
      bonusLabel: 'Hortas, Coletores & Estufas',
      description: 'Mestre em solo recuperado. Acelera lotes agrícolas, coletores e amplia colheitas.',
      speedBonusBuildings: ['farm_plot', 'dew_collector', 'biodome'],
      expeditionClassBonus: 0,
      recruitCostCaps: 60,
      recruitCostBread: 3,
    },
    explorer: {
      id: 'explorer',
      label: 'Explorador',
      bonusLabel: 'Ruínas & Expedições',
      description: 'Batedor das dunas. Expedições muito mais rápidas e maior chance de Projetos Antigos.',
      speedBonusBuildings: ['dew_collector', 'windmill'],
      expeditionClassBonus: 0.25,
      recruitCostCaps: 70,
      recruitCostBread: 4,
    },
  } as Record<SurvivorClass, SurvivorClassConfig>,

  expeditionZones: {
    gas_station: {
      id: 'gas_station',
      name: 'Posto Soterrado',
      subtitle: 'Carcaças enferrujadas na rodovia antiga. Rende sucata e parafusos.',
      zoneRarity: 'common',
      artifactChance: 0,
      durationSec: 18,
      energyCost: 3,
      requiredLevel: 1,
      guaranteedRewards: { scrap: 5, caps: 14, bolts: 1 },
      blueprintChance: 0.22,
      bonusScrapMax: 4,
      xp: 22,
    },
    ruined_market: {
      id: 'ruined_market',
      name: 'Mercado em Ruínas',
      subtitle: 'Expedição Rara: saqueie milho, trigo, placas metálicas e relíquias antigas.',
      zoneRarity: 'rare',
      artifactChance: 0.42,
      durationSec: 30,
      energyCost: 5,
      requiredLevel: 1,
      guaranteedRewards: { wheat: 2, corn: 2, caps: 24, metalPlates: 1 },
      blueprintChance: 0.45,
      bonusScrapMax: 5,
      xp: 35,
    },
    solar_plant: {
      id: 'solar_plant',
      name: 'Usina Solar Antiga',
      subtitle: 'Expedição Épica: complexo de alta tecnologia com engrenagens e artefatos raros.',
      zoneRarity: 'epic',
      artifactChance: 0.78,
      durationSec: 45,
      energyCost: 7,
      requiredLevel: 2,
      guaranteedRewards: { mechParts: 3, caps: 40, scrap: 6, bolts: 1 },
      blueprintChance: 0.85,
      bonusScrapMax: 6,
      xp: 58,
    },
  } as Record<ZoneId, ExpeditionZoneConfig>,

  artifacts: {
    chrono_dynamo: {
      id: 'chrono_dynamo',
      name: 'Crono-Dínamo',
      eraTag: 'Era Industrial · Relíquia',
      rarity: 'rare',
      requiredFragments: 2,
      bonusLabel: '-10% Tempo Fabricação (+10% Efic.)',
      description:
        'Regulador de pulso antigo que reduz em 10% o tempo de fabricação e acelera toda a base.',
      globalSpeedBonusPct: 10,
    },
    hydro_prism: {
      id: 'hydro_prism',
      name: 'Prisma Hidrológico',
      eraTag: 'Laboratório Oásis · Relíquia',
      rarity: 'rare',
      requiredFragments: 2,
      bonusLabel: '+15% Produção de Água',
      description:
        'Cristal condensador que amplifica a obtenção de Água Pura em coletores, cactos, prensas e coletas.',
      waterBonusPct: 15,
    },
    solar_compass: {
      id: 'solar_compass',
      name: 'Bússola Solar',
      eraTag: 'Cartografia Antiga · Relíquia',
      rarity: 'rare',
      requiredFragments: 2,
      bonusLabel: '-15% Expedição · +8% Artefato',
      description:
        'Navegador fotônico que reduz o tempo das expedições e localiza mais fragmentos de relíquias.',
      expeditionSpeedBonusPct: 15,
      artifactFindBonusPct: 8,
    },
    trade_ledger: {
      id: 'trade_ledger',
      name: 'Livro-Razão da Caravana',
      eraTag: 'Guilda Mercante · Relíquia',
      rarity: 'rare',
      requiredFragments: 2,
      bonusLabel: '+15% Caps (Pedidos & Nave)',
      description:
        'Registros comerciais pré-colapso que aumentam as recompensas em Caps do Mural e da Nave de Carga.',
      capsRewardBonusPct: 15,
    },
    seed_vault: {
      id: 'seed_vault',
      name: 'Cápsula Genética Verde',
      eraTag: 'Bunker Botânico · Relíquia',
      rarity: 'epic',
      requiredFragments: 3,
      bonusLabel: '+12% Plantio · +10% Colheita Extra',
      description:
        'Banco de sementes criogênicas que acelera os cultivos agrícolas e concede chance de safra extra.',
      cropSpeedBonusPct: 12,
      extraHarvestChance: 0.1,
    },
    oasis_heart: {
      id: 'oasis_heart',
      name: 'Coração do Oásis',
      eraTag: 'Núcleo Primordial · Relíquia',
      rarity: 'epic',
      requiredFragments: 3,
      bonusLabel: '+8% Eficiência · +5⚡ Máx. · +10% XP',
      description:
        'Relíquia suprema do Velho Mundo. Eleva o teto de Energia, a eficiência global e todo o XP ganho.',
      globalSpeedBonusPct: 8,
      maxEnergyBonus: 5,
      xpBonusPct: 10,
    },
  } as Record<ArtifactId, ArtifactConfig>,

  shop: {
    dailyGift: {
      cooldownMs: 300000, // 5 minutes
      caps: 25,
      energy: 5,
      materialPool: ['scrap', 'water', 'bolts', 'metalPlates', 'mechParts', 'bread'] as ItemId[],
    },
    standardCapsule: {
      capsCost: 80,
      odds: { common: 0.7, rare: 0.25, epic: 0.05 },
    },
    eliteCapsule: {
      gemsCost: 12,
      odds: { rare: 0.75, epic: 0.25 },
    },
    builderChest: {
      capsCost: 60,
      count: 3,
      pool: ['bolts', 'metalPlates', 'mechParts'] as ItemId[],
    },
    energyTonic: {
      capsCost: 35,
      gemsCost: 3,
      energyGain: 20,
    },
    superFertilizer: {
      capsCost: 40,
    },
    materialPacks: {
      bolts: { itemId: 'bolts' as ItemId, amount: 3, capsCost: 55 },
      metalPlates: { itemId: 'metalPlates' as ItemId, amount: 3, capsCost: 60 },
      mechParts: { itemId: 'mechParts' as ItemId, amount: 2, capsCost: 45 },
    },
    rareLandCore: {
      capsCost: 150,
      gemsCost: 10,
      xp: 45,
    },
    epicLandEssence: {
      gemsCost: 25,
      xp: 95,
    },
    exchanges: {
      scrapToCaps: { scrapCost: 20, rewardCaps: 45 },
      waterToCaps: { waterCost: 12, rewardCaps: 32 },
      cropsToCaps: { wheatCost: 8, cornCost: 8, rewardCaps: 50 },
      capsToGems: { capsCost: 120, rewardGems: 5 },
      gemsToCaps: { gemsCost: 5, rewardCaps: 100 },
    },
  },

  orders: [
    {
      minLevel: 1,
      merchantName: 'Mercador Rael',
      merchantRole: 'Caravana do Leste',
      title: 'Suprimentos para a Rota',
      requirements: { bread: 2, water: 2 },
      rewardCaps: 42,
      rewardXp: 35,
    },
    {
      minLevel: 1,
      merchantName: 'Médica Vera',
      merchantRole: 'Posto Médico Nômade',
      title: 'Hidratação de Emergência',
      requirements: { water: 3, tomato: 2 },
      rewardCaps: 38,
      rewardXp: 32,
    },
    {
      minLevel: 1,
      merchantName: 'Cozinheiro Breno',
      merchantRole: 'Vila do Oásis',
      title: 'Festa da Colheita',
      requirements: { corn: 3, wheat: 2 },
      rewardCaps: 36,
      rewardXp: 30,
    },
    {
      minLevel: 1,
      merchantName: 'Costureira Lila',
      merchantRole: 'Tenda das Dunas',
      title: 'Toldos contra o Sol',
      requirements: { cloth: 2, cactus: 2 },
      rewardCaps: 46,
      rewardXp: 38,
      rewardGems: 1,
      bonusItem: { itemId: 'bolts', amount: 1 },
    },
    {
      minLevel: 1,
      merchantName: 'Mecânico Ferro',
      merchantRole: 'Oficina Rodoviária',
      title: 'Reparo de Gerador',
      requirements: { mechParts: 2, scrap: 4 },
      rewardCaps: 48,
      rewardXp: 40,
      rewardGems: 1,
      bonusItem: { itemId: 'metalPlates', amount: 1 },
    },
    {
      minLevel: 1,
      merchantName: 'Fazendeira Mara',
      merchantRole: 'Vale Verdejante',
      title: 'Troca de Sementes',
      requirements: { wheat: 3, corn: 2 },
      rewardCaps: 34,
      rewardXp: 28,
    },
    {
      minLevel: 2,
      merchantName: 'Comandante Jonas',
      merchantRole: 'Posto Avançado',
      title: 'Ração da Patrulha',
      requirements: { bread: 3, tomato: 2, cloth: 1 },
      rewardCaps: 68,
      rewardXp: 54,
      rewardGems: 1,
      bonusItem: { itemId: 'bolts', amount: 1 },
    },
    {
      minLevel: 3,
      merchantName: 'Engenheira Lyra',
      merchantRole: 'Torre de Rádio',
      title: 'Rede Solar do Oásis',
      requirements: { solarCell: 1, mechParts: 2 },
      rewardCaps: 98,
      rewardXp: 78,
      rewardGems: 2,
      bonusItem: { itemId: 'blueprint', amount: 1 },
    },
  ] as OrderTemplate[],

  survivalTips: {
    first_rubble_cleared: {
      id: 'first_rubble_cleared',
      title: 'Terreno Recuperado!',
      body: 'Limpar entulhos rende Sucata e pode revelar Terras Raras ou Épicas escondidas! Você também pode fertilizar o solo no menu do lote.',
    },
    first_harvest: {
      id: 'first_harvest',
      title: 'Primeira Colheita Concluída!',
      body: 'Todos os produtos vão para o Armazém/Silo. Use Trigo na Padaria para assar Pães e atenda pedidos no Mural 3D ou na Nave de Carga!',
    },
    first_dew_collector: {
      id: 'first_dew_collector',
      title: 'Primeiro Coletor de Orvalho!',
      body: 'Coletores condensam Água automaticamente em ciclos contínuos. Quando o ícone flutuar sobre o prédio 3D, toque nele para recolher.',
    },
    first_workshop_built: {
      id: 'first_workshop_built',
      title: 'Fábrica com Fila Pronta!',
      body: 'Padarias e Oficinas possuem 3 slots de fila automática! Aloque sobreviventes Raros ou Épicos para acelerar ainda mais e economizar insumos.',
    },
    first_order_completed: {
      id: 'first_order_completed',
      title: 'Comércio em Movimento!',
      body: 'Entregar pedidos no Quadro libera espaço no Silo e gera Caps e XP. Também envie caixas na Nave de Carga para ganhar Parafusos e Placas!',
    },
    first_expedition_started: {
      id: 'first_expedition_started',
      title: 'Primeira Expedição Enviada!',
      body: 'Suas equipes trazem sucata, peças de Silo e Projetos Antigos para chamar novos sobreviventes no Sinal de Rádio.',
    },
  } as Record<SurvivalTipId, SurvivalTipConfig>,

  leaders: {
    common_survivor: {
      id: 'common_survivor',
      rarity: 'common',
      name: 'Sobrevivente Comum',
      speciesTag: 'Clássico · Simples',
      subtitle: 'Viajante Equilibrado',
      visualDesc:
        'Viajante com roupas gastas de couro, mochila improvisada e determinação inabalável para reconstruir.',
      bonusesSummary: [
        '+10% de XP ganho em todas as ações',
        'Começa com +15 Caps extras (80 Caps iniciais)',
      ],
      accentColor: 'amber',
      xpMultiplier: 1.1,
      startingCapsBonus: 15,
      waterMultiplier: 1,
      expeditionMultiplier: 1,
      cropSpeedBonus: 0,
      extraHarvestChance: 0,
      scrapMultiplier: 1,
      buildCostMultiplier: 1,
    },
    desert_nomad: {
      id: 'desert_nomad',
      rarity: 'rare',
      name: 'Nômade do Deserto',
      speciesTag: 'Humano Adaptado',
      subtitle: 'Mestre das Dunas',
      visualDesc:
        'Traje térmico adaptado para tempestades de areia, lenço no rosto e óculos de proteção solar.',
      bonusesSummary: [
        '+25% na produção de Água (coletores, cactos e prensa)',
        '-20% no tempo das Expedições às ruínas',
      ],
      accentColor: 'sky',
      xpMultiplier: 1,
      startingCapsBonus: 0,
      waterMultiplier: 1.25,
      expeditionMultiplier: 0.8,
      cropSpeedBonus: 0,
      extraHarvestChance: 0,
      scrapMultiplier: 1,
      buildCostMultiplier: 1,
    },
    scrap_cyborg: {
      id: 'scrap_cyborg',
      rarity: 'rare',
      name: 'Ciborgue Sucateiro',
      speciesTag: 'Humano Aprimorado',
      subtitle: 'Engenheiro Cibernético',
      visualDesc:
        'Braço mecânico reforçado com sucata, visor óptico âmbar e ferramentas industriais acopladas.',
      bonusesSummary: [
        '+30% de Sucata coletada em todas as fontes',
        '-15% no custo de construções e upgrades',
      ],
      accentColor: 'orange',
      xpMultiplier: 1,
      startingCapsBonus: 0,
      waterMultiplier: 1,
      expeditionMultiplier: 1,
      cropSpeedBonus: 0,
      extraHarvestChance: 0,
      scrapMultiplier: 1.3,
      buildCostMultiplier: 0.85,
    },
    botanical_mutant: {
      id: 'botanical_mutant',
      rarity: 'epic',
      name: 'Mutante Botânico',
      speciesTag: 'Espécie Evoluída',
      subtitle: 'Guardião do Oásis',
      visualDesc:
        'Pele esverdeada com traços bioluminescentes, brotos simbióticos e afinidade suprema com o solo.',
      bonusesSummary: [
        '+30% velocidade de crescimento nas plantações',
        '35% de chance de +1 colheita extra + aura Épica',
      ],
      accentColor: 'emerald',
      xpMultiplier: 1,
      startingCapsBonus: 0,
      waterMultiplier: 1,
      expeditionMultiplier: 1,
      cropSpeedBonus: 0.3,
      extraHarvestChance: 0.35,
      scrapMultiplier: 1,
      buildCostMultiplier: 1,
    },
  } as Record<LeaderId, LeaderConfig>,
};

// Re-export convenient aliases backed by GAME_BALANCE
export const BASE_MAX_ENERGY = GAME_BALANCE.economy.baseMaxEnergy;
export const ENERGY_PER_LEVEL = GAME_BALANCE.economy.energyPerLevel;
export const ENERGY_REGEN_MS = GAME_BALANCE.economy.energyRegenMs;
export const STARTING_GEMS = GAME_BALANCE.economy.startingGems;
export const LEVEL_UP_BONUS_CAPS = GAME_BALANCE.economy.levelUpBonusCaps;
export const LEVEL_UP_BONUS_GEMS = GAME_BALANCE.economy.levelUpBonusGems;
export const RUBBLE_CLEAR_ENERGY_COST = GAME_BALANCE.economy.rubbleClearEnergyCost;
export const RUBBLE_CLEAR_REWARD_SCRAP = GAME_BALANCE.economy.rubbleClearRewardScrap;
export const RUBBLE_CLEAR_REWARD_CAPS = GAME_BALANCE.economy.rubbleClearRewardCaps;
export const RUBBLE_CLEAR_XP = GAME_BALANCE.economy.rubbleClearXp;
export const SPEEDUP_COST_CAPS_PER_10S = GAME_BALANCE.economy.speedupCostCapsPer10s;

export const ITEMS = GAME_BALANCE.items;
export const CROPS = GAME_BALANCE.crops;
export const BUILDINGS = GAME_BALANCE.buildings;
export const RECIPES = GAME_BALANCE.recipes;
export const SURVIVOR_CLASSES = GAME_BALANCE.survivorClasses;
export const EXPEDITION_ZONES = GAME_BALANCE.expeditionZones;
export const ARTIFACTS = GAME_BALANCE.artifacts;
export const SHOP_CONFIG = GAME_BALANCE.shop;
export const ORDER_POOL = GAME_BALANCE.orders;
export const SURVIVAL_TIPS = GAME_BALANCE.survivalTips;
export const LEADERS = GAME_BALANCE.leaders;
export const RARITY_META = GAME_BALANCE.rarities.meta;
export const RARITIES = GAME_BALANCE.rarities;

export const RECRUIT_NAMES: Record<SurvivorClass, string[]> = {
  engineer: [
    'Kaia Vance',
    'Milo Ferragem',
    'Sora Kael',
    'Dante Solis',
    'Tessa Engrenagem',
    'Bruno Caldeira',
    'Vesper Volt',
  ],
  farmer: [
    'Theo Verde',
    'Lina Oásis',
    'Bento Raiz',
    'Clara Broto',
    'Flora Semente',
    'Gael Colheita',
    'Iris Folha',
  ],
  explorer: [
    'Rylan Duna',
    'Nora Horizonte',
    'Kael Vulto',
    'Vega Areia',
    'Zara Miragem',
    'Orion Vento',
    'Sable Rastro',
  ],
};

export function getXpForNextLevel(level: number): number {
  return (
    GAME_BALANCE.economy.xpThresholds[level] ??
    850 + (level - 5) * 320
  );
}
