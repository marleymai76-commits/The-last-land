import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BaseGrid } from './components/BaseGrid';
import { BottomNav, type CornerActionId } from './components/BottomNav';
import { BuildingDrawer } from './components/BuildingDrawer';
import { BuildPanel } from './components/BuildPanel';
import { CargoAirshipModal } from './components/CargoAirshipModal';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { OrderBoardModal } from './components/OrderBoardModal';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { SiloModal } from './components/SiloModal';
import { SurvivalTipPopup } from './components/SurvivalTipPopup';
import { SurvivorsPanel } from './components/SurvivorsPanel';
import { TitleScreen } from './components/TitleScreen';
import { ToastOverlay } from './components/ToastOverlay';
import { TopHud } from './components/TopHud';
import {
  ARTIFACTS,
  BUILDINGS,
  CROPS,
  ENERGY_REGEN_MS,
  EXPEDITION_ZONES,
  GAME_BALANCE,
  ITEMS,
  LEADERS,
  LEVEL_UP_BONUS_CAPS,
  LEVEL_UP_BONUS_GEMS,
  RARITIES,
  RECIPES,
  RUBBLE_CLEAR_ENERGY_COST,
  RUBBLE_CLEAR_REWARD_CAPS,
  RUBBLE_CLEAR_REWARD_SCRAP,
  RUBBLE_CLEAR_XP,
  SHOP_CONFIG,
  SPEEDUP_COST_CAPS_PER_10S,
  SURVIVAL_TIPS,
  SURVIVOR_CLASSES,
} from './config/gameConfig';
import type {
  ArtifactId,
  BaseLandmarkId,
  BuildingId,
  CropId,
  FloatingFeedback,
  GameState,
  ItemId,
  LeaderId,
  OfflineSummary,
  QueuedCraftSlot,
  Rarity,
  RecipeId,
  ScreenFloatingFeedback,
  ScreenMode,
  SurvivalTipId,
  SurvivorState,
  ToastMessage,
  ZoneId,
} from './types/game';
import { sfx } from './utils/audio';
import {
  addItems,
  advancePlotCraftQueue,
  applyLeaderScrapBonus,
  applyLeaderWaterBonus,
  applyLeaderXpBonus,
  applyMuseumCapsBonus,
  applyXpAndLevelUps,
  canFitInSilo,
  canReplacePlotWithAdvancedBuilding,
  clearSavedGameState,
  computeFoodTotal,
  computeMaxEnergy,
  computeSurvivorCapacity,
  createDynamicEvent,
  createInitialGameState,
  createInitialMuseumArtifacts,
  decodeSaveFromBase64,
  generateCargoAirship,
  generateTradeOrder,
  getBuildingEvolutionCost,
  getBuildingSpeedMultiplier,
  getBuildingUpgradeCost,
  getEffectiveBuildCost,
  getEffectivePlotEnergyCost,
  getExpeditionArtifactChance,
  getGeneratorMaxStored,
  getLandUpgradeCost,
  getMuseumBonuses,
  getNextRarity,
  getPlotCraftQueue,
  getPlotLevel,
  getPlotRarity,
  getRoadsideSellValue,
  getSiloCapacity,
  getSiloUpgradeCost,
  getSiloUsed,
  getSurvivorExpeditionMultiplier,
  getSurvivorRarity,
  getSurvivorStars,
  getSurvivorStarUpgradeCost,
  getSurvivorTrainingCost,
  hasEnoughItems,
  isAdvancedBuilding,
  loadSavedGameState,
  parseAndValidateSaveJson,
  rollExpeditionArtifact,
  rollNextEventDelayMs,
  rollRadioRecruit,
  rollShopCapsuleSurvivor,
  saveGameState,
  spendEnergy,
  subtractItems,
} from './utils/stateHelpers';

type OverlayModalId = BaseLandmarkId | 'build' | 'survivors' | 'shop';

export default function App() {
  const initialLoaded = useMemo(() => loadSavedGameState(), []);
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(() =>
    Boolean(initialLoaded?.state.characterSelected)
  );
  const [gameState, setGameState] = useState<GameState>(
    () => initialLoaded?.state ?? createInitialGameState()
  );
  const [pendingOfflineSummary, setPendingOfflineSummary] = useState<OfflineSummary | null>(
    () => initialLoaded?.offlineSummary ?? null
  );
  const [screen, setScreen] = useState<ScreenMode>('TITLE_MENU');
  const [overlayModal, setOverlayModal] = useState<OverlayModalId | null>(null);
  const [questSection, setQuestSection] = useState<'orders' | 'expeditions' | 'museum'>('orders');
  const [selectedPlotIndex, setSelectedPlotIndex] = useState<number | null>(null);
  const [inspectEmptyFarmPlot, setInspectEmptyFarmPlot] = useState<number | null>(null);
  const [pendingBuildId, setPendingBuildId] = useState<BuildingId | null>(null);
  const [buildTargetPlot, setBuildTargetPlot] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const [floatingPopups, setFloatingPopups] = useState<FloatingFeedback[]>([]);
  const [screenPopups, setScreenPopups] = useState<ScreenFloatingFeedback[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [tipQueue, setTipQueue] = useState<SurvivalTipId[]>([]);
  const [energyFlash, setEnergyFlash] = useState<string | null>(null);

  const seqRef = useRef(1);
  const seenTipsRef = useRef<Set<SurvivalTipId>>(new Set(gameState.seenTips));
  const prevLevelRef = useRef<number>(gameState.level);
  const prevEventIdRef = useRef<string | null>(gameState.activeEvent?.id ?? null);
  const prevAirshipStatusRef = useRef(gameState.cargoAirship.status);
  const lastTickAtRef = useRef<number>(Date.now());
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 320, y: 240 });

  // Sync audio mute state
  useEffect(() => {
    sfx.setMuted(gameState.muted);
  }, [gameState.muted]);

  // Auto-save whenever gameState updates after leader selection
  useEffect(() => {
    if (gameState.characterSelected) {
      saveGameState({ ...gameState, lastSavedAt: Date.now() });
    }
  }, [gameState]);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast_${Date.now()}_${seqRef.current++}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const pushFloat = useCallback(
    (plotIndex: number, text: string, tone: FloatingFeedback['tone'] = 'amber', offsetY = 0) => {
      const id = `pop_${Date.now()}_${seqRef.current++}`;
      setFloatingPopups((prev) => [...prev, { id, plotIndex, text, tone, offsetY }]);
      window.setTimeout(() => {
        setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1350);
    },
    []
  );

  const pushMultiFloat = useCallback(
    (
      plotIndex: number,
      entries: Array<{ text: string; tone: FloatingFeedback['tone'] }>
    ) => {
      entries.forEach((entry, i) => {
        pushFloat(plotIndex, entry.text, entry.tone, i * 24);
      });
    },
    [pushFloat]
  );

  const pushScreenFloat = useCallback(
    (
      text: string,
      tone: ScreenFloatingFeedback['tone'] = 'amber',
      coords?: { x: number; y: number }
    ) => {
      const pt = coords ?? lastPointerRef.current;
      const x = Math.min(window.innerWidth - 80, Math.max(80, pt.x));
      const y = Math.min(window.innerHeight - 80, Math.max(70, pt.y - 12));
      const id = `spop_${Date.now()}_${seqRef.current++}`;
      setScreenPopups((prev) => [...prev.slice(-6), { id, x, y, text, tone }]);
      window.setTimeout(() => {
        setScreenPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1350);
    },
    []
  );

  const triggerTip = useCallback((tipId: SurvivalTipId) => {
    if (seenTipsRef.current.has(tipId)) return;
    seenTipsRef.current.add(tipId);
    setGameState((prev) =>
      prev.seenTips.includes(tipId)
        ? prev
        : { ...prev, seenTips: [...prev.seenTips, tipId] }
    );
    setTipQueue((prev) => (prev.includes(tipId) ? prev : [...prev, tipId]));
  }, []);

  // Real-time simulation tick (250ms): timers, energy regen, generators & dynamic base events
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    lastTickAtRef.current = Date.now();

    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      const elapsedTick = Math.min(2000, Math.max(0, currentNow - lastTickAtRef.current));
      lastTickAtRef.current = currentNow;
      setNow(currentNow);

      setGameState((prev) => {
        let changed = false;
        let nextEnergy = prev.energy;
        let nextLastEnergyAt = prev.lastEnergyAt;
        let nextPlots = prev.plots;
        let nextActiveEvent = prev.activeEvent;
        let nextEventInMs = prev.nextEventInMs;

        // 1. Dynamic Events lifecycle
        if (nextActiveEvent && currentNow >= nextActiveEvent.expiresAt) {
          nextActiveEvent = null;
          nextEventInMs = rollNextEventDelayMs();
          const hasStormPiles = nextPlots.some((p) => Boolean(p.stormDeposit));
          if (hasStormPiles) {
            nextPlots = nextPlots.map((p) => (p.stormDeposit ? { ...p, stormDeposit: null } : p));
          }
          changed = true;
        } else if (!nextActiveEvent) {
          const updatedCountdown = nextEventInMs - elapsedTick;
          if (updatedCountdown <= 0) {
            const spawned = createDynamicEvent(prev.level, currentNow);
            nextActiveEvent = spawned;
            nextEventInMs = rollNextEventDelayMs();

            if (spawned.type === 'sandstorm') {
              const { sandstormDepositCount, sandstormDepositScrap, sandstormDepositCaps } =
                GAME_BALANCE.economy.dynamicEvents;
              const indices = nextPlots.map((_, idx) => idx);
              for (let i = indices.length - 1; i > 0; i -= 1) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
              }
              const chosen = new Set(indices.slice(0, sandstormDepositCount));
              nextPlots = nextPlots.map((p, idx) =>
                chosen.has(idx)
                  ? {
                      ...p,
                      stormDeposit: {
                        scrap: sandstormDepositScrap,
                        caps: sandstormDepositCaps,
                      },
                    }
                  : p
              );
            }
            changed = true;
          } else if (updatedCountdown !== nextEventInMs) {
            nextEventInMs = updatedCountdown;
            changed = true;
          }
        }

        const isStormActive = Boolean(
          nextActiveEvent &&
            nextActiveEvent.type === 'sandstorm' &&
            currentNow < nextActiveEvent.expiresAt
        );
        const stormSlowFactor = isStormActive
          ? GAME_BALANCE.economy.dynamicEvents.sandstormEnergySlowFactor
          : 1;
        const effectiveEnergyRegenMs = Math.round(ENERGY_REGEN_MS / stormSlowFactor);

        // 2. Energy regen
        if (nextEnergy < prev.maxEnergy) {
          const elapsed = currentNow - prev.lastEnergyAt;
          if (elapsed >= effectiveEnergyRegenMs) {
            const ticks = Math.floor(elapsed / effectiveEnergyRegenMs);
            nextEnergy = Math.min(prev.maxEnergy, nextEnergy + ticks);
            nextLastEnergyAt =
              nextEnergy >= prev.maxEnergy
                ? currentNow
                : prev.lastEnergyAt + ticks * effectiveEnergyRegenMs;
            changed = true;
          }
        }

        // 3. Passive generators & 3-slot factory queues
        for (let i = 0; i < nextPlots.length; i += 1) {
          let p = nextPlots[i];

          const queueAdv = advancePlotCraftQueue(p, currentNow, prev.leaderId, prev.museumArtifacts);
          if (queueAdv.changed) {
            if (nextPlots === prev.plots) nextPlots = [...nextPlots];
            p = queueAdv.plot;
            nextPlots[i] = p;
            changed = true;
          }

          if (p.generator && p.generator.storedCycles < p.generator.maxStored) {
            const effectiveCycleMs = Math.round(p.generator.cycleMs / stormSlowFactor);
            const genElapsed = currentNow - p.generator.lastCycleAt;
            if (genElapsed >= effectiveCycleMs) {
              const cyclesDone = Math.floor(genElapsed / effectiveCycleMs);
              const nextStored = Math.min(
                p.generator.maxStored,
                p.generator.storedCycles + cyclesDone
              );
              const nextLastCycle =
                nextStored >= p.generator.maxStored
                  ? currentNow
                  : p.generator.lastCycleAt + cyclesDone * effectiveCycleMs;

              if (nextPlots === prev.plots) {
                nextPlots = [...nextPlots];
              }
              nextPlots[i] = {
                ...p,
                generator: {
                  ...p.generator,
                  storedCycles: nextStored,
                  lastCycleAt: nextLastCycle,
                },
              };
              changed = true;
            }
          }
        }

        // 4. Order Board 30s discard cooldown auto-fill
        let nextOrders = prev.orders;
        if (prev.orders.some((o) => o.cooldownUntil && currentNow >= o.cooldownUntil)) {
          const activeTitles = prev.orders
            .filter((o) => !o.cooldownUntil)
            .map((o) => o.title);
          nextOrders = prev.orders.map((o) => {
            if (o.cooldownUntil && currentNow >= o.cooldownUntil) {
              const fresh = generateTradeOrder(prev.level, activeTitles);
              activeTitles.push(fresh.title);
              return fresh;
            }
            return o;
          });
          changed = true;
        }

        // 5. Cargo Airship flight landing
        let nextAirship = prev.cargoAirship;
        if (nextAirship.status === 'in_flight' && currentNow >= nextAirship.returnsAt) {
          nextAirship = { ...nextAirship, status: 'ready_to_claim' };
          changed = true;
        }

        if (!changed) return prev;
        return {
          ...prev,
          energy: nextEnergy,
          lastEnergyAt: nextLastEnergyAt,
          plots: nextPlots,
          orders: nextOrders,
          cargoAirship: nextAirship,
          activeEvent: nextActiveEvent,
          nextEventInMs,
        };
      });
    }, 250);

    return () => window.clearInterval(timer);
  }, [screen]);

  // Play alert SFX + Toast when Cargo Airship lands back at the island
  useEffect(() => {
    const curStatus = gameState.cargoAirship.status;
    if (curStatus === 'ready_to_claim' && prevAirshipStatusRef.current === 'in_flight') {
      sfx.questComplete();
      pushToast(
        'Nave de Carga retornou!',
        'Toque no dirigível 3D para resgatar Parafusos e Placas de Metal.',
        'success'
      );
    }
    prevAirshipStatusRef.current = curStatus;
  }, [gameState.cargoAirship.status, pushToast]);

  // Play alert SFX + Toast when a new Dynamic Event spawns
  useEffect(() => {
    const curId = gameState.activeEvent?.id ?? null;
    if (curId && curId !== prevEventIdRef.current) {
      prevEventIdRef.current = curId;
      sfx.eventAlert();
      pushToast(
        gameState.activeEvent!.title,
        'Evento temporário ativo na base (45s)!',
        'warning'
      );
    } else if (!curId) {
      prevEventIdRef.current = null;
    }
  }, [gameState.activeEvent, pushToast]);

  const handleToggleMute = useCallback(() => {
    setGameState((prev) => {
      const nextMuted = !prev.muted;
      sfx.setMuted(nextMuted);
      if (!nextMuted) sfx.click();
      return { ...prev, muted: nextMuted };
    });
  }, []);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    if (screen === 'TITLE_MENU' || screen === 'CHARACTER_SELECT') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (pendingBuildId) {
          setPendingBuildId(null);
          return;
        }
        if (overlayModal) {
          setOverlayModal(null);
          setBuildTargetPlot(null);
          return;
        }
        if (selectedPlotIndex !== null) {
          setSelectedPlotIndex(null);
          setInspectEmptyFarmPlot(null);
          return;
        }
        setScreen((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        return;
      }
      if (screen !== 'PLAYING') return;

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key === '1') {
        setOverlayModal(null);
        setBuildTargetPlot(null);
      } else if (e.key === '2') {
        setBuildTargetPlot(null);
        setOverlayModal((m) => (m === 'build' ? null : 'build'));
      } else if (e.key === '3') {
        setQuestSection('orders');
        setOverlayModal((m) => (m === 'order_board' ? null : 'order_board'));
      } else if (e.key === '4') {
        setOverlayModal((m) => (m === 'survivors' ? null : 'survivors'));
      } else if (e.key === '5') {
        setQuestSection('expeditions');
        setOverlayModal('order_board');
      } else if (e.key === '6') {
        setQuestSection('museum');
        setOverlayModal('order_board');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, pendingBuildId, overlayModal, selectedPlotIndex, handleToggleMute]);

  // Reactive Level Up detector
  useEffect(() => {
    if (gameState.level <= prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      return;
    }
    const oldLevel = prevLevelRef.current;
    const newLevel = gameState.level;
    prevLevelRef.current = newLevel;

    const unlockTable: Record<number, string> = {
      2: 'Moinho Reciclador, Pão Temperado e Usina Solar',
      3: 'Purificador Solar e Célula Solar',
      5: 'Estufa Oásis',
    };

    const unlockedList: string[] = [];
    for (let lvl = oldLevel + 1; lvl <= newLevel; lvl += 1) {
      if (unlockTable[lvl]) unlockedList.push(unlockTable[lvl]);
    }

    const levelsGained = newLevel - oldLevel;
    const bonusCaps = levelsGained * LEVEL_UP_BONUS_CAPS;
    const bonusGems = levelsGained * LEVEL_UP_BONUS_GEMS;

    sfx.levelUp();
    pushToast(
      `Nível ${newLevel} alcançado! (+${bonusCaps} Caps · +${bonusGems} Cristais · Energia cheia)`,
      unlockedList.length > 0
        ? `Desbloqueado: ${unlockedList.join(' · ')}`
        : 'Capacidade de Energia ampliada.',
      'success'
    );
  }, [gameState.level, pushToast]);

  const announceOfflineSummary = useCallback(() => {
    if (!pendingOfflineSummary) return;
    const s = pendingOfflineSummary;
    const mins = Math.floor(s.deltaSeconds / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    const timeLabel = hrs > 0 ? `${hrs}h ${remMins}m` : `${mins}m`;

    const highlights: string[] = [];
    if (s.energyGained > 0) highlights.push(`+${s.energyGained} Energia`);
    if (s.generatorCyclesGained > 0)
      highlights.push(`${s.generatorCyclesGained} ciclo(s) nos geradores`);
    if (s.cropsReady > 0) highlights.push(`${s.cropsReady} colheita(s) pronta(s)`);
    if (s.craftsReady > 0) highlights.push(`${s.craftsReady} item(ns) na oficina`);
    if (s.expeditionsReady > 0)
      highlights.push(`${s.expeditionsReady} expedição(ões) de volta`);
    if (s.airshipReturned) highlights.push('Nave de Carga pronta!');

    pushToast(
      `Bem-vindo de volta! (Offline há ${timeLabel})`,
      highlights.length > 0
        ? highlights.join(' · ')
        : 'Sua base permaneceu segura enquanto você esteve fora.',
      'info'
    );
    setPendingOfflineSummary(null);
  }, [pendingOfflineSummary, pushToast]);

  useEffect(() => {
    if (screen === 'PLAYING' && pendingOfflineSummary) {
      announceOfflineSummary();
    }
  }, [screen, pendingOfflineSummary, announceOfflineSummary]);

  const handleStartOrContinue = () => {
    sfx.click();
    setNow(Date.now());
    if (!gameState.characterSelected) {
      setScreen('CHARACTER_SELECT');
      return;
    }
    setHasSavedSession(true);
    setScreen('PLAYING');
  };

  const handleConfirmLeader = (leaderId: LeaderId, baseName: string) => {
    sfx.questComplete();
    const currentNow = Date.now();
    const fresh: GameState = {
      ...createInitialGameState(currentNow, {
        leaderId,
        baseName,
        characterSelected: true,
      }),
      muted: gameState.muted,
    };
    saveGameState(fresh);
    seenTipsRef.current.clear();
    prevLevelRef.current = fresh.level;
    prevEventIdRef.current = null;
    prevAirshipStatusRef.current = fresh.cargoAirship.status;
    setPendingOfflineSummary(null);
    setTipQueue([]);
    setGameState(fresh);
    setHasSavedSession(true);
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setNow(currentNow);
    setScreen('PLAYING');

    const leaderCfg = LEADERS[leaderId];
    pushToast(
      `${fresh.baseName} fundada!`,
      `${leaderCfg.name}: ${leaderCfg.bonusesSummary.join(' · ')}`,
      'success'
    );
  };

  const handleNewGame = () => {
    sfx.click();
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setScreen('CHARACTER_SELECT');
  };

  const handleSaveAndExitToTitle = () => {
    sfx.click();
    const savedTs = Date.now();
    const snapshot: GameState = { ...gameState, lastSavedAt: savedTs };
    if (snapshot.characterSelected) {
      saveGameState(snapshot);
      setHasSavedSession(true);
    }
    setGameState(snapshot);
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setScreen('TITLE_MENU');
  };

  const handleResetSave = () => {
    sfx.clearRubble();
    clearSavedGameState();
    const fresh: GameState = {
      ...createInitialGameState(Date.now(), { characterSelected: false }),
      muted: gameState.muted,
    };
    seenTipsRef.current.clear();
    prevLevelRef.current = fresh.level;
    prevEventIdRef.current = null;
    prevAirshipStatusRef.current = fresh.cargoAirship.status;
    setPendingOfflineSummary(null);
    setTipQueue([]);
    setGameState(fresh);
    setHasSavedSession(false);
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setScreen('CHARACTER_SELECT');
    pushToast('Save reiniciado', 'Escolha um novo líder para fundar sua base.', 'warning');
  };

  const handleImportSave = (base64Code: string): boolean => {
    const loaded = decodeSaveFromBase64(base64Code);
    if (!loaded) {
      sfx.error();
      return false;
    }

    sfx.questComplete();
    seenTipsRef.current = new Set(loaded.state.seenTips);
    prevLevelRef.current = loaded.state.level;
    prevEventIdRef.current = loaded.state.activeEvent?.id ?? null;
    prevAirshipStatusRef.current = loaded.state.cargoAirship.status;
    saveGameState(loaded.state);
    setGameState(loaded.state);
    setHasSavedSession(true);
    setPendingOfflineSummary(null);
    setTipQueue([]);
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setScreen('PLAYING');
    pushToast(
      `Save importado (Nível ${loaded.state.level})`,
      'Base restaurada a partir do código Base64.',
      'success'
    );
    return true;
  };

  const handleImportJsonSave = (jsonText: string): boolean => {
    const loaded = parseAndValidateSaveJson(jsonText);
    if (!loaded) {
      sfx.error();
      return false;
    }

    const restoredState: GameState = {
      ...loaded.state,
      characterSelected: true,
      lastSavedAt: Date.now(),
    };
    sfx.questComplete();
    seenTipsRef.current = new Set(restoredState.seenTips);
    prevLevelRef.current = restoredState.level;
    prevEventIdRef.current = restoredState.activeEvent?.id ?? null;
    prevAirshipStatusRef.current = restoredState.cargoAirship.status;
    saveGameState(restoredState);
    setGameState(restoredState);
    setHasSavedSession(true);
    setPendingOfflineSummary(null);
    setTipQueue([]);
    setOverlayModal(null);
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setNow(Date.now());
    setScreen('PLAYING');
    pushToast(
      `Backup carregado (Nível ${restoredState.level})`,
      `Ilha "${restoredState.baseName}" restaurada a partir do arquivo .json!`,
      'success'
    );
    return true;
  };

  // Core Gameplay Actions
  const handleClearRubble = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot || plot.kind !== 'rubble') return;
    if (gameState.energy < RUBBLE_CLEAR_ENERGY_COST) {
      sfx.error();
      pushToast('Energia insuficiente', 'Aguarde regenerar ou coma Pão/Tomate.', 'warning');
      return;
    }

    const activeEngineer = gameState.survivors.find(
      (s) => s.survivorClass === 'engineer' && !s.expeditionId
    );
    const engineerBonus = activeEngineer ? 1 + Math.min(3, activeEngineer.level) : 0;
    const scrapGain = applyLeaderScrapBonus(
      RUBBLE_CLEAR_REWARD_SCRAP + engineerBonus,
      gameState.leaderId
    );
    const xpDisplay = applyLeaderXpBonus(
      RUBBLE_CLEAR_XP,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    const discoveredRarity = getPlotRarity(plot);

    sfx.clearRubble();
    if (discoveredRarity === 'epic') {
      window.setTimeout(() => sfx.levelUp(), 140);
    } else if (discoveredRarity === 'rare') {
      window.setTimeout(() => sfx.upgrade(), 140);
    }
    const currentNow = Date.now();

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.kind !== 'rubble' || prev.energy < RUBBLE_CLEAR_ENERGY_COST) {
        return prev;
      }
      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = { ...target, kind: 'empty' };

      const spent = spendEnergy(prev, RUBBLE_CLEAR_ENERGY_COST, currentNow);
      const xpRes = applyXpAndLevelUps(
        {
          ...prev,
          energy: spent.energy,
          lastEnergyAt: spent.lastEnergyAt,
          plots: nextPlots,
        },
        RUBBLE_CLEAR_XP,
        currentNow
      );
      const nextInv = addItems(prev.inventory, {
        scrap: scrapGain,
        caps: RUBBLE_CLEAR_REWARD_CAPS + xpRes.bonusCaps,
      });

      return {
        ...prev,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        maxEnergy: xpRes.maxEnergy,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        inventory: nextInv,
        plots: nextPlots,
        stats: { ...prev.stats, rubbleCleared: prev.stats.rubbleCleared + 1 },
      };
    });

    const floats: Array<{ text: string; tone: FloatingFeedback['tone'] }> = [
      { text: `+${scrapGain} Sucata · +${RUBBLE_CLEAR_REWARD_CAPS} Caps`, tone: 'amber' },
      { text: `+${xpDisplay} XP · -${RUBBLE_CLEAR_ENERGY_COST}⚡`, tone: 'emerald' },
    ];
    if (discoveredRarity === 'epic') {
      floats.unshift({ text: 'TERRA ÉPICA DESCOBERTA!', tone: 'sky' });
      pushToast(
        `Solo Épico revelado no Lote #${plotIndex + 1}!`,
        'Solo oásis dourado: +50% vel., +1 item extra e -1⚡ de custo.',
        'success'
      );
    } else if (discoveredRarity === 'rare') {
      floats.unshift({ text: 'Terra Rara Descoberta!', tone: 'sky' });
      pushToast(
        `Solo Raro revelado no Lote #${plotIndex + 1}!`,
        'Minerais safira: +25% velocidade e +15% chance de drop duplo.',
        'info'
      );
    }
    pushMultiFloat(plotIndex, floats);
    triggerTip('first_rubble_cleared');
  };

  const handleUpgradePlotRarity = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot || plot.kind === 'rubble') return;

    const curRarity = getPlotRarity(plot);
    const nextRarity = getNextRarity(curRarity);
    if (!nextRarity) return;

    const cost = getLandUpgradeCost(curRarity, gameState.leaderId);
    if (!cost || !hasEnoughItems(gameState.inventory, cost)) {
      sfx.error();
      pushToast(
        'Recursos insuficientes',
        'Junte Caps, Parafusos/Placas, Projetos ou Células Solares para fertilizar o solo.',
        'warning'
      );
      return;
    }

    const xpGain =
      curRarity === 'common' ? RARITIES.landUpgradeXp.common : RARITIES.landUpgradeXp.rare;
    const xpDisplay = applyLeaderXpBonus(
      xpGain,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    const currentNow = Date.now();
    sfx.levelUp();

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.kind === 'rubble') return prev;
      const nowRarity = getPlotRarity(target);
      const targetNext = getNextRarity(nowRarity);
      if (!targetNext) return prev;
      const curCost = getLandUpgradeCost(nowRarity, prev.leaderId);
      if (!curCost || !hasEnoughItems(prev.inventory, curCost)) return prev;

      const nextPlots = [...prev.plots];
      let nextGenerator = target.generator;
      if (nextGenerator && target.buildingId) {
        const bCfg = BUILDINGS[target.buildingId];
        if (bCfg.generatorIntervalSec) {
          const sup = target.assignedSurvivorId
            ? prev.survivors.find((s) => s.id === target.assignedSurvivorId)
            : undefined;
          const mult = getBuildingSpeedMultiplier(
            target.buildingId,
            sup,
            nextPlots,
            getPlotLevel(target),
            prev.leaderId,
            targetNext,
            prev.museumArtifacts
          );
          nextGenerator = {
            ...nextGenerator,
            cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
          };
        }
      }

      nextPlots[plotIndex] = {
        ...target,
        rarity: targetNext,
        generator: nextGenerator,
      };

      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, xpGain, currentNow);
      let nextInv = subtractItems(prev.inventory, curCost);
      if (xpRes.bonusCaps > 0) {
        nextInv = addItems(nextInv, { caps: xpRes.bonusCaps });
      }

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    const nextLabel = RARITIES.meta[nextRarity].landLabel;
    pushMultiFloat(plotIndex, [
      { text: `Terra ${nextLabel}!`, tone: 'sky' },
      { text: `+${xpDisplay} XP`, tone: 'emerald' },
    ]);
    pushToast(
      `Lote #${plotIndex + 1} evoluído para Terra ${nextLabel}!`,
      RARITIES.meta[nextRarity].landDesc,
      'success'
    );
  };

  const handleBuildOnPlot = (plotIndex: number, buildingId: BuildingId) => {
    const b = BUILDINGS[buildingId];
    const plot = gameState.plots[plotIndex];
    if (!plot || !canReplacePlotWithAdvancedBuilding(plot, buildingId)) return;
    if (gameState.level < b.requiredLevel) {
      sfx.error();
      pushToast(`Desbloqueia no Nível ${b.requiredLevel}`, b.name, 'warning');
      return;
    }

    const isEvolution = plot.kind === 'building' && Boolean(plot.buildingId);
    const prevBuildingName =
      isEvolution && plot.buildingId ? BUILDINGS[plot.buildingId].name : null;
    const preservedLevel = isEvolution ? getPlotLevel(plot) : 1;

    const effectiveCost =
      isEvolution && plot.buildingId
        ? getBuildingEvolutionCost(
            plot.buildingId,
            buildingId,
            preservedLevel,
            gameState.leaderId
          )
        : getEffectiveBuildCost(b.cost, gameState.leaderId);

    if (!hasEnoughItems(gameState.inventory, effectiveCost)) {
      sfx.error();
      pushToast('Recursos insuficientes', `Faltam materiais para ${b.name}.`, 'error');
      return;
    }

    sfx.build();
    if (isEvolution) {
      window.setTimeout(() => sfx.upgrade(), 120);
    }
    const currentNow = Date.now();
    const xpDisplay = applyLeaderXpBonus(
      b.buildXp,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || !canReplacePlotWithAdvancedBuilding(target, buildingId)) {
        return prev;
      }
      const targetIsEvo = target.kind === 'building' && Boolean(target.buildingId);
      const targetLevel = targetIsEvo ? getPlotLevel(target) : 1;
      const buildCost =
        targetIsEvo && target.buildingId
          ? getBuildingEvolutionCost(
              target.buildingId,
              buildingId,
              targetLevel,
              prev.leaderId
            )
          : getEffectiveBuildCost(b.cost, prev.leaderId);

      if (!hasEnoughItems(prev.inventory, buildCost)) {
        return prev;
      }

      const assignedSup = target.assignedSurvivorId
        ? prev.survivors.find((s) => s.id === target.assignedSurvivorId)
        : undefined;

      const nextPlots = [...prev.plots];
      const genMult =
        b.role === 'generator' && b.generatorIntervalSec
          ? getBuildingSpeedMultiplier(
              buildingId,
              assignedSup,
              nextPlots,
              targetLevel,
              prev.leaderId,
              getPlotRarity(target),
              prev.museumArtifacts
            )
          : 1;

      nextPlots[plotIndex] = {
        ...target,
        kind: 'building',
        buildingId,
        level: targetLevel,
        crop: null,
        craft: null,
        craftQueue: [],
        readyCrafts: [],
        generator:
          b.role === 'generator' && b.generatorIntervalSec
            ? {
                lastCycleAt: currentNow,
                cycleMs: Math.max(4500, Math.round(b.generatorIntervalSec * 1000 * genMult)),
                storedCycles: 0,
                maxStored: getGeneratorMaxStored(buildingId, targetLevel),
              }
            : null,
      };

      const nextMaxEnergy = computeMaxEnergy(prev.level, nextPlots, prev.museumArtifacts);
      const xpRes = applyXpAndLevelUps(
        { ...prev, maxEnergy: nextMaxEnergy, plots: nextPlots },
        b.buildXp,
        currentNow
      );
      let nextInv = subtractItems(prev.inventory, buildCost);
      if (xpRes.bonusCaps > 0) {
        nextInv = addItems(nextInv, { caps: xpRes.bonusCaps });
      }

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    setPendingBuildId(null);
    setBuildTargetPlot(null);
    setOverlayModal(null);
    setSelectedPlotIndex(plotIndex);
    setInspectEmptyFarmPlot(null);
    pushMultiFloat(plotIndex, [
      {
        text: isEvolution ? `Evoluído: ${b.name}!` : `${b.name}!`,
        tone: 'emerald',
      },
      { text: `+${xpDisplay} XP`, tone: 'amber' },
    ]);
    if (isEvolution && prevBuildingName) {
      pushToast(
        `${prevBuildingName} evoluído para ${b.name}!`,
        `100% do investimento anterior foi aproveitado (Nível ${preservedLevel} mantido).`,
        'success'
      );
    }
    if (buildingId === 'dew_collector') {
      triggerTip('first_dew_collector');
    } else if (buildingId === 'furnace' || buildingId === 'workbench') {
      triggerTip('first_workshop_built');
    }
  };

  const handleUpgradeBuilding = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot || plot.kind !== 'building' || !plot.buildingId) return;

    const currentLvl = getPlotLevel(plot);
    const maxLvl = GAME_BALANCE.economy.buildingUpgrade.maxLevel;
    if (currentLvl >= maxLvl) return;

    const cost = getBuildingUpgradeCost(plot.buildingId, currentLvl, gameState.leaderId);
    if (!hasEnoughItems(gameState.inventory, cost)) {
      sfx.error();
      pushToast(
        'Materiais insuficientes',
        'Falta Sucata ou Peças Mecânicas para melhorar.',
        'warning'
      );
      return;
    }

    sfx.upgrade();
    const currentNow = Date.now();
    const nextLvl = currentLvl + 1;
    const xpGain = GAME_BALANCE.economy.buildingUpgrade.xpPerUpgrade;
    const xpDisplay = applyLeaderXpBonus(
      xpGain,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.kind !== 'building' || !target.buildingId) return prev;
      const lvlNow = getPlotLevel(target);
      if (lvlNow >= maxLvl) return prev;
      const upgradeCost = getBuildingUpgradeCost(target.buildingId, lvlNow, prev.leaderId);
      if (!hasEnoughItems(prev.inventory, upgradeCost)) return prev;

      const bCfg = BUILDINGS[target.buildingId];
      const nextPlots = [...prev.plots];
      const sup = target.assignedSurvivorId
        ? prev.survivors.find((s) => s.id === target.assignedSurvivorId)
        : undefined;

      let nextGenerator = target.generator;
      if (nextGenerator && bCfg.generatorIntervalSec) {
        const mult = getBuildingSpeedMultiplier(
          target.buildingId,
          sup,
          nextPlots,
          lvlNow + 1,
          prev.leaderId,
          getPlotRarity(target),
          prev.museumArtifacts
        );
        nextGenerator = {
          ...nextGenerator,
          cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
          maxStored: getGeneratorMaxStored(target.buildingId, lvlNow + 1),
        };
      }

      nextPlots[plotIndex] = {
        ...target,
        level: lvlNow + 1,
        generator: nextGenerator,
      };

      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, xpGain, currentNow);
      let nextInv = subtractItems(prev.inventory, upgradeCost);
      if (xpRes.bonusCaps > 0) {
        nextInv = addItems(nextInv, { caps: xpRes.bonusCaps });
      }

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    pushMultiFloat(plotIndex, [
      { text: `Estrutura Nível ${nextLvl}!`, tone: 'amber' },
      { text: `+${xpDisplay} XP`, tone: 'emerald' },
    ]);
    pushToast(
      `${BUILDINGS[plot.buildingId].name} melhorado para Nível ${nextLvl}!`,
      'Eficiência e capacidade ampliadas.',
      'success'
    );
  };

  const handlePlantCrop = (plotIndex: number, cropId: CropId) => {
    const cropCfg = CROPS[cropId];
    const plot = gameState.plots[plotIndex];
    if (!plot || plot.buildingId !== 'farm_plot' || plot.crop) return;

    const effectiveEnergyCost = getEffectivePlotEnergyCost(cropCfg.energyCost, plot);
    if (gameState.energy < effectiveEnergyCost || gameState.inventory.water < cropCfg.waterCost) {
      sfx.error();
      pushToast('Recursos insuficientes', 'Verifique Energia e Água.', 'warning');
      return;
    }

    sfx.plant();
    const currentNow = Date.now();
    const assigned = plot.assignedSurvivorId
      ? gameState.survivors.find((s) => s.id === plot.assignedSurvivorId)
      : undefined;
    const mult = getBuildingSpeedMultiplier(
      'farm_plot',
      assigned,
      gameState.plots,
      getPlotLevel(plot),
      gameState.leaderId,
      getPlotRarity(plot),
      gameState.museumArtifacts
    );
    const durationMs = Math.max(3500, Math.round(cropCfg.durationSec * 1000 * mult));

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.buildingId !== 'farm_plot' || target.crop) return prev;
      const reqEnergy = getEffectivePlotEnergyCost(cropCfg.energyCost, target);
      if (prev.energy < reqEnergy || prev.inventory.water < cropCfg.waterCost) {
        return prev;
      }

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = {
        ...target,
        crop: {
          cropId,
          plantedAt: currentNow,
          endsAt: currentNow + durationMs,
          durationMs,
        },
      };

      const spent = spendEnergy(prev, reqEnergy, currentNow);
      return {
        ...prev,
        energy: spent.energy,
        lastEnergyAt: spent.lastEnergyAt,
        inventory: subtractItems(prev.inventory, { water: cropCfg.waterCost }),
        plots: nextPlots,
      };
    });

    pushMultiFloat(plotIndex, [
      { text: `Plantado: ${cropCfg.name}`, tone: 'emerald' },
      { text: `-${effectiveEnergyCost}⚡`, tone: 'rose' },
    ]);
  };

  const handleHarvestCrop = (plotIndex: number) => {
    const currentNow = Date.now();
    const plot = gameState.plots[plotIndex];
    if (!plot || !plot.crop || currentNow < plot.crop.endsAt) return;

    const cropCfg = CROPS[plot.crop.cropId];
    const assigned = plot.assignedSurvivorId
      ? gameState.survivors.find((s) => s.id === plot.assignedSurvivorId)
      : undefined;
    const farmerBonus =
      assigned?.survivorClass === 'farmer' ? (assigned.level >= 4 ? 2 : 1) : 0;

    const leaderExtraChance = LEADERS[gameState.leaderId]?.extraHarvestChance ?? 0;
    const museumExtraChance = getMuseumBonuses(gameState.museumArtifacts).extraHarvestChance;
    const extraHarvestChance = leaderExtraChance + museumExtraChance;
    const gotExtraHarvestBonus = extraHarvestChance > 0 && Math.random() < extraHarvestChance;

    const plotRarity = getPlotRarity(plot);
    const landMeta = RARITIES.meta[plotRarity];
    const landDoubleDrop =
      landMeta.doubleDropChance > 0 && Math.random() < landMeta.doubleDropChance;
    const landExtra = landMeta.guaranteedExtraItem;
    const survExtra = assigned
      ? RARITIES.characterBonus[getSurvivorRarity(assigned)].guaranteedExtraOutput
      : 0;

    const yields: Partial<Record<ItemId, number>> = {};
    let primaryApplied = false;
    for (const [id, amt] of Object.entries(cropCfg.yields)) {
      if (!amt) continue;
      let total = amt + (id !== 'water' ? farmerBonus : 0);
      if (id === 'water') {
        total = applyLeaderWaterBonus(total, gameState.leaderId, gameState.museumArtifacts);
      }
      if (!primaryApplied && (id !== 'water' || Object.keys(cropCfg.yields).length === 1)) {
        if (gotExtraHarvestBonus) total += 1;
        if (landExtra > 0) total += landExtra;
        if (survExtra > 0) total += survExtra;
        if (landDoubleDrop) total *= 2;
        primaryApplied = true;
      }
      yields[id as ItemId] = total;
    }

    const xpDisplay = applyLeaderXpBonus(
      cropCfg.xp,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, yields)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Entregue pedidos, embarque na Nave de Carga ou expanda o Silo.',
        'warning'
      );
      setOverlayModal('silo');
      return;
    }

    sfx.harvest();

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      const nowTick = Date.now();
      if (!target || !target.crop || nowTick < target.crop.endsAt) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, yields)) return prev;

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = { ...target, crop: null };
      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, cropCfg.xp, nowTick);
      const nextInv = addItems(prev.inventory, {
        ...yields,
        caps: (yields.caps ?? 0) + xpRes.bonusCaps,
      });

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        stats: { ...prev.stats, cropsHarvested: prev.stats.cropsHarvested + 1 },
      };
    });

    const summary = Object.entries(yields)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    const floats: Array<{ text: string; tone: FloatingFeedback['tone'] }> = [
      { text: summary, tone: 'emerald' },
      { text: `+${xpDisplay} XP`, tone: 'amber' },
    ];
    if (landDoubleDrop) {
      floats.push({ text: 'Drop Duplo (Terra Rara)!', tone: 'sky' });
    } else if (landExtra + survExtra > 0) {
      floats.push({ text: `+${landExtra + survExtra} Bônus Épico!`, tone: 'sky' });
    } else if (gotExtraHarvestBonus) {
      floats.push({ text: '+1 Colheita Extra!', tone: 'emerald' });
    }
    pushMultiFloat(plotIndex, floats);
    triggerTip('first_harvest');
  };

  const handleCollectGenerator = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot || !plot.buildingId || !plot.generator || plot.generator.storedCycles <= 0) return;

    const bCfg = BUILDINGS[plot.buildingId];
    if (!bCfg.generatorOutput) return;

    const cycles = plot.generator.storedCycles;
    const plotRarity = getPlotRarity(plot);
    const landMeta = RARITIES.meta[plotRarity];
    const assigned = plot.assignedSurvivorId
      ? gameState.survivors.find((s) => s.id === plot.assignedSurvivorId)
      : undefined;
    const survExtra = assigned
      ? RARITIES.characterBonus[getSurvivorRarity(assigned)].guaranteedExtraOutput
      : 0;
    const landDoubleDrop =
      landMeta.doubleDropChance > 0 && Math.random() < landMeta.doubleDropChance;
    const landExtra = landMeta.guaranteedExtraItem;

    const gains: Partial<Record<ItemId, number>> = {};
    let firstApplied = false;
    for (const [id, amt] of Object.entries(bCfg.generatorOutput)) {
      if (!amt) continue;
      let total = amt * cycles;
      if (id === 'water') {
        total = applyLeaderWaterBonus(total, gameState.leaderId, gameState.museumArtifacts);
      } else if (id === 'scrap') {
        total = applyLeaderScrapBonus(total, gameState.leaderId);
      }
      if (!firstApplied) {
        if (landExtra > 0) total += landExtra;
        if (survExtra > 0) total += survExtra;
        if (landDoubleDrop) total *= 2;
        firstApplied = true;
      }
      gains[id as ItemId] = total;
    }

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, gains)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere espaço entregando pedidos ou expanda seu Silo.',
        'warning'
      );
      setOverlayModal('silo');
      return;
    }

    sfx.harvest();
    const currentNow = Date.now();
    const xpGain = 6 * cycles;
    const xpDisplay = applyLeaderXpBonus(
      xpGain,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || !target.generator || target.generator.storedCycles <= 0) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, gains)) return prev;

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = {
        ...target,
        generator: {
          ...target.generator,
          storedCycles: 0,
          lastCycleAt: currentNow,
        },
      };
      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, xpGain, currentNow);
      const nextInv = addItems(prev.inventory, {
        ...gains,
        caps: (gains.caps ?? 0) + xpRes.bonusCaps,
      });

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    const summary = Object.entries(gains)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    const floats: Array<{ text: string; tone: FloatingFeedback['tone'] }> = [
      { text: summary, tone: 'sky' },
      { text: `+${xpDisplay} XP`, tone: 'amber' },
    ];
    if (landDoubleDrop) {
      floats.push({ text: 'Drop Duplo (Terra Rara)!', tone: 'emerald' });
    } else if (landExtra + survExtra > 0) {
      floats.push({ text: `+${landExtra + survExtra} Bônus Épico!`, tone: 'emerald' });
    }
    pushMultiFloat(plotIndex, floats);
  };

  // 3-Slot Automatic Production Queue Handlers
  const handleEnqueueCraft = (plotIndex: number, recipeId: RecipeId) => {
    const recipe = RECIPES[recipeId];
    const plot = gameState.plots[plotIndex];
    const maxSlots = GAME_BALANCE.economy.maxCraftQueueSlots;
    const queue = plot ? getPlotCraftQueue(plot) : [];
    if (!plot || plot.buildingId !== recipe.buildingId || queue.length >= maxSlots) return;

    const effectiveEnergyCost = getEffectivePlotEnergyCost(recipe.energyCost, plot);
    if (
      gameState.energy < effectiveEnergyCost ||
      !hasEnoughItems(gameState.inventory, recipe.inputs)
    ) {
      sfx.error();
      pushToast('Faltam insumos', `Verifique os materiais e energia para ${recipe.name}.`, 'warning');
      return;
    }

    sfx.craftStart();
    const currentNow = Date.now();
    const assigned = plot.assignedSurvivorId
      ? gameState.survivors.find((s) => s.id === plot.assignedSurvivorId)
      : undefined;
    const mult = getBuildingSpeedMultiplier(
      recipe.buildingId,
      assigned,
      gameState.plots,
      getPlotLevel(plot),
      gameState.leaderId,
      getPlotRarity(plot),
      gameState.museumArtifacts
    );
    const durationMs = Math.max(4000, Math.round(recipe.durationSec * 1000 * mult));

    const saveChance = assigned
      ? RARITIES.characterBonus[getSurvivorRarity(assigned)].ingredientSaveChance
      : 0;
    const firstInputEntry = Object.entries(recipe.inputs).find(([, amt]) => (amt ?? 0) > 0);
    const savedInputId =
      firstInputEntry && saveChance > 0 && Math.random() < saveChance
        ? (firstInputEntry[0] as ItemId)
        : null;

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      const curQueue = target ? getPlotCraftQueue(target) : [];
      const reqEnergy = getEffectivePlotEnergyCost(recipe.energyCost, target);
      if (
        !target ||
        target.buildingId !== recipe.buildingId ||
        curQueue.length >= maxSlots ||
        prev.energy < reqEnergy ||
        !hasEnoughItems(prev.inventory, recipe.inputs)
      ) {
        return prev;
      }

      const isFirst = curQueue.length === 0;
      const newSlot: QueuedCraftSlot = {
        id: `q_${currentNow}_${seqRef.current++}`,
        recipeId,
        startedAt: isFirst ? currentNow : 0,
        endsAt: isFirst ? currentNow + durationMs : 0,
        durationMs,
      };
      const nextQueue = [...curQueue, newSlot];
      const head = nextQueue[0];

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = {
        ...target,
        craftQueue: nextQueue,
        craft: head
          ? {
              recipeId: head.recipeId,
              startedAt: head.startedAt,
              endsAt: head.endsAt,
              durationMs: head.durationMs,
            }
          : null,
      };

      const spent = spendEnergy(prev, reqEnergy, currentNow);
      let nextInv = subtractItems(prev.inventory, recipe.inputs);
      if (savedInputId) {
        nextInv = addItems(nextInv, { [savedInputId]: 1 });
      }

      return {
        ...prev,
        energy: spent.energy,
        lastEnergyAt: spent.lastEnergyAt,
        inventory: nextInv,
        plots: nextPlots,
      };
    });

    const floats: Array<{ text: string; tone: FloatingFeedback['tone'] }> = [
      { text: `Na fila: ${recipe.name}`, tone: 'amber' },
      { text: `-${effectiveEnergyCost}⚡`, tone: 'rose' },
    ];
    if (savedInputId) {
      floats.push({
        text: `+1 ${ITEMS[savedInputId].shortName} Economizado!`,
        tone: 'sky',
      });
    }
    pushMultiFloat(plotIndex, floats);
  };

  const handleCancelQueuedCraft = (plotIndex: number, slotId: string) => {
    const plot = gameState.plots[plotIndex];
    if (!plot) return;
    const queue = getPlotCraftQueue(plot);
    const slotIdx = queue.findIndex((s) => s.id === slotId);
    if (slotIdx <= 0) return;

    const slot = queue[slotIdx];
    const recipe = RECIPES[slot.recipeId];
    sfx.click();

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target) return prev;
      const curQueue = getPlotCraftQueue(target);
      const targetSlot = curQueue.find((s, i) => i > 0 && s.id === slotId);
      if (!targetSlot) return prev;

      const nextQueue = curQueue.filter((s) => s.id !== slotId);
      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = {
        ...target,
        craftQueue: nextQueue,
      };

      return {
        ...prev,
        plots: nextPlots,
        inventory: addItems(prev.inventory, recipe.inputs),
      };
    });

    pushToast('Produção cancelada', `Insumos de ${recipe.name} devolvidos.`, 'info');
  };

  const handleCollectReadyCrafts = (plotIndex: number) => {
    const currentNow = Date.now();
    const plot = gameState.plots[plotIndex];
    if (!plot) return;

    const adv = advancePlotCraftQueue(
      plot,
      currentNow,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    const readyList = adv.plot.readyCrafts ?? [];
    if (readyList.length === 0) return;

    const plotRarity = getPlotRarity(plot);
    const landMeta = RARITIES.meta[plotRarity];
    const assigned = plot.assignedSurvivorId
      ? gameState.survivors.find((s) => s.id === plot.assignedSurvivorId)
      : undefined;
    const survExtra = assigned
      ? RARITIES.characterBonus[getSurvivorRarity(assigned)].guaranteedExtraOutput
      : 0;

    const totalOutputs: Partial<Record<ItemId, number>> = {};
    let totalXp = 0;
    let doubleDropCount = 0;
    let extraItemsCount = 0;

    readyList.forEach((rc) => {
      totalXp += RECIPES[rc.recipeId].xp;
      const gotDouble =
        landMeta.doubleDropChance > 0 && Math.random() < landMeta.doubleDropChance;
      if (gotDouble) doubleDropCount += 1;

      let firstKeyApplied = false;
      for (const [id, amt] of Object.entries(rc.outputs)) {
        if (!amt) continue;
        let finalAmt = amt;
        if (!firstKeyApplied) {
          const extra = landMeta.guaranteedExtraItem + survExtra;
          if (extra > 0) {
            finalAmt += extra;
            extraItemsCount += extra;
          }
          if (gotDouble) {
            finalAmt *= 2;
          }
          firstKeyApplied = true;
        }
        totalOutputs[id as ItemId] = (totalOutputs[id as ItemId] ?? 0) + finalAmt;
      }
    });

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, totalOutputs)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere espaço ou expanda o Silo antes de coletar.',
        'warning'
      );
      setOverlayModal('silo');
      return;
    }

    const xpDisplay = applyLeaderXpBonus(
      totalXp,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    sfx.harvest();

    setGameState((prev) => {
      const nowTick = Date.now();
      const target = prev.plots[plotIndex];
      if (!target) return prev;

      const curAdv = advancePlotCraftQueue(
        target,
        nowTick,
        prev.leaderId,
        prev.museumArtifacts
      );
      const curReady = curAdv.plot.readyCrafts ?? [];
      if (curReady.length === 0) return prev;

      if (!canFitInSilo(prev.inventory, prev.siloLevel, totalOutputs)) return prev;

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = { ...curAdv.plot, readyCrafts: [] };
      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, totalXp, nowTick);
      const nextInv = addItems(prev.inventory, {
        ...totalOutputs,
        caps: (totalOutputs.caps ?? 0) + xpRes.bonusCaps,
      });

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        stats: {
          ...prev.stats,
          itemsCrafted: prev.stats.itemsCrafted + curReady.length,
        },
      };
    });

    const summary = Object.entries(totalOutputs)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    const floats: Array<{ text: string; tone: FloatingFeedback['tone'] }> = [
      { text: summary, tone: 'amber' },
      { text: `+${xpDisplay} XP`, tone: 'emerald' },
    ];
    if (doubleDropCount > 0) {
      floats.push({ text: 'Drop Duplo (Terra Rara)!', tone: 'sky' });
    } else if (extraItemsCount > 0) {
      floats.push({ text: `+${extraItemsCount} Bônus Épico!`, tone: 'sky' });
    }
    pushMultiFloat(plotIndex, floats);
  };

  const handleSpeedUpPlot = (plotIndex: number) => {
    const currentNow = Date.now();
    const plot = gameState.plots[plotIndex];
    if (!plot) return;

    const queue = getPlotCraftQueue(plot);
    const endsAt = plot.crop?.endsAt ?? queue[0]?.endsAt;
    if (!endsAt || currentNow >= endsAt) return;

    const remMs = endsAt - currentNow;
    const costCaps = Math.max(2, Math.ceil(remMs / 10000) * SPEEDUP_COST_CAPS_PER_10S);

    if (gameState.inventory.caps < costCaps) {
      sfx.error();
      pushToast('Caps insuficientes', `Precisa de ${costCaps} Caps para acelerar.`, 'warning');
      return;
    }

    sfx.harvest();
    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || prev.inventory.caps < costCaps) return prev;

      const nextPlots = [...prev.plots];
      if (target.crop) {
        nextPlots[plotIndex] = {
          ...target,
          crop: { ...target.crop, endsAt: currentNow },
        };
      } else {
        const curQueue = getPlotCraftQueue(target);
        if (curQueue.length > 0) {
          const updatedQueue = curQueue.map((s, idx) =>
            idx === 0 ? { ...s, endsAt: currentNow } : s
          );
          const adv = advancePlotCraftQueue(
            { ...target, craftQueue: updatedQueue },
            currentNow,
            prev.leaderId,
            prev.museumArtifacts
          );
          nextPlots[plotIndex] = adv.plot;
        }
      }

      return {
        ...prev,
        inventory: subtractItems(prev.inventory, { caps: costCaps }),
        plots: nextPlots,
      };
    });

    pushFloat(plotIndex, 'Acelerado!', 'amber');
  };

  const handleAssignSurvivor = (plotIndex: number, survivorId: string | null) => {
    sfx.click();
    setGameState((prev) => {
      const nextPlots = prev.plots.map((p) => {
        if (p.index === plotIndex) {
          return { ...p, assignedSurvivorId: survivorId };
        }
        if (survivorId && p.assignedSurvivorId === survivorId) {
          return { ...p, assignedSurvivorId: null };
        }
        return p;
      });

      const nextSurvivors = prev.survivors.map((s) => {
        if (survivorId && s.id === survivorId) {
          return { ...s, assignedPlotIndex: plotIndex };
        }
        if (s.assignedPlotIndex === plotIndex) {
          return { ...s, assignedPlotIndex: null };
        }
        return s;
      });

      const targetPlot = nextPlots[plotIndex];
      if (targetPlot.generator && targetPlot.buildingId) {
        const bCfg = BUILDINGS[targetPlot.buildingId];
        const sup = survivorId ? nextSurvivors.find((s) => s.id === survivorId) : undefined;
        const mult = getBuildingSpeedMultiplier(
          targetPlot.buildingId,
          sup,
          nextPlots,
          getPlotLevel(targetPlot),
          prev.leaderId,
          getPlotRarity(targetPlot),
          prev.museumArtifacts
        );
        if (bCfg.generatorIntervalSec) {
          nextPlots[plotIndex] = {
            ...targetPlot,
            generator: {
              ...targetPlot.generator,
              cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
            },
          };
        }
      }

      return { ...prev, plots: nextPlots, survivors: nextSurvivors };
    });
  };

  const handleDemolishPlot = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot || plot.kind !== 'building' || !plot.buildingId) return;

    const bCfg = BUILDINGS[plot.buildingId];
    const refundScrap = Math.max(2, Math.floor((bCfg.cost.scrap ?? 4) * 0.5));

    sfx.clearRubble();
    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.kind !== 'building') return prev;

      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = {
        ...target,
        kind: 'empty',
        buildingId: null,
        level: 1,
        crop: null,
        craft: null,
        craftQueue: [],
        readyCrafts: [],
        generator: null,
        assignedSurvivorId: null,
      };

      const nextSurvivors = prev.survivors.map((s) =>
        s.assignedPlotIndex === plotIndex ? { ...s, assignedPlotIndex: null } : s
      );

      const nextMaxEnergy = computeMaxEnergy(prev.level, nextPlots, prev.museumArtifacts);
      const nextEnergy = Math.min(nextMaxEnergy, prev.energy);

      return {
        ...prev,
        plots: nextPlots,
        survivors: nextSurvivors,
        inventory: addItems(prev.inventory, { scrap: refundScrap }),
        maxEnergy: nextMaxEnergy,
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= nextMaxEnergy ? Date.now() : prev.lastEnergyAt,
      };
    });

    setInspectEmptyFarmPlot(null);
    pushFloat(plotIndex, `+${refundScrap} Sucata`, 'amber');
  };

  const handleRadioRecruit = (
    payment: 'caps' | 'blueprint',
    e: React.MouseEvent<HTMLButtonElement>
  ): SurvivorState | null => {
    const capacity = computeSurvivorCapacity(gameState.plots);
    if (gameState.survivors.length >= capacity) {
      sfx.error();
      pushToast('Sem vagas no Abrigo', 'Construa ou melhore um Abrigo Reforçado.', 'warning');
      return null;
    }

    const cost: Partial<Record<ItemId, number>> =
      payment === 'caps'
        ? { caps: RARITIES.radioRecruit.capsCost }
        : { blueprint: RARITIES.radioRecruit.blueprintCost };

    if (!hasEnoughItems(gameState.inventory, cost)) {
      sfx.error();
      pushToast(
        'Recursos insuficientes',
        payment === 'caps'
          ? `Precisa de ${RARITIES.radioRecruit.capsCost} Caps para transmitir sinal.`
          : `Precisa de ${RARITIES.radioRecruit.blueprintCost} Projeto Antigo.`,
        'warning'
      );
      return null;
    }

    const existingNames = new Set(gameState.survivors.map((s) => s.name));
    const rolled = rollRadioRecruit(existingNames, gameState.survivors.length);
    const initialStars = rolled.rarity === 'epic' ? 3 : rolled.rarity === 'rare' ? 2 : 1;
    const newSurvivor: SurvivorState = {
      id: `surv_${Date.now()}_${seqRef.current++}`,
      name: rolled.name,
      survivorClass: rolled.survivorClass,
      rarity: rolled.rarity,
      level: 1,
      stars: initialStars,
      assignedPlotIndex: null,
      expeditionId: null,
    };

    if (rolled.rarity === 'epic') {
      sfx.levelUp();
    } else if (rolled.rarity === 'rare') {
      sfx.questComplete();
    } else {
      sfx.harvest();
    }

    setGameState((prev) => {
      if (prev.survivors.length >= computeSurvivorCapacity(prev.plots)) return prev;
      if (!hasEnoughItems(prev.inventory, cost)) return prev;
      return {
        ...prev,
        inventory: subtractItems(prev.inventory, cost),
        survivors: [...prev.survivors, newSurvivor],
      };
    });

    const rarityLabel = RARITIES.meta[rolled.rarity].charLabel;
    pushScreenFloat(
      `+${rolled.name} (${rarityLabel} · ${initialStars}★)!`,
      rolled.rarity === 'epic' ? 'sky' : rolled.rarity === 'rare' ? 'emerald' : 'amber',
      { x: e.clientX, y: e.clientY }
    );
    pushToast(
      `${rolled.name} (${rarityLabel} · ${initialStars}★) recrutado!`,
      `${SURVIVOR_CLASSES[rolled.survivorClass].label} · ${RARITIES.meta[rolled.rarity].charDesc}`,
      rolled.rarity === 'common' ? 'info' : 'success'
    );
    return newSurvivor;
  };

  const handleTrainSurvivor = (
    survivorId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const survivor = gameState.survivors.find((s) => s.id === survivorId);
    const maxLvl = GAME_BALANCE.economy.survivorTraining.maxLevel;
    if (!survivor || survivor.level >= maxLvl) return;

    const rarity = getSurvivorRarity(survivor);
    const cost = getSurvivorTrainingCost(survivor.level, rarity);
    if (gameState.inventory.caps < cost.caps || gameState.inventory.bread < cost.bread) {
      sfx.error();
      pushToast(
        'Recursos insuficientes',
        `Precisa de ${cost.caps} Caps e ${cost.bread} Pão.`,
        'warning'
      );
      return;
    }

    sfx.upgrade();
    const nextLevel = survivor.level + 1;

    setGameState((prev) => {
      const target = prev.survivors.find((s) => s.id === survivorId);
      if (!target || target.level >= maxLvl) return prev;
      const curCost = getSurvivorTrainingCost(target.level, getSurvivorRarity(target));
      if (prev.inventory.caps < curCost.caps || prev.inventory.bread < curCost.bread) {
        return prev;
      }

      const nextSurvivors = prev.survivors.map((s) =>
        s.id === survivorId ? { ...s, level: s.level + 1 } : s
      );

      let nextPlots = prev.plots;
      if (target.assignedPlotIndex !== null) {
        const assignedPlot = prev.plots[target.assignedPlotIndex];
        if (assignedPlot?.generator && assignedPlot.buildingId) {
          const bCfg = BUILDINGS[assignedPlot.buildingId];
          const updatedSurv = nextSurvivors.find((s) => s.id === survivorId);
          if (bCfg.generatorIntervalSec && updatedSurv) {
            const mult = getBuildingSpeedMultiplier(
              assignedPlot.buildingId,
              updatedSurv,
              prev.plots,
              getPlotLevel(assignedPlot),
              prev.leaderId,
              getPlotRarity(assignedPlot),
              prev.museumArtifacts
            );
            nextPlots = [...prev.plots];
            nextPlots[assignedPlot.index] = {
              ...assignedPlot,
              generator: {
                ...assignedPlot.generator,
                cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
              },
            };
          }
        }
      }

      return {
        ...prev,
        inventory: subtractItems(prev.inventory, curCost),
        survivors: nextSurvivors,
        plots: nextPlots,
      };
    });

    pushScreenFloat(`${survivor.name} Nv.${nextLevel}!`, 'amber', {
      x: e.clientX,
      y: e.clientY,
    });
    pushToast(
      `${survivor.name} evoluiu para Nível ${nextLevel}!`,
      'Bônus passivo ampliado.',
      'success'
    );
  };

  const handlePromoteSurvivorStar = (
    survivorId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const survivor = gameState.survivors.find((s) => s.id === survivorId);
    const maxStars = GAME_BALANCE.economy.survivorTraining.maxStars;
    if (!survivor) return;

    const currentStars = getSurvivorStars(survivor);
    if (currentStars >= maxStars) return;

    const starCost = getSurvivorStarUpgradeCost(currentStars);
    if (!starCost) return;

    if (
      gameState.inventory.caps < starCost.caps ||
      (gameState.inventory.blueprint ?? 0) < starCost.blueprint
    ) {
      sfx.error();
      pushToast(
        'Recursos insuficientes',
        `Precisa de ${starCost.caps} Caps e ${starCost.blueprint} Projeto(s) Antigo(s).`,
        'warning'
      );
      return;
    }

    const nextStars = currentStars + 1;
    const prevRarity = getSurvivorRarity(survivor);
    const nextRarity: Rarity =
      nextStars >= 5
        ? 'epic'
        : nextStars >= 3 && prevRarity === 'common'
          ? 'rare'
          : prevRarity;
    const rarityUpgraded = nextRarity !== prevRarity;

    sfx.levelUp();

    setGameState((prev) => {
      const target = prev.survivors.find((s) => s.id === survivorId);
      if (!target) return prev;
      const curStars = getSurvivorStars(target);
      if (curStars >= maxStars) return prev;
      const cost = getSurvivorStarUpgradeCost(curStars);
      if (
        !cost ||
        prev.inventory.caps < cost.caps ||
        (prev.inventory.blueprint ?? 0) < cost.blueprint
      ) {
        return prev;
      }

      const targetNextStars = curStars + 1;
      const targetPrevRarity = getSurvivorRarity(target);
      const targetNextRarity: Rarity =
        targetNextStars >= 5
          ? 'epic'
          : targetNextStars >= 3 && targetPrevRarity === 'common'
            ? 'rare'
            : targetPrevRarity;

      const nextSurvivors = prev.survivors.map((s) =>
        s.id === survivorId
          ? { ...s, stars: targetNextStars, rarity: targetNextRarity }
          : s
      );

      let nextPlots = prev.plots;
      if (target.assignedPlotIndex !== null) {
        const assignedPlot = prev.plots[target.assignedPlotIndex];
        if (assignedPlot?.generator && assignedPlot.buildingId) {
          const bCfg = BUILDINGS[assignedPlot.buildingId];
          const updatedSurv = nextSurvivors.find((s) => s.id === survivorId);
          if (bCfg.generatorIntervalSec && updatedSurv) {
            const mult = getBuildingSpeedMultiplier(
              assignedPlot.buildingId,
              updatedSurv,
              prev.plots,
              getPlotLevel(assignedPlot),
              prev.leaderId,
              getPlotRarity(assignedPlot),
              prev.museumArtifacts
            );
            nextPlots = [...prev.plots];
            nextPlots[assignedPlot.index] = {
              ...assignedPlot,
              generator: {
                ...assignedPlot.generator,
                cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
              },
            };
          }
        }
      }

      return {
        ...prev,
        inventory: subtractItems(prev.inventory, cost),
        survivors: nextSurvivors,
        plots: nextPlots,
      };
    });

    const rarityNote = rarityUpgraded
      ? ` · Raridade evoluída para ${RARITIES.meta[nextRarity].charLabel}!`
      : '';
    pushScreenFloat(
      `${survivor.name} → ${'★'.repeat(nextStars)}${rarityUpgraded ? ` (${RARITIES.meta[nextRarity].charLabel})` : ''}!`,
      nextRarity === 'epic' ? 'sky' : 'emerald',
      { x: e.clientX, y: e.clientY }
    );
    pushToast(
      `${survivor.name} alcançou ${nextStars}★!`,
      `+12% Eficiência permanente no trabalho${rarityNote}`,
      'success'
    );
  };

  const handleFulfillOrder = (orderId: string) => {
    const order = gameState.orders.find((o) => o.id === orderId);
    if (!order || !hasEnoughItems(gameState.inventory, order.requirements)) {
      sfx.error();
      return;
    }

    const effectiveCaps = applyMuseumCapsBonus(order.rewardCaps, gameState.museumArtifacts);
    const xpDisplay = applyLeaderXpBonus(
      order.rewardXp,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    sfx.questComplete();

    setGameState((prev) => {
      const targetOrder = prev.orders.find((o) => o.id === orderId);
      if (!targetOrder || !hasEnoughItems(prev.inventory, targetOrder.requirements)) {
        return prev;
      }

      const currentNow = Date.now();
      const xpRes = applyXpAndLevelUps(prev, targetOrder.rewardXp, currentNow);
      let nextInv = subtractItems(prev.inventory, targetOrder.requirements);
      const orderCaps = applyMuseumCapsBonus(targetOrder.rewardCaps, prev.museumArtifacts);
      const gains: Partial<Record<ItemId, number>> = {
        caps: orderCaps + xpRes.bonusCaps,
      };
      if (targetOrder.bonusItem) {
        gains[targetOrder.bonusItem.itemId] = targetOrder.bonusItem.amount;
      }
      nextInv = addItems(nextInv, gains);

      const otherTitles = prev.orders.filter((o) => o.id !== orderId).map((o) => o.title);
      const replacement = generateTradeOrder(xpRes.level, otherTitles);

      const orderGems = targetOrder.rewardGems ?? 0;

      return {
        ...prev,
        inventory: nextInv,
        gems: (prev.gems ?? 0) + xpRes.bonusGems + orderGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        orders: prev.orders.map((o) => (o.id === orderId ? replacement : o)),
        stats: { ...prev.stats, ordersCompleted: prev.stats.ordersCompleted + 1 },
      };
    });

    const gemTag =
      order.rewardGems && order.rewardGems > 0
        ? ` · +${order.rewardGems} ${order.rewardGems === 1 ? 'Cristal' : 'Cristais'}`
        : '';
    pushScreenFloat(`+${effectiveCaps} Caps · +${xpDisplay} XP${gemTag}`, 'emerald');
    pushToast(
      `Pedido entregue para ${order.merchantName}!`,
      `+${effectiveCaps} Caps · +${xpDisplay} XP${gemTag}`,
      'success'
    );
    triggerTip('first_order_completed');
  };

  const handleDiscardOrder = (orderId: string) => {
    const cooldownMs = GAME_BALANCE.economy.orderDiscardCooldownMs;
    const currentNow = Date.now();
    sfx.click();
    setGameState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, cooldownUntil: currentNow + cooldownMs } : o
      ),
    }));
    pushToast('Pedido descartado', 'Um novo pedido chegará neste cartão em 30s.', 'info');
  };

  // Cargo Airship (Nave de Carga) Handlers
  const handlePackAirshipCrate = (crateId: string) => {
    const ship = gameState.cargoAirship;
    if (ship.status !== 'docked') return;
    const crate = ship.crates.find((c) => c.id === crateId);
    if (!crate || crate.filled || !hasEnoughItems(gameState.inventory, crate.requirements)) {
      sfx.error();
      return;
    }

    const effectivePackCaps = applyMuseumCapsBonus(crate.packCaps, gameState.museumArtifacts);
    const xpDisplay = applyLeaderXpBonus(
      crate.packXp,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    sfx.harvest();
    const currentNow = Date.now();

    setGameState((prev) => {
      const targetCrate = prev.cargoAirship.crates.find((c) => c.id === crateId);
      if (
        prev.cargoAirship.status !== 'docked' ||
        !targetCrate ||
        targetCrate.filled ||
        !hasEnoughItems(prev.inventory, targetCrate.requirements)
      ) {
        return prev;
      }

      const xpRes = applyXpAndLevelUps(prev, targetCrate.packXp, currentNow);
      const crateCaps = applyMuseumCapsBonus(targetCrate.packCaps, prev.museumArtifacts);
      let nextInv = subtractItems(prev.inventory, targetCrate.requirements);
      nextInv = addItems(nextInv, { caps: crateCaps + xpRes.bonusCaps });

      return {
        ...prev,
        inventory: nextInv,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        cargoAirship: {
          ...prev.cargoAirship,
          crates: prev.cargoAirship.crates.map((c) =>
            c.id === crateId ? { ...c, filled: true } : c
          ),
        },
      };
    });

    pushScreenFloat(`+${effectivePackCaps} Caps · +${xpDisplay} XP`, 'emerald');
  };

  const handleLaunchAirship = () => {
    const ship = gameState.cargoAirship;
    if (ship.status !== 'docked' || ship.crates.some((c) => !c.filled)) return;

    const launchGems = ship.rewardGems ?? GAME_BALANCE.economy.airship.launchGems;
    const currentNow = Date.now();
    sfx.questComplete();
    setGameState((prev) => {
      if (
        prev.cargoAirship.status !== 'docked' ||
        prev.cargoAirship.crates.some((c) => !c.filled)
      ) {
        return prev;
      }
      const gemsAward = prev.cargoAirship.rewardGems ?? GAME_BALANCE.economy.airship.launchGems;
      return {
        ...prev,
        gems: (prev.gems ?? 0) + gemsAward,
        cargoAirship: {
          ...prev.cargoAirship,
          status: 'in_flight',
          departedAt: currentNow,
          returnsAt: currentNow + prev.cargoAirship.flightDurationMs,
        },
        stats: {
          ...prev.stats,
          airshipsSent: (prev.stats.airshipsSent ?? 0) + 1,
        },
      };
    });

    setOverlayModal(null);
    pushScreenFloat(`+${launchGems} Cristais!`, 'sky');
    pushToast(
      `Dirigível decolou! (+${launchGems} Cristais)`,
      `Retorna em ${Math.round(ship.flightDurationMs / 1000)}s com Parafusos e Placas de Metal!`,
      'success'
    );
  };

  const handleClaimAirship = () => {
    const ship = gameState.cargoAirship;
    if (ship.status !== 'ready_to_claim') return;

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, ship.rewards)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere alguns espaços no Silo antes de descarregar a Nave.',
        'warning'
      );
      setOverlayModal('silo');
      return;
    }

    // 60% guaranteed chance to find an uncollected Old World Artifact in the Airship Chest!
    let foundAirshipArtifact: ArtifactId | null = null;
    let completedAirshipArtifact = false;
    if (Math.random() < 0.6) {
      const rolledArt = rollExpeditionArtifact('rare', gameState.museumArtifacts);
      foundAirshipArtifact = rolledArt.artifactId;
      completedAirshipArtifact = rolledArt.completedNow;
    }

    const boostedShipCaps = applyMuseumCapsBonus(
      ship.rewards.caps ?? 0,
      gameState.museumArtifacts
    );
    const displayRewards: Partial<Record<ItemId, number>> = {
      ...ship.rewards,
      ...(ship.rewards.caps ? { caps: boostedShipCaps } : {}),
    };
    const xpDisplay = applyLeaderXpBonus(
      ship.rewardXp,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    sfx.questComplete();
    if (completedAirshipArtifact) {
      window.setTimeout(() => sfx.levelUp(), 160);
    } else if (foundAirshipArtifact) {
      window.setTimeout(() => sfx.upgrade(), 140);
    }
    const currentNow = Date.now();

    setGameState((prev) => {
      const curShip = prev.cargoAirship;
      if (curShip.status !== 'ready_to_claim') return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, curShip.rewards)) return prev;

      let nextMuseum = prev.museumArtifacts
        ? { ...prev.museumArtifacts }
        : createInitialMuseumArtifacts();
      if (foundAirshipArtifact) {
        const cfg = ARTIFACTS[foundAirshipArtifact];
        nextMuseum = {
          ...nextMuseum,
          [foundAirshipArtifact]: Math.min(
            cfg.requiredFragments,
            (nextMuseum[foundAirshipArtifact] ?? 0) + 1
          ),
        };
      }

      const xpRes = applyXpAndLevelUps(
        { ...prev, museumArtifacts: nextMuseum },
        curShip.rewardXp,
        currentNow
      );
      const shipCaps = applyMuseumCapsBonus(curShip.rewards.caps ?? 0, nextMuseum);
      const nextInv = addItems(prev.inventory, {
        ...curShip.rewards,
        caps: shipCaps + xpRes.bonusCaps,
      });

      return {
        ...prev,
        inventory: nextInv,
        museumArtifacts: nextMuseum,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        cargoAirship: generateCargoAirship(xpRes.level),
        stats: {
          ...prev.stats,
          artifactsFound:
            (prev.stats.artifactsFound ?? 0) + (foundAirshipArtifact ? 1 : 0),
        },
      };
    });

    const summary = Object.entries(displayRewards)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    pushScreenFloat(`+${xpDisplay} XP · Carga Resgatada!`, 'sky');
    pushToast('Carga do Dirigível recebida!', summary, 'success');

    if (foundAirshipArtifact) {
      const artCfg = ARTIFACTS[foundAirshipArtifact];
      const nextCount = Math.min(
        artCfg.requiredFragments,
        (gameState.museumArtifacts?.[foundAirshipArtifact] ?? 0) + 1
      );
      if (completedAirshipArtifact) {
        pushToast(
          `Relíquia Completa no Baú do Dirigível: ${artCfg.name}!`,
          `Bônus permanente ativo no Museu: ${artCfg.bonusLabel}`,
          'success'
        );
      } else {
        pushToast(
          `Artefato do Dirigível: ${artCfg.name}!`,
          `Fragmento ${nextCount}/${artCfg.requiredFragments} adicionado ao Museu do Oásis!`,
          'info'
        );
      }
    }
  };

  // Silo / Warehouse Upgrade & Surplus Recycling Handlers
  const handleUpgradeSilo = () => {
    const maxLvl = GAME_BALANCE.economy.silo.maxLevel;
    if (gameState.siloLevel >= maxLvl) return;
    const cost = getSiloUpgradeCost(gameState.siloLevel, gameState.leaderId);
    if (!hasEnoughItems(gameState.inventory, cost)) {
      sfx.error();
      pushToast(
        'Peças insuficientes',
        'Envie a Nave de Carga ou complete Pedidos para obter Parafusos e Placas.',
        'warning'
      );
      return;
    }

    sfx.upgrade();
    const currentNow = Date.now();
    const nextLvl = gameState.siloLevel + 1;
    const xpGain = GAME_BALANCE.economy.silo.xpPerUpgrade;

    setGameState((prev) => {
      if (prev.siloLevel >= maxLvl) return prev;
      const curCost = getSiloUpgradeCost(prev.siloLevel, prev.leaderId);
      if (!hasEnoughItems(prev.inventory, curCost)) return prev;

      const xpRes = applyXpAndLevelUps(prev, xpGain, currentNow);
      let nextInv = subtractItems(prev.inventory, curCost);
      if (xpRes.bonusCaps > 0) {
        nextInv = addItems(nextInv, { caps: xpRes.bonusCaps });
      }

      return {
        ...prev,
        siloLevel: prev.siloLevel + 1,
        inventory: nextInv,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    pushToast(
      `Silo expandido para Nível ${nextLvl}!`,
      `Capacidade aumentada para ${getSiloCapacity(nextLvl)} espaços.`,
      'success'
    );
  };

  const handleRecycleItem = (itemId: ItemId, amount: number) => {
    if (!ITEMS[itemId]?.storesInSilo || (gameState.inventory[itemId] ?? 0) < amount) return;
    const capsGain = getRoadsideSellValue(itemId, amount);
    sfx.purchase();
    setGameState((prev) => {
      if ((prev.inventory[itemId] ?? 0) < amount) return prev;
      let nextInv = subtractItems(prev.inventory, { [itemId]: amount });
      nextInv = addItems(nextInv, { caps: capsGain });
      return { ...prev, inventory: nextInv };
    });
    pushScreenFloat(
      `+${capsGain} Caps (-${amount} ${ITEMS[itemId].shortName})`,
      'emerald'
    );
    if (amount >= 5) {
      pushToast(
        `Vendido na Banca do Silo!`,
        `-${amount} ${ITEMS[itemId].name} → +${capsGain} Caps (${amount} espaços liberados).`,
        'success'
      );
    }
  };

  const handleStartExpedition = (zoneId: ZoneId, survivorId: string) => {
    const zone = EXPEDITION_ZONES[zoneId];
    const survivor = gameState.survivors.find((s) => s.id === survivorId);
    if (!survivor || survivor.expeditionId || gameState.level < zone.requiredLevel) return;
    if (gameState.energy < zone.energyCost) {
      sfx.error();
      pushToast('Energia insuficiente', `Precisa de ${zone.energyCost} Energia.`, 'warning');
      return;
    }

    sfx.craftStart();
    const currentNow = Date.now();
    const expMult = getSurvivorExpeditionMultiplier(
      survivor,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    const durationMs = Math.max(6000, Math.round(zone.durationSec * 1000 * expMult));
    const expId = `exp_${currentNow}_${seqRef.current++}`;

    setGameState((prev) => {
      const targetSurv = prev.survivors.find((s) => s.id === survivorId);
      if (!targetSurv || targetSurv.expeditionId || prev.energy < zone.energyCost) return prev;

      const nextPlots = prev.plots.map((p) =>
        p.assignedSurvivorId === survivorId ? { ...p, assignedSurvivorId: null } : p
      );

      const nextSurvivors = prev.survivors.map((s) =>
        s.id === survivorId
          ? { ...s, expeditionId: expId, assignedPlotIndex: null }
          : s
      );

      const spent = spendEnergy(prev, zone.energyCost, currentNow);
      return {
        ...prev,
        energy: spent.energy,
        lastEnergyAt: spent.lastEnergyAt,
        plots: nextPlots,
        survivors: nextSurvivors,
        expeditions: [
          ...prev.expeditions,
          {
            id: expId,
            zoneId,
            survivorId,
            startedAt: currentNow,
            endsAt: currentNow + durationMs,
            durationMs,
          },
        ],
      };
    });

    pushScreenFloat(`-${zone.energyCost}⚡`, 'rose');
    pushToast(`${survivor.name} partiu!`, `Explorando ${zone.name}`, 'info');
    triggerTip('first_expedition_started');
  };

  const handleClaimExpedition = (expeditionId: string) => {
    const currentNow = Date.now();
    const exp = gameState.expeditions.find((e) => e.id === expeditionId);
    if (!exp || currentNow < exp.endsAt) return;

    const zone = EXPEDITION_ZONES[exp.zoneId];
    const survivor = gameState.survivors.find((s) => s.id === exp.survivorId);
    const survRarity = getSurvivorRarity(survivor);
    const isExplorer = survivor?.survivorClass === 'explorer';
    const extraLevelBonus = survivor ? Math.max(0, survivor.level - 1) * 0.04 : 0;
    const rarityBlueprintBonus =
      survRarity === 'epic' ? 0.2 : survRarity === 'rare' ? 0.1 : 0;
    const bpChance = Math.min(
      1,
      zone.blueprintChance + (isExplorer ? 0.2 : 0) + rarityBlueprintBonus + extraLevelBonus
    );

    const rewards: Partial<Record<ItemId, number>> = { ...zone.guaranteedRewards };
    const extraScrap = Math.floor(Math.random() * (zone.bonusScrapMax + 1));
    if (extraScrap > 0) {
      rewards.scrap = (rewards.scrap ?? 0) + extraScrap;
    }
    if (rewards.scrap) {
      rewards.scrap = applyLeaderScrapBonus(rewards.scrap, gameState.leaderId);
    }
    if (rewards.water) {
      rewards.water = applyLeaderWaterBonus(
        rewards.water,
        gameState.leaderId,
        gameState.museumArtifacts
      );
    }
    if (Math.random() < bpChance) {
      rewards.blueprint = (rewards.blueprint ?? 0) + 1;
    }
    if (survRarity === 'epic') {
      if (!rewards.blueprint) {
        rewards.blueprint = 1;
      } else {
        rewards.scrap = (rewards.scrap ?? 0) + 2;
      }
    }

    // Roll Old World Artifact fragment for Museu do Oásis
    const artifactChance = getExpeditionArtifactChance(
      exp.zoneId,
      survivor,
      gameState.museumArtifacts
    );
    const gotArtifactRoll = artifactChance > 0 && Math.random() < artifactChance;
    let foundArtifactId: ArtifactId | null = null;
    let completedArtifactNow = false;
    let duplicateRelicCaps = 0;

    if (gotArtifactRoll) {
      const rolled = rollExpeditionArtifact(zone.zoneRarity, gameState.museumArtifacts);
      if (rolled.artifactId) {
        foundArtifactId = rolled.artifactId;
        completedArtifactNow = rolled.completedNow;
      } else {
        duplicateRelicCaps = 35;
        rewards.caps = (rewards.caps ?? 0) + duplicateRelicCaps;
      }
    }

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, rewards)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere espaços no Silo antes de resgatar o saque da expedição.',
        'warning'
      );
      setOverlayModal('silo');
      return;
    }

    const xpDisplay = applyLeaderXpBonus(
      zone.xp,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    sfx.questComplete();
    if (completedArtifactNow) {
      window.setTimeout(() => sfx.levelUp(), 160);
    } else if (foundArtifactId) {
      window.setTimeout(() => sfx.upgrade(), 140);
    }

    setGameState((prev) => {
      const target = prev.expeditions.find((e) => e.id === expeditionId);
      const nowTick = Date.now();
      if (!target || nowTick < target.endsAt) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, rewards)) return prev;

      let nextMuseum = prev.museumArtifacts
        ? { ...prev.museumArtifacts }
        : createInitialMuseumArtifacts();

      if (foundArtifactId) {
        const cfg = ARTIFACTS[foundArtifactId];
        nextMuseum = {
          ...nextMuseum,
          [foundArtifactId]: Math.min(
            cfg.requiredFragments,
            (nextMuseum[foundArtifactId] ?? 0) + 1
          ),
        };
      }

      // Sync generator speeds if a global efficiency artifact was just completed
      let nextPlots = prev.plots;
      if (completedArtifactNow) {
        nextPlots = prev.plots.map((p) => {
          if (p.generator && p.buildingId) {
            const bCfg = BUILDINGS[p.buildingId];
            if (bCfg.generatorIntervalSec) {
              const sup = p.assignedSurvivorId
                ? prev.survivors.find((s) => s.id === p.assignedSurvivorId)
                : undefined;
              const mult = getBuildingSpeedMultiplier(
                p.buildingId,
                sup,
                prev.plots,
                getPlotLevel(p),
                prev.leaderId,
                getPlotRarity(p),
                nextMuseum
              );
              return {
                ...p,
                generator: {
                  ...p.generator,
                  cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
                },
              };
            }
          }
          return p;
        });
      }

      const xpRes = applyXpAndLevelUps(
        { ...prev, museumArtifacts: nextMuseum, plots: nextPlots },
        zone.xp,
        nowTick
      );
      const nextInv = addItems(prev.inventory, {
        ...rewards,
        caps: (rewards.caps ?? 0) + xpRes.bonusCaps,
      });

      return {
        ...prev,
        inventory: nextInv,
        plots: nextPlots,
        museumArtifacts: nextMuseum,
        expeditions: prev.expeditions.filter((e) => e.id !== expeditionId),
        survivors: prev.survivors.map((s) =>
          s.id === target.survivorId ? { ...s, expeditionId: null } : s
        ),
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        stats: {
          ...prev.stats,
          expeditionsCompleted: prev.stats.expeditionsCompleted + 1,
          artifactsFound: (prev.stats.artifactsFound ?? 0) + (foundArtifactId ? 1 : 0),
        },
      };
    });

    const summary = Object.entries(rewards)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    pushScreenFloat(`+${xpDisplay} XP · ${summary}`, 'sky');
    pushToast(`Expedição concluída: ${zone.name}`, summary, 'success');

    if (foundArtifactId) {
      const artCfg = ARTIFACTS[foundArtifactId];
      const nextCount = Math.min(
        artCfg.requiredFragments,
        (gameState.museumArtifacts?.[foundArtifactId] ?? 0) + 1
      );
      if (completedArtifactNow) {
        pushToast(
          `Relíquia Completa: ${artCfg.name}!`,
          `Bônus permanente ativo no Museu: ${artCfg.bonusLabel}`,
          'success'
        );
      } else {
        pushToast(
          `Artefato do Velho Mundo: ${artCfg.name}`,
          `Fragmento ${nextCount}/${artCfg.requiredFragments} coletado para o Museu do Oásis!`,
          'info'
        );
      }
    } else if (duplicateRelicCaps > 0) {
      pushToast(
        'Museu 100% Completo!',
        `Relíquia extra convertida em +${duplicateRelicCaps} Caps.`,
        'info'
      );
    }
  };

  const handleQuickRecoverEnergy = () => {
    if (gameState.energy >= gameState.maxEnergy) {
      pushToast('Energia já está no máximo!', undefined, 'info');
      return;
    }

    const hasBread = gameState.inventory.bread > 0;
    const hasTomato = gameState.inventory.tomato > 0;
    const waterCost = GAME_BALANCE.economy.waterConsumeCost;
    const hasWater = gameState.inventory.water >= waterCost;

    if (!hasBread && !hasTomato && !hasWater) {
      sfx.error();
      pushToast(
        'Sem Comida ou Água suficiente',
        'Use "Vasculhar (0⚡)" no canto inferior esquerdo para recuperar recursos grátis.',
        'warning'
      );
      return;
    }

    let itemUsed: ItemId = 'bread';
    let itemCost = 1;
    let gain = ITEMS.bread.edibleEnergy ?? 10;

    if (hasBread) {
      itemUsed = 'bread';
      itemCost = 1;
      gain = ITEMS.bread.edibleEnergy ?? 10;
    } else if (hasTomato) {
      itemUsed = 'tomato';
      itemCost = 1;
      gain = ITEMS.tomato.edibleEnergy ?? 5;
    } else {
      itemUsed = 'water';
      itemCost = waterCost;
      gain = GAME_BALANCE.economy.waterConsumeEnergyGain;
    }

    sfx.harvest();
    const currentNow = Date.now();
    setGameState((prev) => {
      if ((prev.inventory[itemUsed] ?? 0) < itemCost || prev.energy >= prev.maxEnergy) {
        return prev;
      }
      const nextEnergy = Math.min(prev.maxEnergy, prev.energy + gain);
      return {
        ...prev,
        inventory: subtractItems(prev.inventory, { [itemUsed]: itemCost }),
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= prev.maxEnergy ? currentNow : prev.lastEnergyAt,
      };
    });

    setEnergyFlash(`+${gain} Energia`);
    window.setTimeout(() => setEnergyFlash(null), 1300);
    pushScreenFloat(`+${gain} Energia`, 'emerald');
    pushToast(
      `Consumiu ${itemCost} ${ITEMS[itemUsed].shortName}`,
      `+${gain} Energia restaurada`,
      'success'
    );
  };

  const handleEmergencyScavenge = (e: React.MouseEvent<HTMLButtonElement>) => {
    const currentNow = Date.now();
    const cooldownMs = GAME_BALANCE.economy.emergencyScavengeCooldownMs;
    if (currentNow < gameState.lastScavengeAt + cooldownMs) {
      sfx.error();
      return;
    }

    const rw = GAME_BALANCE.economy.emergencyScavengeRewards;
    const scrapGain = applyLeaderScrapBonus(rw.scrap, gameState.leaderId);
    const waterGain = applyLeaderWaterBonus(
      rw.water,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    const lowEnergyBonus = gameState.energy < 5 ? rw.lowEnergyBonus : 0;

    sfx.scavenge();
    setGameState((prev) => {
      if (Date.now() < prev.lastScavengeAt + cooldownMs) return prev;
      const bonusEnergy = prev.energy < 5 ? rw.lowEnergyBonus : 0;
      const nextEnergy = Math.min(prev.maxEnergy, prev.energy + bonusEnergy);
      return {
        ...prev,
        lastScavengeAt: currentNow,
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= prev.maxEnergy ? currentNow : prev.lastEnergyAt,
        inventory: addItems(prev.inventory, {
          scrap: applyLeaderScrapBonus(rw.scrap, prev.leaderId),
          water: applyLeaderWaterBonus(rw.water, prev.leaderId, prev.museumArtifacts),
          caps: rw.caps,
        }),
      };
    });

    if (lowEnergyBonus > 0) {
      setEnergyFlash(`+${lowEnergyBonus} Energia`);
      window.setTimeout(() => setEnergyFlash(null), 1300);
    }

    pushScreenFloat(
      `+${scrapGain} Sucata · +${waterGain} Água${lowEnergyBonus > 0 ? ` · +${lowEnergyBonus}⚡` : ''}`,
      'amber',
      { x: e.clientX, y: e.clientY }
    );
    pushToast(
      'Arredores vasculhados!',
      `+${scrapGain} Sucata · +${waterGain} Água · +${rw.caps} Caps${
        lowEnergyBonus > 0 ? ` · +${lowEnergyBonus} Energia` : ''
      }`,
      'success'
    );
  };

  const handleCollectStormDeposit = (plotIndex: number) => {
    const plot = gameState.plots[plotIndex];
    if (!plot?.stormDeposit) return;

    const scrapGain = applyLeaderScrapBonus(plot.stormDeposit.scrap, gameState.leaderId);
    const { caps } = plot.stormDeposit;
    sfx.scavenge();

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target?.stormDeposit) return prev;
      const nextPlots = [...prev.plots];
      nextPlots[plotIndex] = { ...target, stormDeposit: null };
      return {
        ...prev,
        plots: nextPlots,
        inventory: addItems(prev.inventory, {
          scrap: applyLeaderScrapBonus(target.stormDeposit.scrap, prev.leaderId),
          caps: target.stormDeposit.caps,
        }),
      };
    });

    pushMultiFloat(plotIndex, [
      { text: `+${scrapGain} Sucata`, tone: 'amber' },
      { text: `+${caps} Caps`, tone: 'emerald' },
    ]);
  };

  const handleEventAction = (e: React.MouseEvent<HTMLButtonElement>) => {
    const evt = gameState.activeEvent;
    if (!evt || evt.type === 'sandstorm') return;
    if (evt.cost && !hasEnoughItems(gameState.inventory, evt.cost)) {
      sfx.error();
      pushToast('Recursos insuficientes', 'Faltam itens para atender o evento.', 'warning');
      return;
    }

    sfx.questComplete();
    const currentNow = Date.now();
    const xpDisplay = evt.rewardXp
      ? applyLeaderXpBonus(evt.rewardXp, gameState.leaderId, gameState.museumArtifacts)
      : 0;

    setGameState((prev) => {
      const active = prev.activeEvent;
      if (!active || active.type === 'sandstorm') return prev;
      if (active.cost && !hasEnoughItems(prev.inventory, active.cost)) return prev;

      const xpRes = applyXpAndLevelUps(prev, active.rewardXp ?? 0, currentNow);
      let nextInv = active.cost ? subtractItems(prev.inventory, active.cost) : { ...prev.inventory };
      const gains: Partial<Record<ItemId, number>> = { ...(active.reward ?? {}) };
      if (xpRes.bonusCaps > 0) {
        gains.caps = (gains.caps ?? 0) + xpRes.bonusCaps;
      }
      nextInv = addItems(nextInv, gains);

      return {
        ...prev,
        inventory: nextInv,
        gems: (prev.gems ?? 0) + xpRes.bonusGems,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
        activeEvent: null,
        nextEventInMs: rollNextEventDelayMs(),
      };
    });

    const rewardSummary = evt.reward
      ? Object.entries(evt.reward)
          .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
          .join(' · ')
      : '';
    pushScreenFloat(
      `${rewardSummary}${xpDisplay > 0 ? ` · +${xpDisplay} XP` : ''}`,
      'emerald',
      { x: e.clientX, y: e.clientY }
    );
    pushToast(
      evt.type === 'nomad_trader' ? 'Troca concluída com o Nômade!' : 'Viajante acolhido na base!',
      rewardSummary,
      'success'
    );
  };

  const handleDismissEvent = () => {
    sfx.click();
    setGameState((prev) => ({
      ...prev,
      activeEvent: null,
      nextEventInMs: rollNextEventDelayMs(),
    }));
  };

  const handleTileClick = (index: number) => {
    const plot = gameState.plots[index];
    if (!plot) return;

    setInspectEmptyFarmPlot(null);

    if (plot.stormDeposit && !pendingBuildId) {
      handleCollectStormDeposit(index);
      setSelectedPlotIndex(index);
      return;
    }

    if (pendingBuildId) {
      if (canReplacePlotWithAdvancedBuilding(plot, pendingBuildId)) {
        handleBuildOnPlot(index, pendingBuildId);
      } else {
        sfx.error();
        pushToast(
          isAdvancedBuilding(pendingBuildId)
            ? 'Escolha um terreno limpo ou Horta/Coletor'
            : 'Escolha um terreno limpo',
          isAdvancedBuilding(pendingBuildId)
            ? 'Estruturas avançadas podem ser construídas em lotes vazios ou evoluir Hortas e Coletores.'
            : 'Lotes com entulho ou prédios não aceitam construção.',
          'warning'
        );
      }
      return;
    }

    // One-tap collect/harvest if ready!
    if (plot.crop && now >= plot.crop.endsAt) {
      handleHarvestCrop(index);
      setSelectedPlotIndex(index);
      return;
    }
    const adv = advancePlotCraftQueue(
      plot,
      now,
      gameState.leaderId,
      gameState.museumArtifacts
    );
    if ((adv.plot.readyCrafts?.length ?? 0) > 0) {
      handleCollectReadyCrafts(index);
      setSelectedPlotIndex(index);
      return;
    }
    if (plot.generator && plot.generator.storedCycles > 0) {
      handleCollectGenerator(index);
      setSelectedPlotIndex(index);
      return;
    }

    sfx.click();
    setSelectedPlotIndex(index);
  };

  const handleLandmarkClick = (landmarkId: BaseLandmarkId) => {
    sfx.click();
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    if (landmarkId === 'order_board') {
      setQuestSection('orders');
    }
    setOverlayModal(landmarkId);
  };

  const handleCornerAction = (action: CornerActionId) => {
    sfx.click();
    setSelectedPlotIndex(null);
    setInspectEmptyFarmPlot(null);
    if (action === 'build') {
      setBuildTargetPlot(null);
      setOverlayModal((m) => (m === 'build' ? null : 'build'));
    } else if (action === 'silo') {
      setOverlayModal((m) => (m === 'silo' ? null : 'silo'));
    } else if (action === 'survivors') {
      setOverlayModal((m) => (m === 'survivors' ? null : 'survivors'));
    } else if (action === 'shop') {
      setOverlayModal((m) => (m === 'shop' ? null : 'shop'));
    }
  };

  // WidiLand Shop ("Empório do Oásis") Handlers
  const handleBuyShopCapsule = (mode: 'standard' | 'elite'): SurvivorState | null => {
    const capacity = computeSurvivorCapacity(gameState.plots);
    if (gameState.survivors.length >= capacity) {
      sfx.error();
      pushToast('Sem vagas no Abrigo', 'Construa ou melhore um Abrigo Reforçado.', 'warning');
      return null;
    }

    const useGems = mode === 'elite';
    const costAmount = useGems
      ? SHOP_CONFIG.eliteCapsule.gemsCost
      : SHOP_CONFIG.standardCapsule.capsCost;

    if (useGems ? (gameState.gems ?? 0) < costAmount : gameState.inventory.caps < costAmount) {
      sfx.error();
      pushToast(
        useGems ? 'Cristais insuficientes' : 'Caps insuficientes',
        useGems
          ? `Precisa de ${costAmount} Cristais para a Cápsula de Elite.`
          : `Precisa de ${costAmount} Caps para a Cápsula Padrão.`,
        'warning'
      );
      return null;
    }

    const existingNames = new Set(gameState.survivors.map((s) => s.name));
    const rolled = rollShopCapsuleSurvivor(mode, existingNames, gameState.survivors.length);
    const initialStars = rolled.rarity === 'epic' ? 3 : rolled.rarity === 'rare' ? 2 : 1;
    const newSurvivor: SurvivorState = {
      id: `surv_${Date.now()}_${seqRef.current++}`,
      name: rolled.name,
      survivorClass: rolled.survivorClass,
      rarity: rolled.rarity,
      level: 1,
      stars: initialStars,
      assignedPlotIndex: null,
      expeditionId: null,
    };

    // Elite Capsule grants a 60% chance to also discover an uncollected Museum Artifact!
    let foundEliteArtifact: ArtifactId | null = null;
    let completedEliteArtifact = false;
    if (mode === 'elite' && Math.random() < 0.6) {
      const rolledArt = rollExpeditionArtifact('epic', gameState.museumArtifacts);
      foundEliteArtifact = rolledArt.artifactId;
      completedEliteArtifact = rolledArt.completedNow;
    }

    sfx.purchase();
    if (rolled.rarity === 'epic' || completedEliteArtifact) {
      window.setTimeout(() => sfx.levelUp(), 160);
    } else if (rolled.rarity === 'rare' || foundEliteArtifact) {
      window.setTimeout(() => sfx.questComplete(), 160);
    }

    setGameState((prev) => {
      if (prev.survivors.length >= computeSurvivorCapacity(prev.plots)) return prev;
      if (useGems && (prev.gems ?? 0) < costAmount) return prev;
      if (!useGems && prev.inventory.caps < costAmount) return prev;

      let nextMuseum = prev.museumArtifacts
        ? { ...prev.museumArtifacts }
        : createInitialMuseumArtifacts();
      if (foundEliteArtifact) {
        const cfg = ARTIFACTS[foundEliteArtifact];
        nextMuseum = {
          ...nextMuseum,
          [foundEliteArtifact]: Math.min(
            cfg.requiredFragments,
            (nextMuseum[foundEliteArtifact] ?? 0) + 1
          ),
        };
      }

      const maxEnergy = computeMaxEnergy(prev.level, prev.plots, nextMuseum);

      return {
        ...prev,
        gems: useGems ? (prev.gems ?? 0) - costAmount : prev.gems ?? 0,
        inventory: useGems
          ? prev.inventory
          : subtractItems(prev.inventory, { caps: costAmount }),
        survivors: [...prev.survivors, newSurvivor],
        museumArtifacts: nextMuseum,
        maxEnergy,
        stats: {
          ...prev.stats,
          artifactsFound:
            (prev.stats.artifactsFound ?? 0) + (foundEliteArtifact ? 1 : 0),
        },
      };
    });

    const rarityLabel = RARITIES.meta[rolled.rarity].charLabel;
    pushScreenFloat(
      `+${rolled.name} (${rarityLabel} · ${initialStars}★)!`,
      rolled.rarity === 'epic' ? 'sky' : 'emerald'
    );
    pushToast(
      `Cápsula aberta: ${rolled.name} (${rarityLabel} · ${initialStars}★)!`,
      `${SURVIVOR_CLASSES[rolled.survivorClass].label} · ${RARITIES.meta[rolled.rarity].charDesc}`,
      rolled.rarity === 'common' ? 'info' : 'success'
    );

    if (foundEliteArtifact) {
      const artCfg = ARTIFACTS[foundEliteArtifact];
      const nextCount = Math.min(
        artCfg.requiredFragments,
        (gameState.museumArtifacts?.[foundEliteArtifact] ?? 0) + 1
      );
      if (completedEliteArtifact) {
        pushToast(
          `Relíquia Completa na Cápsula de Elite: ${artCfg.name}!`,
          `Bônus permanente ativo no Museu: ${artCfg.bonusLabel}`,
          'success'
        );
      } else {
        pushToast(
          `Artefato na Cápsula de Elite: ${artCfg.name}!`,
          `Fragmento ${nextCount}/${artCfg.requiredFragments} adicionado ao Museu do Oásis!`,
          'info'
        );
      }
    }
    return newSurvivor;
  };

  const handleBuyBuilderChest = (): boolean => {
    const { capsCost, count, pool } = SHOP_CONFIG.builderChest;
    if (gameState.inventory.caps < capsCost) {
      sfx.error();
      pushToast('Caps insuficientes', `Precisa de ${capsCost} Caps.`, 'warning');
      return false;
    }

    const gains: Partial<Record<ItemId, number>> = {};
    for (let i = 0; i < count; i += 1) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      gains[picked] = (gains[picked] ?? 0) + 1;
    }

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, gains)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere 3 espaços no Silo antes de abrir o Baú de Construtor.',
        'warning'
      );
      return false;
    }

    // 60% chance to also uncover an uncollected Old World Artifact fragment for the Oasis Museum!
    let foundChestArtifact: ArtifactId | null = null;
    let completedChestArtifact = false;
    if (Math.random() < 0.6) {
      const rolledArt = rollExpeditionArtifact('rare', gameState.museumArtifacts);
      foundChestArtifact = rolledArt.artifactId;
      completedChestArtifact = rolledArt.completedNow;
    }

    sfx.purchase();
    setGameState((prev) => {
      if (prev.inventory.caps < capsCost) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, gains)) return prev;
      let nextInv = subtractItems(prev.inventory, { caps: capsCost });
      nextInv = addItems(nextInv, gains);

      let nextMuseum = prev.museumArtifacts
        ? { ...prev.museumArtifacts }
        : createInitialMuseumArtifacts();
      if (foundChestArtifact) {
        const cfg = ARTIFACTS[foundChestArtifact];
        nextMuseum = {
          ...nextMuseum,
          [foundChestArtifact]: Math.min(
            cfg.requiredFragments,
            (nextMuseum[foundChestArtifact] ?? 0) + 1
          ),
        };
      }

      const maxEnergy = computeMaxEnergy(prev.level, prev.plots, nextMuseum);

      return {
        ...prev,
        inventory: nextInv,
        museumArtifacts: nextMuseum,
        maxEnergy,
        stats: {
          ...prev.stats,
          artifactsFound:
            (prev.stats.artifactsFound ?? 0) + (foundChestArtifact ? 1 : 0),
        },
      };
    });

    const summary = Object.entries(gains)
      .map(([id, amt]) => `+${amt} ${ITEMS[id as ItemId].shortName}`)
      .join(' · ');
    pushScreenFloat(summary, 'sky');
    pushToast('Baú de Construtor aberto!', summary, 'success');

    if (foundChestArtifact) {
      const artCfg = ARTIFACTS[foundChestArtifact];
      if (completedChestArtifact) {
        window.setTimeout(() => sfx.levelUp(), 160);
        pushToast(
          `Relíquia Completa no Baú: ${artCfg.name}!`,
          `Bônus permanente ativo no Museu: ${artCfg.bonusLabel}`,
          'success'
        );
      } else {
        pushToast(
          `Fragmento de Relíquia no Baú: ${artCfg.name}!`,
          'Confira o progresso no Museu de Relíquias do Oásis.',
          'info'
        );
      }
    }
    return true;
  };

  const handleClaimDailyShopGift = (): boolean => {
    const currentNow = Date.now();
    const { cooldownMs, caps, energy, materialPool } = SHOP_CONFIG.dailyGift;
    if (currentNow < (gameState.lastShopGiftAt ?? 0) + cooldownMs) {
      sfx.error();
      return false;
    }

    const pickedMat = materialPool[Math.floor(Math.random() * materialPool.length)];
    const gains: Partial<Record<ItemId, number>> = { caps, [pickedMat]: 1 };

    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, { [pickedMat]: 1 })) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        'Libere 1 espaço no Silo para resgatar o material do Regalo.',
        'warning'
      );
      return false;
    }

    sfx.purchase();
    setGameState((prev) => {
      if (currentNow < (prev.lastShopGiftAt ?? 0) + cooldownMs) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, { [pickedMat]: 1 })) return prev;
      const nextEnergy = prev.energy + energy;
      return {
        ...prev,
        lastShopGiftAt: currentNow,
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= prev.maxEnergy ? currentNow : prev.lastEnergyAt,
        inventory: addItems(prev.inventory, gains),
      };
    });

    setEnergyFlash(`+${energy} Energia`);
    window.setTimeout(() => setEnergyFlash(null), 1300);
    pushScreenFloat(`+${caps} Caps · +${energy}⚡ · +1 ${ITEMS[pickedMat].shortName}`, 'emerald');
    pushToast(
      'Regalo Diário resgatado!',
      `+${caps} Caps · +${energy} Energia · +1 ${ITEMS[pickedMat].name}`,
      'success'
    );
    return true;
  };

  const handleBuyEnergyTonic = (payment: 'caps' | 'gems'): boolean => {
    const { capsCost, gemsCost, energyGain } = SHOP_CONFIG.energyTonic;
    if (payment === 'caps' ? gameState.inventory.caps < capsCost : (gameState.gems ?? 0) < gemsCost) {
      sfx.error();
      pushToast(
        payment === 'caps' ? 'Caps insuficientes' : 'Cristais insuficientes',
        'Sem saldo para o Tônico Energético.',
        'warning'
      );
      return false;
    }

    sfx.purchase();
    const currentNow = Date.now();
    setGameState((prev) => {
      if (payment === 'caps' && prev.inventory.caps < capsCost) return prev;
      if (payment === 'gems' && (prev.gems ?? 0) < gemsCost) return prev;
      const nextEnergy = prev.energy + energyGain;
      return {
        ...prev,
        gems: payment === 'gems' ? (prev.gems ?? 0) - gemsCost : prev.gems ?? 0,
        inventory:
          payment === 'caps'
            ? subtractItems(prev.inventory, { caps: capsCost })
            : prev.inventory,
        energy: nextEnergy,
        lastEnergyAt: nextEnergy >= prev.maxEnergy ? currentNow : prev.lastEnergyAt,
      };
    });

    setEnergyFlash(`+${energyGain} Energia`);
    window.setTimeout(() => setEnergyFlash(null), 1300);
    pushScreenFloat(`+${energyGain}⚡ Energia!`, 'emerald');
    pushToast('Tônico Energético aplicado!', `+${energyGain} Energia restaurada.`, 'success');
    return true;
  };

  const handleBuySuperFertilizer = (): boolean => {
    const currentNow = Date.now();
    const { capsCost } = SHOP_CONFIG.superFertilizer;
    const activeCount = gameState.plots.filter(
      (p) => p.crop && currentNow < p.crop.endsAt - 1200
    ).length;

    if (activeCount === 0) {
      sfx.error();
      pushToast('Nenhuma plantação crescendo', 'Plante em um lote antes de aplicar.', 'info');
      return false;
    }
    if (gameState.inventory.caps < capsCost) {
      sfx.error();
      pushToast('Caps insuficientes', `Precisa de ${capsCost} Caps.`, 'warning');
      return false;
    }

    sfx.purchase();
    setGameState((prev) => {
      if (prev.inventory.caps < capsCost) return prev;
      const tickNow = Date.now();
      let updatedAny = false;
      const nextPlots = prev.plots.map((p) => {
        if (!p.crop || tickNow >= p.crop.endsAt - 1200) return p;
        updatedAny = true;
        const remMs = Math.max(0, p.crop.endsAt - tickNow);
        const newRem = Math.max(1000, Math.round(remMs * 0.5));
        const reduction = remMs - newRem;
        return {
          ...p,
          crop: {
            ...p.crop,
            plantedAt: p.crop.plantedAt - reduction,
            endsAt: tickNow + newRem,
          },
        };
      });
      if (!updatedAny) return prev;
      return {
        ...prev,
        inventory: subtractItems(prev.inventory, { caps: capsCost }),
        plots: nextPlots,
      };
    });

    pushScreenFloat('Super Fertilizante! (-50% tempo)', 'emerald');
    pushToast(
      'Super Fertilizante aplicado!',
      `${activeCount} plantação(ões) acelerada(s) em 50%.`,
      'success'
    );
    return true;
  };

  const handleBuyMaterialPack = (packId: 'bolts' | 'metalPlates' | 'mechParts'): boolean => {
    const cfg = SHOP_CONFIG.materialPacks[packId];
    if (gameState.inventory.caps < cfg.capsCost) {
      sfx.error();
      pushToast('Caps insuficientes', `Precisa de ${cfg.capsCost} Caps.`, 'warning');
      return false;
    }
    const gains: Partial<Record<ItemId, number>> = { [cfg.itemId]: cfg.amount };
    if (!canFitInSilo(gameState.inventory, gameState.siloLevel, gains)) {
      sfx.error();
      pushToast(
        'Armazém / Silo cheio!',
        `Libere ${cfg.amount} espaços no Silo para receber ${ITEMS[cfg.itemId].name}.`,
        'warning'
      );
      return false;
    }

    sfx.purchase();
    setGameState((prev) => {
      if (prev.inventory.caps < cfg.capsCost) return prev;
      if (!canFitInSilo(prev.inventory, prev.siloLevel, gains)) return prev;
      let nextInv = subtractItems(prev.inventory, { caps: cfg.capsCost });
      nextInv = addItems(nextInv, gains);
      return { ...prev, inventory: nextInv };
    });

    pushScreenFloat(`+${cfg.amount} ${ITEMS[cfg.itemId].shortName}`, 'sky');
    pushToast('Material adquirido!', `+${cfg.amount} ${ITEMS[cfg.itemId].name} no Silo.`, 'success');
    return true;
  };

  const handleBuyLandEvolution = (
    plotIndex: number,
    targetRarity: 'rare' | 'epic',
    payment: 'caps' | 'gems'
  ): boolean => {
    const plot = gameState.plots[plotIndex];
    const expectedCurrent = targetRarity === 'rare' ? 'common' : 'rare';
    if (!plot || plot.kind === 'rubble' || getPlotRarity(plot) !== expectedCurrent) {
      sfx.error();
      pushToast('Lote inválido', 'Selecione um lote compatível para evoluir.', 'warning');
      return false;
    }

    const useGems = targetRarity === 'epic' || payment === 'gems';
    const costAmount =
      targetRarity === 'rare'
        ? useGems
          ? SHOP_CONFIG.rareLandCore.gemsCost
          : SHOP_CONFIG.rareLandCore.capsCost
        : SHOP_CONFIG.epicLandEssence.gemsCost;
    const xpGain =
      targetRarity === 'rare' ? SHOP_CONFIG.rareLandCore.xp : SHOP_CONFIG.epicLandEssence.xp;

    if (useGems ? (gameState.gems ?? 0) < costAmount : gameState.inventory.caps < costAmount) {
      sfx.error();
      pushToast(
        useGems ? 'Cristais insuficientes' : 'Caps insuficientes',
        'Saldo insuficiente para evoluir o solo.',
        'warning'
      );
      return false;
    }

    sfx.purchase();
    window.setTimeout(() => sfx.levelUp(), 160);
    const currentNow = Date.now();
    const xpDisplay = applyLeaderXpBonus(
      xpGain,
      gameState.leaderId,
      gameState.museumArtifacts
    );

    setGameState((prev) => {
      const target = prev.plots[plotIndex];
      if (!target || target.kind === 'rubble' || getPlotRarity(target) !== expectedCurrent) {
        return prev;
      }
      if (useGems && (prev.gems ?? 0) < costAmount) return prev;
      if (!useGems && prev.inventory.caps < costAmount) return prev;

      const nextPlots = [...prev.plots];
      let nextGenerator = target.generator;
      if (nextGenerator && target.buildingId) {
        const bCfg = BUILDINGS[target.buildingId];
        if (bCfg.generatorIntervalSec) {
          const sup = target.assignedSurvivorId
            ? prev.survivors.find((s) => s.id === target.assignedSurvivorId)
            : undefined;
          const mult = getBuildingSpeedMultiplier(
            target.buildingId,
            sup,
            nextPlots,
            getPlotLevel(target),
            prev.leaderId,
            targetRarity,
            prev.museumArtifacts
          );
          nextGenerator = {
            ...nextGenerator,
            cycleMs: Math.max(4500, Math.round(bCfg.generatorIntervalSec * 1000 * mult)),
          };
        }
      }

      nextPlots[plotIndex] = {
        ...target,
        rarity: targetRarity,
        generator: nextGenerator,
      };

      const xpRes = applyXpAndLevelUps({ ...prev, plots: nextPlots }, xpGain, currentNow);
      let nextInv = useGems
        ? prev.inventory
        : subtractItems(prev.inventory, { caps: costAmount });
      if (xpRes.bonusCaps > 0) {
        nextInv = addItems(nextInv, { caps: xpRes.bonusCaps });
      }
      const nextGems = (useGems ? (prev.gems ?? 0) - costAmount : prev.gems ?? 0) + xpRes.bonusGems;

      return {
        ...prev,
        inventory: nextInv,
        gems: nextGems,
        plots: nextPlots,
        level: xpRes.level,
        xp: xpRes.xp,
        maxEnergy: xpRes.maxEnergy,
        energy: xpRes.energy,
        lastEnergyAt: xpRes.lastEnergyAt,
      };
    });

    const nextLabel = RARITIES.meta[targetRarity].landLabel;
    pushScreenFloat(`Lote #${plotIndex + 1} → Terra ${nextLabel}! (+${xpDisplay} XP)`, 'sky');
    pushToast(
      `Lote #${plotIndex + 1} evoluído para Terra ${nextLabel}!`,
      RARITIES.meta[targetRarity].landDesc,
      'success'
    );
    return true;
  };

  const handleShopExchange = (
    exchangeId: 'scrapToCaps' | 'waterToCaps' | 'cropsToCaps' | 'capsToGems' | 'gemsToCaps'
  ): boolean => {
    const ex = SHOP_CONFIG.exchanges;

    let itemCost: Partial<Record<ItemId, number>> = {};
    let gemCost = 0;
    let capsGain = 0;
    let gemsGain = 0;
    let label = '';

    if (exchangeId === 'scrapToCaps') {
      itemCost = { scrap: ex.scrapToCaps.scrapCost };
      capsGain = ex.scrapToCaps.rewardCaps;
      label = `+${capsGain} Caps`;
    } else if (exchangeId === 'waterToCaps') {
      itemCost = { water: ex.waterToCaps.waterCost };
      capsGain = ex.waterToCaps.rewardCaps;
      label = `+${capsGain} Caps`;
    } else if (exchangeId === 'cropsToCaps') {
      itemCost = { wheat: ex.cropsToCaps.wheatCost, corn: ex.cropsToCaps.cornCost };
      capsGain = ex.cropsToCaps.rewardCaps;
      label = `+${capsGain} Caps`;
    } else if (exchangeId === 'capsToGems') {
      itemCost = { caps: ex.capsToGems.capsCost };
      gemsGain = ex.capsToGems.rewardGems;
      label = `+${gemsGain} Cristais`;
    } else {
      gemCost = ex.gemsToCaps.gemsCost;
      capsGain = ex.gemsToCaps.rewardCaps;
      label = `+${capsGain} Caps`;
    }

    if (!hasEnoughItems(gameState.inventory, itemCost) || (gameState.gems ?? 0) < gemCost) {
      sfx.error();
      pushToast('Saldo insuficiente', 'Verifique seus itens para realizar o câmbio.', 'warning');
      return false;
    }

    sfx.purchase();
    setGameState((prev) => {
      if (!hasEnoughItems(prev.inventory, itemCost) || (prev.gems ?? 0) < gemCost) return prev;
      let nextInv = subtractItems(prev.inventory, itemCost);
      if (capsGain > 0) {
        nextInv = addItems(nextInv, { caps: capsGain });
      }
      return {
        ...prev,
        inventory: nextInv,
        gems: (prev.gems ?? 0) - gemCost + gemsGain,
      };
    });

    pushScreenFloat(label, gemsGain > 0 ? 'sky' : 'amber');
    pushToast('Câmbio concluído!', label, 'success');
    return true;
  };

  if (screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        hasExistingSave={hasSavedSession}
        savedLevel={gameState.level}
        savedBaseName={gameState.baseName}
        savedLeaderId={gameState.leaderId}
        muted={gameState.muted}
        onToggleMute={handleToggleMute}
        onStartOrContinue={handleStartOrContinue}
        onNewGame={handleNewGame}
      />
    );
  }

  if (screen === 'CHARACTER_SELECT') {
    return (
      <>
        <CharacterSelectScreen
          muted={gameState.muted}
          onToggleMute={handleToggleMute}
          onConfirmLeader={handleConfirmLeader}
          onBackToTitle={() => {
            sfx.click();
            setScreen('TITLE_MENU');
          }}
        />
        <ToastOverlay
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const selectedPlot =
    selectedPlotIndex !== null ? gameState.plots[selectedPlotIndex] ?? null : null;

  const isEmptyFarmBubbleActive = Boolean(
    selectedPlot &&
      selectedPlot.kind === 'building' &&
      selectedPlot.buildingId === 'farm_plot' &&
      !selectedPlot.crop &&
      inspectEmptyFarmPlot !== selectedPlot.index
  );

  const showBuildingDrawer = Boolean(
    selectedPlot && !isEmptyFarmBubbleActive && !overlayModal
  );

  return (
    <div
      className="w-full max-w-full h-screen overflow-hidden overflow-x-hidden flex flex-col bg-[#22B8F7] text-[#4A2C11] select-none"
      onPointerDownCapture={(e) => {
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
      }}
    >
      <TopHud
        state={gameState}
        now={now}
        energyFlash={energyFlash}
        onToggleMute={handleToggleMute}
        onOpenPause={() => {
          sfx.click();
          setScreen('PAUSED');
        }}
        onQuickRecoverEnergy={handleQuickRecoverEnergy}
        onOpenShop={() => {
          sfx.click();
          setSelectedPlotIndex(null);
          setInspectEmptyFarmPlot(null);
          setOverlayModal((m) => (m === 'shop' ? null : 'shop'));
        }}
      />

      {/* Fullscreen WidiLand 3D Diorama Playfield (Always Mounted) */}
      <main className="w-full max-w-full flex-1 min-h-0 min-w-0 flex flex-col relative overflow-hidden overflow-x-hidden">
        <BaseGrid
          plots={gameState.plots}
          survivors={gameState.survivors}
          leaderId={gameState.leaderId}
          siloUsed={getSiloUsed(gameState.inventory)}
          siloCapacity={getSiloCapacity(gameState.siloLevel)}
          orders={gameState.orders}
          cargoAirship={gameState.cargoAirship}
          inventory={gameState.inventory}
          activeEvent={gameState.activeEvent}
          selectedPlotIndex={selectedPlotIndex}
          pendingBuildId={pendingBuildId}
          now={now}
          energy={gameState.energy}
          foodTotal={computeFoodTotal(gameState.inventory)}
          scrap={gameState.inventory.scrap}
          lastScavengeAt={gameState.lastScavengeAt}
          museumCompleted={getMuseumBonuses(gameState.museumArtifacts).completedCount}
          museumTotal={getMuseumBonuses(gameState.museumArtifacts).totalCount}
          floatingPopups={floatingPopups}
          onTileClick={handleTileClick}
          onLandmarkClick={handleLandmarkClick}
          onOpenMuseum={() => {
            sfx.click();
            setSelectedPlotIndex(null);
            setInspectEmptyFarmPlot(null);
            setQuestSection('museum');
            setOverlayModal('order_board');
          }}
          onPlantCrop={handlePlantCrop}
          onOpenPlotInspector={(idx) => {
            sfx.click();
            setSelectedPlotIndex(idx);
            setInspectEmptyFarmPlot(idx);
          }}
          onCloseSelection={() => {
            setSelectedPlotIndex(null);
            setInspectEmptyFarmPlot(null);
          }}
          onCancelPendingBuild={() => setPendingBuildId(null)}
          onEmergencyScavenge={handleEmergencyScavenge}
          onEventAction={handleEventAction}
          onDismissEvent={handleDismissEvent}
        />

        {showBuildingDrawer && selectedPlot && (
          <BuildingDrawer
            plot={selectedPlot}
            state={gameState}
            now={now}
            onClose={() => {
              setSelectedPlotIndex(null);
              setInspectEmptyFarmPlot(null);
            }}
            onClearRubble={handleClearRubble}
            onOpenBuildForPlot={(idx) => {
              sfx.click();
              setBuildTargetPlot(idx);
              setOverlayModal('build');
            }}
            onEvolveBuildingPlot={handleBuildOnPlot}
            onUpgradePlotRarity={handleUpgradePlotRarity}
            onPlantCrop={handlePlantCrop}
            onHarvestCrop={handleHarvestCrop}
            onSpeedUpPlot={handleSpeedUpPlot}
            onCollectGenerator={handleCollectGenerator}
            onEnqueueCraft={handleEnqueueCraft}
            onCancelQueuedCraft={handleCancelQueuedCraft}
            onCollectReadyCrafts={handleCollectReadyCrafts}
            onUpgradeBuilding={handleUpgradeBuilding}
            onAssignSurvivor={handleAssignSurvivor}
            onDemolishPlot={handleDemolishPlot}
            onCollectStormDeposit={handleCollectStormDeposit}
          />
        )}
      </main>

      <BottomNav
        siloUsed={getSiloUsed(gameState.inventory)}
        siloCapacity={getSiloCapacity(gameState.siloLevel)}
        survivorsCount={gameState.survivors.length}
        hasActiveBuildPlacement={Boolean(pendingBuildId)}
        isDailyGiftReady={now >= (gameState.lastShopGiftAt ?? 0) + SHOP_CONFIG.dailyGift.cooldownMs}
        onOpenAction={handleCornerAction}
      />

      {overlayModal === 'build' && (
        <BuildPanel
          state={gameState}
          targetPlotIndex={buildTargetPlot}
          onClose={() => {
            setOverlayModal(null);
            setBuildTargetPlot(null);
          }}
          onSelectBuilding={(buildingId) => {
            if (buildTargetPlot !== null) {
              handleBuildOnPlot(buildTargetPlot, buildingId);
            } else {
              sfx.click();
              setPendingBuildId(buildingId);
              setOverlayModal(null);
              pushToast(
                isAdvancedBuilding(buildingId)
                  ? 'Escolha um lote limpo ou Horta/Coletor para evoluir'
                  : 'Escolha um lote limpo',
                isAdvancedBuilding(buildingId)
                  ? `Clique em um lote vazio ou em uma Horta/Coletor existente para evoluir para ${BUILDINGS[buildingId].name} sem perder seu investimento.`
                  : `Clique no terreno onde deseja construir ${BUILDINGS[buildingId].name}.`,
                'info'
              );
            }
          }}
        />
      )}

      {overlayModal === 'survivors' && (
        <SurvivorsPanel
          state={gameState}
          onClose={() => setOverlayModal(null)}
          onAssignSurvivor={handleAssignSurvivor}
          onRadioRecruit={handleRadioRecruit}
          onTrainSurvivor={handleTrainSurvivor}
          onPromoteSurvivorStar={handlePromoteSurvivorStar}
          onGoToExpeditions={() => {
            sfx.click();
            setQuestSection('expeditions');
            setOverlayModal('order_board');
          }}
        />
      )}

      {overlayModal === 'silo' && (
        <SiloModal
          state={gameState}
          onClose={() => setOverlayModal(null)}
          onUpgradeSilo={handleUpgradeSilo}
          onRecycleItem={handleRecycleItem}
        />
      )}

      {overlayModal === 'order_board' && (
        <OrderBoardModal
          key={questSection}
          state={gameState}
          now={now}
          initialSection={questSection}
          onClose={() => setOverlayModal(null)}
          onFulfillOrder={handleFulfillOrder}
          onDiscardOrder={handleDiscardOrder}
          onOpenAirship={() => {
            sfx.click();
            setOverlayModal('airship');
          }}
          onStartExpedition={handleStartExpedition}
          onClaimExpedition={handleClaimExpedition}
        />
      )}

      {overlayModal === 'airship' && (
        <CargoAirshipModal
          state={gameState}
          now={now}
          onClose={() => setOverlayModal(null)}
          onPackCrate={handlePackAirshipCrate}
          onLaunchAirship={handleLaunchAirship}
          onClaimAirship={handleClaimAirship}
        />
      )}

      {overlayModal === 'shop' && (
        <ShopModal
          state={gameState}
          now={now}
          survivorCapacity={computeSurvivorCapacity(gameState.plots)}
          onClose={() => setOverlayModal(null)}
          onBuyCapsule={handleBuyShopCapsule}
          onBuyBuilderChest={handleBuyBuilderChest}
          onClaimDailyGift={handleClaimDailyShopGift}
          onBuyEnergyTonic={handleBuyEnergyTonic}
          onBuySuperFertilizer={handleBuySuperFertilizer}
          onBuyMaterialPack={handleBuyMaterialPack}
          onBuyLandEvolution={handleBuyLandEvolution}
          onShopExchange={handleShopExchange}
        />
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          state={gameState}
          onResume={() => {
            sfx.click();
            setScreen('PLAYING');
          }}
          onOpenMuseum={() => {
            sfx.click();
            setScreen('PLAYING');
            setSelectedPlotIndex(null);
            setInspectEmptyFarmPlot(null);
            setQuestSection('museum');
            setOverlayModal('order_board');
          }}
          onBackToTitle={handleSaveAndExitToTitle}
          onToggleMute={handleToggleMute}
          onResetSave={handleResetSave}
          onImportSave={handleImportSave}
          onImportJsonSave={handleImportJsonSave}
        />
      )}

      <SurvivalTipPopup
        tip={tipQueue.length > 0 ? SURVIVAL_TIPS[tipQueue[0]] : null}
        queueCount={Math.max(0, tipQueue.length - 1)}
        hasInspectorOpen={showBuildingDrawer}
        onDismiss={() => {
          sfx.click();
          setTipQueue((prev) => prev.slice(1));
        }}
      />

      {/* Screen-Coordinate Floating Feedback Popups */}
      <div className="fixed inset-0 z-50 pointer-events-none" aria-hidden="true">
        {screenPopups.map((pop) => (
          <div
            key={pop.id}
            style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
            className={`fixed whitespace-nowrap px-3 py-1 rounded-full border-2 font-mono-num text-xs font-extrabold shadow-xl anim-float-screen ${
              pop.tone === 'emerald'
                ? 'bg-emerald-500 border-emerald-900 text-white'
                : pop.tone === 'sky'
                  ? 'bg-sky-400 border-sky-900 text-sky-950'
                  : pop.tone === 'rose'
                    ? 'bg-rose-500 border-rose-900 text-white'
                    : 'bg-amber-300 border-[#8C5220] text-[#4A2C11]'
            }`}
          >
            {pop.text}
          </div>
        ))}
      </div>

      <ToastOverlay
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
