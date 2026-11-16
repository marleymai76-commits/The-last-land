import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Check,
  ClipboardList,
  LocateFixed,
  Moon,
  Plane,
  Settings2,
  Sun,
  Sunrise,
  Sunset,
  Timer,
  Warehouse,
  Wind,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BUILDINGS, CROPS, ITEMS, RARITIES, RECIPES, SURVIVOR_PORTRAITS } from '../config/gameConfig';
import type {
  BaseLandmarkId,
  BuildingId,
  CargoAirshipState,
  CropId,
  FloatingFeedback,
  ItemId,
  LeaderId,
  PlotTile,
  SurvivorState,
  TradeOrder,
} from '../types/game';
import {
  formatCountdown,
  getEffectivePlotEnergyCost,
  getGeneratorMaxStored,
  getPlotCraftQueue,
  getPlotLevel,
  getPlotRarity,
  getSurvivorRarity,
  getSurvivorStars,
  hasEnoughItems,
} from '../utils/stateHelpers';
import { ItemIcon } from '../components/ItemIcon';
import {
  buildAirshipDockLandmark,
  buildBuildingModel,
  buildChibiAvatar,
  buildCropMesh,
  buildFloatingIsland,
  buildOrderBoardLandmark,
  buildPlotRarityDecor,
  buildRubbleGroup,
  buildSiloLandmark,
  buildStormDepositGroup,
  createMaterialPalette,
  type BuildingModelHooks,
  type ChibiAvatarRig,
} from './baseModels';
import {
  applyChibiIdlePose,
  applyChibiWalkPose,
  applyChibiWorkPose,
  dampAngle,
  findPath,
  getNavNode,
  pickNextDestination,
  type IdleVariant,
  type NavWaypoint,
} from './basePathfinding';
import { createBaseTextures } from './proceduralTextures';

interface IsometricBaseCanvasProps {
  plots: PlotTile[];
  survivors: SurvivorState[];
  leaderId: LeaderId;
  siloUsed: number;
  siloCapacity: number;
  orders: TradeOrder[];
  cargoAirship: CargoAirshipState;
  inventory: Record<string, number>;
  energy: number;
  selectedPlotIndex: number | null;
  pendingBuildId: BuildingId | null;
  now: number;
  isStormActive: boolean;
  floatingPopups: FloatingFeedback[];
  onTileClick: (index: number) => void;
  onLandmarkClick: (landmarkId: BaseLandmarkId) => void;
  onPlantCrop: (plotIndex: number, cropId: CropId) => void;
  onOpenPlotInspector: (plotIndex: number) => void;
  onCloseSelection: () => void;
}

const PLOT_STEP = 2.55;

const SILO_POS = new THREE.Vector3(-6.7, 0, -2.4);
const ORDER_BOARD_POS = new THREE.Vector3(-6.5, 0, 3.0);
const AIRSHIP_DOCK_POS = new THREE.Vector3(0.2, 0, -6.5);

const IDLE_VARIANTS: IdleVariant[] = ['look_around', 'stretch', 'inspect_rest'];

function getPlotWorldPos(index: number): [number, number] {
  const row = Math.floor(index / 4);
  const col = index % 4;
  return [(col - 1.5) * PLOT_STEP, (row - 1.5) * PLOT_STEP];
}

function getPlotAnchorHeight(plot: PlotTile): number {
  if (plot.kind === 'rubble') return 0.9;
  if (plot.kind === 'empty') return 0.55;
  switch (plot.buildingId) {
    case 'windmill':
      return 2.35;
    case 'purifier':
      return 1.9;
    case 'furnace':
      return 1.95;
    case 'shelter':
      return 1.75;
    case 'workbench':
      return 1.75;
    case 'dew_collector':
      return 1.65;
    case 'biodome':
      return 1.55;
    case 'farm_plot':
      return plot.crop ? 1.25 : 0.78;
    default:
      return 1.35;
  }
}

type DayNightPhase = 'day' | 'sunset' | 'night' | 'dawn';

const DAY_NIGHT_CYCLE_SEC = 84;

const PHASE_LABELS: Record<DayNightPhase, string> = {
  day: 'Dia',
  sunset: 'Entardecer',
  night: 'Noite',
  dawn: 'Amanhecer',
};

const PHASE_JUMP_TARGETS: Record<DayNightPhase, number> = {
  day: 0.4,
  sunset: 0.67,
  night: 0.9,
  dawn: 0.14,
};

interface CycleKeyframe {
  t: number;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  skyBottom: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  rimColor: number;
  rimIntensity: number;
  fogColor: number;
  fogDensity: number;
  cloudColor: number;
  warmGlow: number;
  nightFactor: number;
  exposure: number;
  sunElev: number;
  sunAzim: number;
}

const CYCLE_KEYFRAMES: CycleKeyframe[] = [
  {
    // Bright cheerful WidiLand Day
    t: 0.0,
    skyTop: 0x0ea5e9,
    skyMid: 0x38bdf8,
    skyHorizon: 0xcceeff,
    skyBottom: 0x38bdf8,
    sunColor: 0xfffbeb,
    sunIntensity: 1.58,
    hemiSky: 0xdbeafe,
    hemiGround: 0xf6c27a,
    hemiIntensity: 1.62,
    ambientColor: 0xfff7ed,
    ambientIntensity: 0.35,
    rimColor: 0x7dd3fc,
    rimIntensity: 0.45,
    fogColor: 0x8be2ff,
    fogDensity: 0.0052,
    cloudColor: 0xffffff,
    warmGlow: 0.35,
    nightFactor: 0.0,
    exposure: 1.12,
    sunElev: 21,
    sunAzim: 0.72,
  },
  {
    // Late Afternoon Golden Warmth
    t: 0.25,
    skyTop: 0x1d8fe1,
    skyMid: 0x67c8f8,
    skyHorizon: 0xfef3c7,
    skyBottom: 0x7dd3fc,
    sunColor: 0xffe4a0,
    sunIntensity: 1.52,
    hemiSky: 0xfef3c7,
    hemiGround: 0xf59e0b,
    hemiIntensity: 1.5,
    ambientColor: 0xffedd5,
    ambientIntensity: 0.36,
    rimColor: 0xfde68a,
    rimIntensity: 0.48,
    fogColor: 0xfcd39a,
    fogDensity: 0.0056,
    cloudColor: 0xfff7ed,
    warmGlow: 0.65,
    nightFactor: 0.06,
    exposure: 1.1,
    sunElev: 16.5,
    sunAzim: 1.05,
  },
  {
    // Sunset Amber (Entardecer)
    t: 0.41,
    skyTop: 0x45265c,
    skyMid: 0xea580c,
    skyHorizon: 0xfbbf24,
    skyBottom: 0x9a3412,
    sunColor: 0xff8c38,
    sunIntensity: 1.38,
    hemiSky: 0xfdba74,
    hemiGround: 0x9a3412,
    hemiIntensity: 1.24,
    ambientColor: 0xfed7aa,
    ambientIntensity: 0.38,
    rimColor: 0xfb923c,
    rimIntensity: 0.56,
    fogColor: 0xe08245,
    fogDensity: 0.0064,
    cloudColor: 0xfed7aa,
    warmGlow: 1.55,
    nightFactor: 0.28,
    exposure: 1.05,
    sunElev: 11.5,
    sunAzim: 1.48,
  },
  {
    // Dusk Transition (Amber-Violet into Soft Blue)
    t: 0.53,
    skyTop: 0x172554,
    skyMid: 0x4338ca,
    skyHorizon: 0xb45309,
    skyBottom: 0x1e293b,
    sunColor: 0x93c5fd,
    sunIntensity: 0.85,
    hemiSky: 0x60a5fa,
    hemiGround: 0x312e81,
    hemiIntensity: 0.96,
    ambientColor: 0x818cf8,
    ambientIntensity: 0.38,
    rimColor: 0xf59e0b,
    rimIntensity: 0.52,
    fogColor: 0x3b4978,
    fogDensity: 0.0066,
    cloudColor: 0xa5b4fc,
    warmGlow: 2.15,
    nightFactor: 0.68,
    exposure: 0.98,
    sunElev: 14,
    sunAzim: 2.0,
  },
  {
    // Nocturnal Soft Blue (Noite)
    t: 0.67,
    skyTop: 0x07122e,
    skyMid: 0x132b5c,
    skyHorizon: 0x264e8c,
    skyBottom: 0x0b1938,
    sunColor: 0x7dd3fc,
    sunIntensity: 0.64,
    hemiSky: 0x4f83cc,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.86,
    ambientColor: 0x60a5fa,
    ambientIntensity: 0.38,
    rimColor: 0x38bdf8,
    rimIntensity: 0.6,
    fogColor: 0x1c3866,
    fogDensity: 0.0068,
    cloudColor: 0x6e8ec0,
    warmGlow: 2.55,
    nightFactor: 1.0,
    exposure: 0.94,
    sunElev: 18,
    sunAzim: 2.65,
  },
  {
    // Late Night Soft Blue -> Pre-Dawn
    t: 0.79,
    skyTop: 0x0b1738,
    skyMid: 0x1a366b,
    skyHorizon: 0x3b639c,
    skyBottom: 0x112247,
    sunColor: 0x93c5fd,
    sunIntensity: 0.7,
    hemiSky: 0x60a5fa,
    hemiGround: 0x293548,
    hemiIntensity: 0.92,
    ambientColor: 0x7dd3fc,
    ambientIntensity: 0.37,
    rimColor: 0x7dd3fc,
    rimIntensity: 0.54,
    fogColor: 0x27477a,
    fogDensity: 0.0064,
    cloudColor: 0x89a6d1,
    warmGlow: 2.25,
    nightFactor: 0.85,
    exposure: 0.96,
    sunElev: 17,
    sunAzim: 3.1,
  },
  {
    // Dawn (Amanhecer)
    t: 0.9,
    skyTop: 0x2b509c,
    skyMid: 0xf472b6,
    skyHorizon: 0xfde68a,
    skyBottom: 0x3b82f6,
    sunColor: 0xffc680,
    sunIntensity: 1.32,
    hemiSky: 0xfef08a,
    hemiGround: 0xf59e0b,
    hemiIntensity: 1.36,
    ambientColor: 0xffe4e6,
    ambientIntensity: 0.36,
    rimColor: 0xfbbf24,
    rimIntensity: 0.5,
    fogColor: 0xf9c396,
    fogDensity: 0.0056,
    cloudColor: 0xffe4d6,
    warmGlow: 1.05,
    nightFactor: 0.16,
    exposure: 1.07,
    sunElev: 15,
    sunAzim: 0.12,
  },
];

// Pre-allocated scratch colors for zero-GC updates inside tick()
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _stormSkyTop = new THREE.Color(0x452212);
const _stormSkyMid = new THREE.Color(0x854d1e);
const _stormSkyHorizon = new THREE.Color(0xc27a34);
const _stormSkyBottom = new THREE.Color(0x4a2b13);
const _stormFog = new THREE.Color(0x92623a);
const _stormSun = new THREE.Color(0xf59e0b);
const _stormDust = new THREE.Color(0xf59e0b);
const _dayDust = new THREE.Color(0xfef9c3);
const _nightDust = new THREE.Color(0x93c5fd);

interface EvaluatedDayNightState {
  skyTop: THREE.Color;
  skyMid: THREE.Color;
  skyHorizon: THREE.Color;
  skyBottom: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  ambientColor: THREE.Color;
  ambientIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  fogColor: THREE.Color;
  fogDensity: number;
  cloudColor: THREE.Color;
  warmGlow: number;
  nightFactor: number;
  exposure: number;
  sunElev: number;
  sunAzim: number;
}

function createEvaluatedDayNightState(): EvaluatedDayNightState {
  return {
    skyTop: new THREE.Color(),
    skyMid: new THREE.Color(),
    skyHorizon: new THREE.Color(),
    skyBottom: new THREE.Color(),
    sunColor: new THREE.Color(),
    sunIntensity: 1.58,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemiIntensity: 1.62,
    ambientColor: new THREE.Color(),
    ambientIntensity: 0.35,
    rimColor: new THREE.Color(),
    rimIntensity: 0.45,
    fogColor: new THREE.Color(),
    fogDensity: 0.0052,
    cloudColor: new THREE.Color(),
    warmGlow: 0.35,
    nightFactor: 0,
    exposure: 1.12,
    sunElev: 21,
    sunAzim: 0.72,
  };
}

function lerpHexInto(out: THREE.Color, hexA: number, hexB: number, alpha: number) {
  _colA.setHex(hexA);
  _colB.setHex(hexB);
  out.copy(_colA).lerp(_colB, alpha);
}

function evaluateDayNightState(cycleT: number, out: EvaluatedDayNightState) {
  const p = ((cycleT % 1) + 1) % 1;
  const n = CYCLE_KEYFRAMES.length;
  let idxA = n - 1;
  let idxB = 0;
  let span = 1 - CYCLE_KEYFRAMES[n - 1].t;
  let local = p - CYCLE_KEYFRAMES[n - 1].t;

  for (let i = 0; i < n - 1; i += 1) {
    if (p >= CYCLE_KEYFRAMES[i].t && p < CYCLE_KEYFRAMES[i + 1].t) {
      idxA = i;
      idxB = i + 1;
      span = CYCLE_KEYFRAMES[i + 1].t - CYCLE_KEYFRAMES[i].t;
      local = p - CYCLE_KEYFRAMES[i].t;
      break;
    }
  }
  if (p < CYCLE_KEYFRAMES[0].t) {
    idxA = n - 1;
    idxB = 0;
    span = 1 - CYCLE_KEYFRAMES[n - 1].t;
    local = p + (1 - CYCLE_KEYFRAMES[n - 1].t);
  }

  const a = CYCLE_KEYFRAMES[idxA];
  const b = CYCLE_KEYFRAMES[idxB];
  const rawAlpha = span > 0 ? THREE.MathUtils.clamp(local / span, 0, 1) : 0;
  const alpha = rawAlpha * rawAlpha * (3 - 2 * rawAlpha);

  lerpHexInto(out.skyTop, a.skyTop, b.skyTop, alpha);
  lerpHexInto(out.skyMid, a.skyMid, b.skyMid, alpha);
  lerpHexInto(out.skyHorizon, a.skyHorizon, b.skyHorizon, alpha);
  lerpHexInto(out.skyBottom, a.skyBottom, b.skyBottom, alpha);
  lerpHexInto(out.sunColor, a.sunColor, b.sunColor, alpha);
  lerpHexInto(out.hemiSky, a.hemiSky, b.hemiSky, alpha);
  lerpHexInto(out.hemiGround, a.hemiGround, b.hemiGround, alpha);
  lerpHexInto(out.ambientColor, a.ambientColor, b.ambientColor, alpha);
  lerpHexInto(out.rimColor, a.rimColor, b.rimColor, alpha);
  lerpHexInto(out.fogColor, a.fogColor, b.fogColor, alpha);
  lerpHexInto(out.cloudColor, a.cloudColor, b.cloudColor, alpha);

  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, alpha);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, alpha);
  out.ambientIntensity = THREE.MathUtils.lerp(a.ambientIntensity, b.ambientIntensity, alpha);
  out.rimIntensity = THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, alpha);
  out.fogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, alpha);
  out.warmGlow = THREE.MathUtils.lerp(a.warmGlow, b.warmGlow, alpha);
  out.nightFactor = THREE.MathUtils.lerp(a.nightFactor, b.nightFactor, alpha);
  out.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, alpha);
  out.sunElev = THREE.MathUtils.lerp(a.sunElev, b.sunElev, alpha);

  // Shortest angular interpolation for sun azimuth
  let dAzim = b.sunAzim - a.sunAzim;
  if (dAzim > Math.PI) dAzim -= Math.PI * 2;
  if (dAzim < -Math.PI) dAzim += Math.PI * 2;
  out.sunAzim = a.sunAzim + dAzim * alpha;
}

function getPhaseBucket(cycleT: number): DayNightPhase {
  const p = ((cycleT % 1) + 1) % 1;
  if (p < 0.3) return 'day';
  if (p < 0.51) return 'sunset';
  if (p < 0.83) return 'night';
  return 'dawn';
}

interface SkyDomeUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTopColor: THREE.IUniform<THREE.Color>;
  uMidColor: THREE.IUniform<THREE.Color>;
  uHorizonColor: THREE.IUniform<THREE.Color>;
  uBottomColor: THREE.IUniform<THREE.Color>;
  uStarOpacity: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
}

function createSkyDomeShaderMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: SkyDomeUniforms;
} {
  const uniforms: SkyDomeUniforms = {
    uTopColor: { value: new THREE.Color(0x0ea5e9) },
    uMidColor: { value: new THREE.Color(0x38bdf8) },
    uHorizonColor: { value: new THREE.Color(0xcceeff) },
    uBottomColor: { value: new THREE.Color(0x38bdf8) },
    uStarOpacity: { value: 0 },
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vDir;

      float hash31(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        float y = clamp(vDir.y, -1.0, 1.0);
        vec3 col;
        if (y >= 0.0) {
          float tMid = smoothstep(0.0, 0.34, y);
          float tTop = smoothstep(0.24, 0.88, y);
          col = mix(uHorizonColor, uMidColor, tMid);
          col = mix(col, uTopColor, tTop);
        } else {
          float tBot = smoothstep(0.0, 0.58, -y);
          col = mix(uHorizonColor, uBottomColor, tBot);
        }

        if (uStarOpacity > 0.01 && y > 0.04) {
          vec3 grid = floor(vDir * 120.0);
          float rnd = hash31(grid);
          if (rnd > 0.992) {
            vec3 cellCenter = normalize(grid + 0.5);
            float d = length(vDir - cellCenter) * 120.0;
            float starCore = smoothstep(0.42, 0.05, d);
            float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + rnd * 5.0) + rnd * 40.0);
            float horizonMask = smoothstep(0.04, 0.28, y);
            col += vec3(0.85, 0.92, 1.0) * starCore * twinkle * horizonMask * uStarOpacity;
          }
        }

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  return { material, uniforms };
}

interface PlotSlotRig {
  index: number;
  px: number;
  pz: number;
  slotGroup: THREE.Group;
  curbMesh: THREE.Mesh;
  surfaceMesh: THREE.Mesh;
  contentGroup: THREE.Group;
  frameMat: THREE.MeshBasicMaterial;
  frameGroup: THREE.Group;
  hitMesh: THREE.Mesh;
  lastSignature: string;
  buildingHooks: BuildingModelHooks | null;
  cropGroup: THREE.Group | null;
  survivorRig: ChibiAvatarRig | null;
  stormRing: THREE.Mesh | null;
  rarityCrystals: THREE.Object3D[];
  rarityMotes: THREE.Object3D[];
}

interface WandererAgent {
  key: string;
  rig: ChibiAvatarRig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  currentNodeId: string;
  path: NavWaypoint[];
  pathIndex: number;
  mode: 'walking' | 'idle';
  idleVariant: IdleVariant;
  idleElapsed: number;
  idleDuration: number;
  lookAtYaw: number;
  speed: number;
  phaseOffset: number;
  jitterSeed: number;
  laneOffset: number;
}

function disposeObjectTree(
  root: THREE.Object3D,
  sharedMaterials: Set<THREE.Material>
) {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          if (!sharedMaterials.has(m)) m.dispose();
        });
      } else if (mesh.material && !sharedMaterials.has(mesh.material)) {
        mesh.material.dispose();
      }
    }
  });
}

type PickResult =
  | { type: 'landmark'; landmarkId: BaseLandmarkId }
  | { type: 'plot'; plotIndex: number };

function findPickFromObject(obj: THREE.Object3D | null): PickResult | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (
      curr.userData?.landmarkId === 'silo' ||
      curr.userData?.landmarkId === 'order_board' ||
      curr.userData?.landmarkId === 'airship'
    ) {
      return { type: 'landmark', landmarkId: curr.userData.landmarkId };
    }
    if (typeof curr.userData?.plotIndex === 'number') {
      return { type: 'plot', plotIndex: curr.userData.plotIndex };
    }
    curr = curr.parent;
  }
  return null;
}

export const IsometricBaseCanvas: React.FC<IsometricBaseCanvasProps> = ({
  plots,
  survivors,
  leaderId,
  siloUsed,
  siloCapacity,
  orders,
  cargoAirship,
  inventory,
  energy,
  selectedPlotIndex,
  pendingBuildId,
  now,
  isStormActive,
  floatingPopups,
  onTileClick,
  onLandmarkClick,
  onPlantCrop,
  onOpenPlotInspector,
  onCloseSelection,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const nightOverlayRef = useRef<HTMLDivElement | null>(null);
  const overlayRefs = useRef<Array<HTMLDivElement | null>>([]);
  const seedBubbleRef = useRef<HTMLDivElement | null>(null);
  const siloOverlayRef = useRef<HTMLDivElement | null>(null);
  const orderBoardOverlayRef = useRef<HTMLDivElement | null>(null);
  const airshipOverlayRef = useRef<HTMLDivElement | null>(null);

  const [hoveredPlotIndex, setHoveredPlotIndex] = useState<number | null>(null);
  const [hoveredLandmark, setHoveredLandmark] = useState<BaseLandmarkId | null>(null);
  const [cyclePhase, setCyclePhase] = useState<DayNightPhase>('day');
  const [webglError, setWebglError] = useState<string | null>(null);

  // Mutable refs read inside the isolated Three.js animation loop & listeners
  const plotsRef = useRef(plots);
  const survivorsRef = useRef(survivors);
  const leaderIdRef = useRef(leaderId);
  const siloRatioRef = useRef(0.5);
  const airshipRef = useRef(cargoAirship);
  const selectedRef = useRef(selectedPlotIndex);
  const pendingBuildRef = useRef(pendingBuildId);
  const nowRef = useRef(now);
  const stormRef = useRef(isStormActive);
  const hoveredPlotRef = useRef<number | null>(null);
  const hoveredLandmarkRef = useRef<BaseLandmarkId | null>(null);
  const cyclePhaseRef = useRef<DayNightPhase>('day');
  const onTileClickRef = useRef(onTileClick);
  const onLandmarkClickRef = useRef(onLandmarkClick);

  const syncPlotsFnRef = useRef<(() => void) | null>(null);
  const syncWanderersFnRef = useRef<(() => void) | null>(null);
  const syncStormFnRef = useRef<((storm: boolean) => void) | null>(null);
  const cameraControlsActionRef = useRef<{
    zoom: (factor: number) => void;
    reset: () => void;
    advanceCycle: () => void;
  } | null>(null);

  plotsRef.current = plots;
  survivorsRef.current = survivors;
  leaderIdRef.current = leaderId;
  siloRatioRef.current = siloCapacity > 0 ? Math.min(1, siloUsed / siloCapacity) : 0;
  airshipRef.current = cargoAirship;
  selectedRef.current = selectedPlotIndex;
  pendingBuildRef.current = pendingBuildId;
  nowRef.current = now;
  stormRef.current = isStormActive;
  onTileClickRef.current = onTileClick;
  onLandmarkClickRef.current = onLandmarkClick;

  // Differential 3D plot rebuild & wanderer avatar rebuild when props change
  useEffect(() => {
    syncPlotsFnRef.current?.();
  }, [plots, survivors]);

  useEffect(() => {
    syncWanderersFnRef.current?.();
  }, [survivors, leaderId]);

  useEffect(() => {
    syncStormFnRef.current?.(isStormActive);
  }, [isStormActive]);

  // Isolated Three.js scene lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 300);

    // 1. Software-GL / Hardware probe
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = dbg
          ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
          : String(probeGl.getParameter(probeGl.RENDERER));
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
          rendererStr
        );
      }
    } catch {
      isSoftwareGl = false;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('Não foi possível inicializar a visualização 3D (WebGL indisponível).');
      return;
    }
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(
      stormRef.current ? 0x92623a : 0x8be2ff,
      stormRef.current ? 0.017 : 0.0052
    );

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Sky Backdrop Dome (Dynamic Day/Sunset/Night Shader + Twinkling Stars)
    const { material: skyMat, uniforms: skyUniforms } = createSkyDomeShaderMaterial();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(76, 28, 18), skyMat);
    scene.add(skyDome);

    // Camera (Isometric-style perspective)
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.5, 160);
    const getDefaultCameraPos = (w: number): [number, number, number] =>
      w < 540 ? [21.6, 18.8, 21.6] : [15.4, 13.8, 15.4];

    const [cx, cy, cz] = getDefaultCameraPos(initW);
    camera.position.set(cx, cy, cz);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-0.3, 0.4, -0.3);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.44;
    controls.maxPolarAngle = Math.PI / 2.38;
    controls.minDistance = 10.5;
    controls.maxDistance = 42;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.panSpeed = 0.75;
    controls.update();

    let cycleBaseT = 0.24; // Starts near golden afternoon -> sunset amber -> soft blue night
    let cycleTargetJump = 0;

    cameraControlsActionRef.current = {
      zoom: (factor: number) => {
        const dir = camera.position.clone().sub(controls.target);
        const nextLen = THREE.MathUtils.clamp(
          dir.length() * factor,
          controls.minDistance,
          controls.maxDistance
        );
        dir.normalize().multiplyScalar(nextLen);
        camera.position.copy(controls.target).add(dir);
        controls.update();
      },
      reset: () => {
        const w = container.clientWidth || initW;
        const [rx, ry, rz] = getDefaultCameraPos(w);
        controls.target.set(-0.3, 0.4, -0.3);
        camera.position.set(rx, ry, rz);
        controls.update();
      },
      advanceCycle: () => {
        const currPhase = cyclePhaseRef.current;
        const targetNorm = PHASE_JUMP_TARGETS[currPhase];
        const currentTotal = cycleBaseT + cycleTargetJump;
        const currentNorm = ((currentTotal % 1) + 1) % 1;
        let deltaJump = targetNorm - currentNorm;
        if (deltaJump <= 0.04) deltaJump += 1;
        cycleTargetJump += deltaJump;
      },
    };

    // Dynamic Day/Sunset/Night Lighting Rig
    const ambientFill = new THREE.AmbientLight(0xfff7ed, 0.35);
    scene.add(ambientFill);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xf6c27a, 1.62);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.58);
    sunLight.position.set(14, 21, 12);
    sunLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sunLight.shadow.mapSize.set(1536, 1536);
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 52;
      sunLight.shadow.camera.left = -13;
      sunLight.shadow.camera.right = 13;
      sunLight.shadow.camera.top = 13;
      sunLight.shadow.camera.bottom = -13;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.02;
      sunLight.shadow.radius = 4;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
    rimLight.position.set(-14, 9, -12);
    scene.add(rimLight);

    // Warm village hearth glow that activates smoothly during sunset & night (no shadow overhead)
    const villageNightLight = new THREE.PointLight(0xffb347, 0, 20, 1.5);
    villageNightLight.position.set(0, 3.4, 0);
    villageNightLight.castShadow = false;
    scene.add(villageNightLight);

    // Procedural Textures & Material Palette
    const maxAniso = isSoftwareGl
      ? 1
      : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const textures = createBaseTextures(maxAniso);
    const palette = createMaterialPalette(textures, isSoftwareGl);

    // Track every shared material from MaterialPalette so teardown never disposes them early
    const sharedMaterials = new Set<THREE.Material>([
      palette.sandTop,
      palette.sandRim,
      palette.cliff,
      palette.cliffDark,
      palette.meadowGrass,
      palette.cobblePath,
      palette.oliveGrass,
      palette.aridSoil,
      palette.plowedSoil,
      palette.wood,
      palette.woodDark,
      palette.metal,
      palette.metalBright,
      palette.corrugatedSteel,
      palette.rustedMetal,
      palette.copper,
      palette.solarBlue,
      palette.brick,
      palette.roofRed,
      palette.creamWall,
      palette.redRock,
      palette.cactusGreen,
      palette.dryShrub,
      palette.oasisWater,
      palette.crystalWater,
      palette.glassDome,
      palette.funnelBlue,
      palette.smoke,
      palette.cloudWhite,
      palette.wheatGold,
      palette.cornYellow,
      palette.leafGreen,
      palette.tomatoRed,
      palette.blossomPink,
      palette.warmWindow,
      palette.skin,
      palette.mutantSkin,
      palette.eyeDark,
      palette.balloonCream,
      palette.balloonOrange,
      palette.treeGreenLight,
      palette.treeGreenMid,
      palette.flowerYellow,
      palette.flowerBlue,
      palette.flowerWhite,
      palette.waterFoam,
      palette.commonCurb,
      palette.rareCurb,
      palette.rareGrass,
      palette.rareCrystal,
      palette.epicCurb,
      palette.epicGold,
      palette.epicOasisGrass,
      palette.epicRuneStone,
      palette.epicMote,
      palette.auraCommon,
      palette.auraRare,
      palette.auraEpic,
    ]);

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    sharedMaterials.add(hitMat);

    // Floating Island Diorama, Stream, Waterwheel & Fluffy Clouds
    const island = buildFloatingIsland(palette);
    scene.add(island.group);
    scene.add(island.cloudsGroup);

    // 3 Clickable Landmarks: Silo, Order Board, Cargo Airship Dock
    const pickTargets: THREE.Object3D[] = [];

    const siloRig = buildSiloLandmark(palette);
    siloRig.group.position.copy(SILO_POS);
    siloRig.group.rotation.y = 0.55;
    scene.add(siloRig.group);
    pickTargets.push(siloRig.group);

    const orderBoardGroup = buildOrderBoardLandmark(palette);
    orderBoardGroup.position.copy(ORDER_BOARD_POS);
    orderBoardGroup.rotation.y = 0.85;
    scene.add(orderBoardGroup);
    pickTargets.push(orderBoardGroup);

    const airshipRig = buildAirshipDockLandmark(palette);
    airshipRig.group.position.copy(AIRSHIP_DOCK_POS);
    scene.add(airshipRig.group);
    pickTargets.push(airshipRig.group);

    // Ambient sparkles / sandstorm dust particles
    const dustCount = 32;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dustPositions[i * 3] = Math.sin(i * 19.3) * 0.5 * 16;
      dustPositions[i * 3 + 1] = 0.6 + ((i * 37) % 30) * 0.12;
      dustPositions[i * 3 + 2] = Math.cos(i * 23.7) * 0.5 * 16;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.1,
      transparent: true,
      opacity: stormRef.current ? 0.82 : 0.3,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Construct the 16 Plot Platforms (leaving clear 0.49m cobble corridors between buildings)
    const curbGeo = new THREE.BoxGeometry(2.06, 0.24, 2.06);
    const surfaceGeo = new THREE.BoxGeometry(1.92, 0.08, 1.92);
    const hitGeo = new THREE.BoxGeometry(2.16, 0.45, 2.16);
    const frameHGeo = new THREE.BoxGeometry(2.04, 0.05, 0.08);
    const frameVGeo = new THREE.BoxGeometry(0.08, 0.05, 2.04);

    const plotRigs: PlotSlotRig[] = [];

    for (let i = 0; i < 16; i += 1) {
      const [px, pz] = getPlotWorldPos(i);
      const slotGroup = new THREE.Group();
      slotGroup.position.set(px, 0, pz);
      slotGroup.userData.plotIndex = i;

      const curbMesh = new THREE.Mesh(curbGeo, palette.sandRim);
      curbMesh.position.y = 0.02;
      curbMesh.receiveShadow = true;
      curbMesh.castShadow = true;
      slotGroup.add(curbMesh);

      const surfaceMesh = new THREE.Mesh(surfaceGeo, palette.aridSoil);
      surfaceMesh.position.y = 0.14;
      surfaceMesh.receiveShadow = true;
      slotGroup.add(surfaceMesh);

      const frameMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
      });
      const frameGroup = new THREE.Group();
      frameGroup.position.y = 0.195;
      const topBar = new THREE.Mesh(frameHGeo, frameMat);
      topBar.position.z = -0.98;
      const botBar = new THREE.Mesh(frameHGeo, frameMat);
      botBar.position.z = 0.98;
      const leftBar = new THREE.Mesh(frameVGeo, frameMat);
      leftBar.position.x = -0.98;
      const rightBar = new THREE.Mesh(frameVGeo, frameMat);
      rightBar.position.x = 0.98;
      frameGroup.add(topBar, botBar, leftBar, rightBar);
      frameGroup.visible = false;
      slotGroup.add(frameGroup);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.2;
      hitMesh.userData.plotIndex = i;
      slotGroup.add(hitMesh);

      const contentGroup = new THREE.Group();
      contentGroup.position.y = 0.18;
      slotGroup.add(contentGroup);

      scene.add(slotGroup);
      pickTargets.push(slotGroup);

      plotRigs.push({
        index: i,
        px,
        pz,
        slotGroup,
        curbMesh,
        surfaceMesh,
        contentGroup,
        frameMat,
        frameGroup,
        hitMesh,
        lastSignature: '',
        buildingHooks: null,
        cropGroup: null,
        survivorRig: null,
        stormRing: null,
        rarityCrystals: [],
        rarityMotes: [],
      });
    }

    // Wandering Chibi Group (Leader + Unassigned Survivors pathfinding between buildings)
    const wanderersGroup = new THREE.Group();
    scene.add(wanderersGroup);
    const wandererMap = new Map<string, WandererAgent>();
    let wanderingAvatars: WandererAgent[] = [];
    let lastWanderSignature = '';

    const createWandererAgent = (
      key: string,
      rig: ChibiAvatarRig,
      startNodeId: string,
      speed: number,
      phaseOffset: number,
      jitterSeed: number,
      laneOffset: number
    ): WandererAgent => {
      const startNode = getNavNode(startNodeId) ?? getNavNode('silo')!;
      const builtIndices = plotsRef.current
        .filter((p) => p.kind === 'building')
        .map((p) => p.index);
      const targetId = pickNextDestination(startNode.id, builtIndices);
      const path = findPath(startNode.id, targetId, jitterSeed);
      const firstWp = path[0];
      const initialYaw = firstWp
        ? Math.atan2(firstWp.x - startNode.x, firstWp.z - startNode.z)
        : startNode.lookAtYaw ?? 0;
      rig.group.position.set(startNode.x, startNode.y, startNode.z);
      rig.group.rotation.y = initialYaw;
      return {
        key,
        rig,
        x: startNode.x,
        y: startNode.y,
        z: startNode.z,
        yaw: initialYaw,
        currentNodeId: startNode.id,
        path,
        pathIndex: 0,
        mode: path.length > 0 ? 'walking' : 'idle',
        idleVariant: IDLE_VARIANTS[Math.floor(phaseOffset) % IDLE_VARIANTS.length],
        idleElapsed: 0,
        idleDuration: 3.2,
        lookAtYaw: startNode.lookAtYaw ?? initialYaw,
        speed,
        phaseOffset,
        jitterSeed,
        laneOffset,
      };
    };

    const syncWanderers = () => {
      const idleSurvivors = survivorsRef.current.filter(
        (s) => !s.expeditionId && s.assignedPlotIndex === null
      );
      const sig = `${leaderIdRef.current}|${idleSurvivors
        .map(
          (s) =>
            `${s.id}:${s.survivorClass}:${getSurvivorRarity(s)}:S${getSurvivorStars(s)}`
        )
        .join(',')}`;
      if (sig === lastWanderSignature) return;
      lastWanderSignature = sig;

      const desiredKeys = new Set<string>();
      const leaderKey = `leader:${leaderIdRef.current}`;
      desiredKeys.add(leaderKey);
      idleSurvivors.forEach((s) => {
        desiredKeys.add(
          `surv:${s.id}:${s.survivorClass}:${getSurvivorRarity(s)}:S${getSurvivorStars(s)}`
        );
      });

      // Remove only agents no longer wandering so active walkers don't snap
      for (const [key, agent] of wandererMap.entries()) {
        if (!desiredKeys.has(key)) {
          wanderersGroup.remove(agent.rig.group);
          disposeObjectTree(agent.rig.group, sharedMaterials);
          wandererMap.delete(key);
        }
      }

      if (!wandererMap.has(leaderKey)) {
        const leaderRig = buildChibiAvatar(palette, {
          type: 'leader',
          leaderId: leaderIdRef.current,
        });
        leaderRig.group.scale.setScalar(1.06);
        wanderersGroup.add(leaderRig.group);
        wandererMap.set(
          leaderKey,
          createWandererAgent(leaderKey, leaderRig, 'silo', 1.65, 0, 1.3, -0.07)
        );
      }

      const startNodes = ['order_board', 'airship', 'bridge', 'g_1_2', 'g_3_2', 'g_2_1'];
      idleSurvivors.forEach((s, idx) => {
        const survRarity = getSurvivorRarity(s);
        const survStars = getSurvivorStars(s);
        const key = `surv:${s.id}:${s.survivorClass}:${survRarity}:S${survStars}`;
        if (!wandererMap.has(key)) {
          const rig = buildChibiAvatar(
            palette,
            {
              type: 'survivor',
              survivorClass: s.survivorClass,
            },
            survRarity,
            survStars
          );
          wanderersGroup.add(rig.group);
          const startNode = startNodes[idx % startNodes.length];
          const lane = (idx % 2 === 0 ? 1 : -1) * 0.08;
          wandererMap.set(
            key,
            createWandererAgent(
              key,
              rig,
              startNode,
              1.38 + (idx % 3) * 0.14,
              idx * 1.9 + 1.1,
              (idx + 2) * 3.7,
              lane
            )
          );
        }
      });

      wanderingAvatars = Array.from(wandererMap.values());
    };

    syncWanderersFnRef.current = syncWanderers;
    syncWanderers();

    // Differential Plot Sync Function
    const syncAllPlots = () => {
      const currentPlots = plotsRef.current;
      const survivorMap = new Map(survivorsRef.current.map((s) => [s.id, s]));

      for (let i = 0; i < 16; i += 1) {
        const plot = currentPlots[i];
        const rig = plotRigs[i];
        if (!plot || !rig) continue;

        const plotRarity = getPlotRarity(plot);

        // Glowing sapphire (Rare) and purple/gold (Epic) borders on the 3D terrain curb
        rig.curbMesh.material =
          plotRarity === 'epic'
            ? palette.epicCurb
            : plotRarity === 'rare'
              ? palette.rareCurb
              : plot.kind === 'rubble'
                ? palette.sandRim
                : palette.commonCurb;

        if (plot.kind === 'rubble') {
          rig.surfaceMesh.material = palette.aridSoil;
        } else if (plot.kind === 'building' && plot.buildingId === 'farm_plot') {
          rig.surfaceMesh.material = palette.plowedSoil;
        } else if (plotRarity === 'epic') {
          rig.surfaceMesh.material = palette.epicOasisGrass;
        } else if (plotRarity === 'rare') {
          rig.surfaceMesh.material = palette.rareGrass;
        } else {
          rig.surfaceMesh.material = palette.meadowGrass;
        }

        const assigned = plot.assignedSurvivorId
          ? survivorMap.get(plot.assignedSurvivorId)
          : undefined;
        const assignedRarity = assigned ? getSurvivorRarity(assigned) : '';
        const assignedStars = assigned ? getSurvivorStars(assigned) : 1;
        const signature = `${plot.kind}|${plotRarity}|${plot.rubbleVariant}|${plot.buildingId ?? ''}|${plot.crop?.cropId ?? ''}|${assigned?.survivorClass ?? ''}:${assignedRarity}:S${assignedStars}|${plot.stormDeposit ? 1 : 0}`;

        if (signature !== rig.lastSignature) {
          rig.lastSignature = signature;
          rig.buildingHooks = null;
          rig.cropGroup = null;
          rig.survivorRig = null;
          rig.stormRing = null;
          rig.rarityCrystals = [];
          rig.rarityMotes = [];

          while (rig.contentGroup.children.length > 0) {
            const child = rig.contentGroup.children[0];
            rig.contentGroup.remove(child);
            disposeObjectTree(child, sharedMaterials);
          }

          if (plot.kind !== 'rubble' && plotRarity !== 'common') {
            const decor = buildPlotRarityDecor(palette, plotRarity);
            decor.group.position.y = -0.14;
            rig.contentGroup.add(decor.group);
            rig.rarityCrystals = decor.crystals;
            rig.rarityMotes = decor.motes;
          }

          if (plot.kind === 'rubble') {
            rig.contentGroup.add(
              buildRubbleGroup(palette, plot.rubbleVariant, plotRarity)
            );
          } else if (plot.kind === 'building' && plot.buildingId) {
            const hooks = buildBuildingModel(palette, plot.buildingId);
            rig.buildingHooks = hooks;
            rig.contentGroup.add(hooks.group);

            if (plot.buildingId === 'farm_plot' && plot.crop && hooks.cropAnchor) {
              const cropMesh = buildCropMesh(palette, plot.crop.cropId);
              hooks.cropAnchor.add(cropMesh);
              rig.cropGroup = cropMesh;
            }
          }

          if (assigned) {
            const survRig = buildChibiAvatar(
              palette,
              {
                type: 'survivor',
                survivorClass: assigned.survivorClass,
              },
              getSurvivorRarity(assigned),
              getSurvivorStars(assigned)
            );
            survRig.group.position.set(-0.74, 0, 0.72);
            survRig.group.rotation.y = 0.65;
            rig.contentGroup.add(survRig.group);
            rig.survivorRig = survRig;
          }

          if (plot.stormDeposit) {
            const dep = buildStormDepositGroup(palette);
            rig.contentGroup.add(dep.group);
            rig.stormRing = dep.ring;
          }
        }
      }
    };

    syncPlotsFnRef.current = syncAllPlots;
    syncAllPlots();

    // Storm Visual Sync (smoothly blended inside tick())
    let stormBlend = stormRef.current ? 1 : 0;
    const dayNightState = createEvaluatedDayNightState();
    const syncStormVisuals = (_storm: boolean) => {
      // Storm blending is handled continuously each frame in tick()
    };
    syncStormFnRef.current = syncStormVisuals;

    // ResizeObserver
    const handleResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Raycaster & Pointer Interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let lastMoveCheck = 0;

    const pickAt = (clientX: number, clientY: number): PickResult | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickTargets, true);
      for (const hit of hits) {
        const res = findPickFromObject(hit.object);
        if (res) return res;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const dt = performance.now() - downTime;
      if (dist < 9 && dt < 550) {
        const picked = pickAt(e.clientX, e.clientY);
        if (picked?.type === 'landmark') {
          onLandmarkClickRef.current(picked.landmarkId);
        } else if (picked?.type === 'plot') {
          onTileClickRef.current(picked.plotIndex);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = performance.now();
      if (t - lastMoveCheck < 50) return;
      lastMoveCheck = t;
      const picked = pickAt(e.clientX, e.clientY);
      const nextPlot = picked?.type === 'plot' ? picked.plotIndex : null;
      const nextLandmark = picked?.type === 'landmark' ? picked.landmarkId : null;

      if (nextPlot !== hoveredPlotRef.current) {
        hoveredPlotRef.current = nextPlot;
        setHoveredPlotIndex(nextPlot);
      }
      if (nextLandmark !== hoveredLandmarkRef.current) {
        hoveredLandmarkRef.current = nextLandmark;
        setHoveredLandmark(nextLandmark);
      }
      renderer.domElement.style.cursor =
        nextPlot !== null || nextLandmark !== null ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      if (hoveredPlotRef.current !== null) {
        hoveredPlotRef.current = null;
        setHoveredPlotIndex(null);
      }
      if (hoveredLandmarkRef.current !== null) {
        hoveredLandmarkRef.current = null;
        setHoveredLandmark(null);
      }
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const projVec = new THREE.Vector3();
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let prevMs = performance.now();
    let elapsed = 0;

    const afterDraw = (fn: () => void) => {
      const gl = renderer.getContext();
      if ('fenceSync' in gl) {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          gl2.deleteSync(sync);
        }
      }
      timerId = window.setTimeout(fn, 80);
    };

    const projectAnchorToOverlay = (
      el: HTMLDivElement | null,
      wx: number,
      wy: number,
      wz: number,
      vpW: number,
      vpH: number,
      clampPadX = 0,
      clampPadTop = 44
    ) => {
      if (!el) return;
      projVec.set(wx, wy, wz).project(camera);
      let sx = (projVec.x * 0.5 + 0.5) * vpW;
      let sy = (-projVec.y * 0.5 + 0.5) * vpH;
      const onScreen =
        projVec.z < 1 && sx > -80 && sx < vpW + 80 && sy > -40 && sy < vpH + 60;
      if (clampPadX > 0 && onScreen) {
        const padX = Math.min(clampPadX, vpW * 0.44);
        sx = THREE.MathUtils.clamp(sx, padX, Math.max(padX, vpW - padX));
        sy = THREE.MathUtils.clamp(sy, clampPadTop, Math.max(clampPadTop, vpH - 22));
      }
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = onScreen ? '1' : '0';
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevMs) / 1000, 0.1);
      prevMs = nowMs;
      elapsed += delta;

      // Dynamic Day/Night Cycle progression + smooth phase-skip catchup
      cycleBaseT += delta / DAY_NIGHT_CYCLE_SEC;
      if (cycleTargetJump > 0.0001) {
        const step = cycleTargetJump * Math.min(1, delta * 5.5);
        cycleBaseT += step;
        cycleTargetJump -= step;
      } else if (cycleTargetJump !== 0) {
        cycleBaseT += cycleTargetJump;
        cycleTargetJump = 0;
      }
      const cycleNorm = ((cycleBaseT % 1) + 1) % 1;
      const nextPhase = getPhaseBucket(cycleNorm);
      if (nextPhase !== cyclePhaseRef.current) {
        cyclePhaseRef.current = nextPhase;
        setCyclePhase(nextPhase);
      }

      stormBlend = THREE.MathUtils.damp(stormBlend, stormRef.current ? 1 : 0, 2.8, delta);
      evaluateDayNightState(cycleNorm, dayNightState);

      const nightFactor = dayNightState.nightFactor;
      const warmGlow = dayNightState.warmGlow;

      // Apply Sky Dome Uniforms (blended smoothly with active sandstorm)
      skyUniforms.uTopColor.value.copy(dayNightState.skyTop).lerp(_stormSkyTop, stormBlend * 0.85);
      skyUniforms.uMidColor.value.copy(dayNightState.skyMid).lerp(_stormSkyMid, stormBlend * 0.85);
      skyUniforms.uHorizonColor.value
        .copy(dayNightState.skyHorizon)
        .lerp(_stormSkyHorizon, stormBlend * 0.88);
      skyUniforms.uBottomColor.value
        .copy(dayNightState.skyBottom)
        .lerp(_stormSkyBottom, stormBlend * 0.85);
      skyUniforms.uStarOpacity.value =
        THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.88) * (1 - stormBlend);
      skyUniforms.uTime.value = elapsed;

      // Apply Fog, Tone Mapping, IBL Environment Intensity & Dynamic Lighting Rig
      const sceneFog = scene.fog as THREE.FogExp2;
      sceneFog.color.copy(dayNightState.fogColor).lerp(_stormFog, stormBlend * 0.86);
      sceneFog.density = THREE.MathUtils.lerp(dayNightState.fogDensity, 0.017, stormBlend);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        dayNightState.exposure,
        0.96,
        stormBlend * 0.5
      );
      scene.environmentIntensity = THREE.MathUtils.lerp(0.98, 0.32, nightFactor);

      const sunRadius = 18.5;
      sunLight.position.set(
        Math.cos(dayNightState.sunAzim) * sunRadius,
        dayNightState.sunElev,
        Math.sin(dayNightState.sunAzim) * sunRadius
      );
      sunLight.color.copy(dayNightState.sunColor).lerp(_stormSun, stormBlend * 0.72);
      sunLight.intensity = THREE.MathUtils.lerp(
        dayNightState.sunIntensity,
        Math.max(0.55, dayNightState.sunIntensity * 0.78),
        stormBlend
      );

      hemiLight.color.copy(dayNightState.hemiSky);
      hemiLight.groundColor.copy(dayNightState.hemiGround);
      hemiLight.intensity = THREE.MathUtils.lerp(
        dayNightState.hemiIntensity,
        dayNightState.hemiIntensity * 0.84,
        stormBlend
      );

      ambientFill.color.copy(dayNightState.ambientColor);
      ambientFill.intensity = dayNightState.ambientIntensity;

      rimLight.color.copy(dayNightState.rimColor);
      rimLight.intensity = dayNightState.rimIntensity;

      // Warm central hearth light & building / crystal night glow
      const hearthFactor = THREE.MathUtils.smoothstep(warmGlow, 0.55, 2.35);
      villageNightLight.intensity = hearthFactor * 1.9;
      palette.warmWindow.emissiveIntensity = warmGlow;
      palette.cloudWhite.color.copy(dayNightState.cloudColor);
      palette.cloudWhite.emissive.copy(dayNightState.cloudColor);
      palette.cloudWhite.emissiveIntensity = THREE.MathUtils.lerp(0.24, 0.05, nightFactor);
      palette.oasisWater.emissiveIntensity = 0.45 + nightFactor * 0.55;
      palette.crystalWater.emissiveIntensity = 0.68 + nightFactor * 0.65;
      palette.glassDome.emissiveIntensity = 0.14 + nightFactor * 0.34;
      palette.funnelBlue.emissiveIntensity = 0.22 + nightFactor * 0.38;
      palette.rareCrystal.emissiveIntensity = 0.45 + nightFactor * 0.55;
      palette.epicMote.emissiveIntensity = 0.85 + nightFactor * 0.55;
      palette.epicGold.emissiveIntensity = 0.38 + nightFactor * 0.38;

      // Subtle Dark Nocturnal Filter Overlay (pure DOM opacity, zero React re-renders)
      if (nightOverlayRef.current) {
        const overlayStrength = THREE.MathUtils.clamp(
          nightFactor * 0.86 + stormBlend * 0.14,
          0,
          0.92
        );
        nightOverlayRef.current.style.opacity = overlayStrength.toFixed(3);
      }

      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -5.0, 5.0);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -5.0, 5.0);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 1.3);
      controls.update();

      // Animate Sparkling Blue Stream, Rotating Waterwheel & Fluffy Clouds
      island.waterMesh.scale.y = 1 + Math.sin(elapsed * 2.2) * 0.08;
      island.waterWheel.rotation.x -= delta * 1.45;
      island.crystalGroup.position.y = 0.14 + Math.sin(elapsed * 1.9) * 0.04;
      island.crystalGroup.rotation.y = elapsed * 0.45;
      island.oasisLight.intensity = 1.55 + nightFactor * 1.05 + Math.sin(elapsed * 2.8) * 0.3;
      island.cloudsGroup.rotation.y += delta * 0.016;

      // Ambient sparkles / fireflies at night / storm dust
      const stormMult = stormRef.current ? 3.2 : 1.0;
      dustPoints.rotation.y = elapsed * 0.04 * stormMult;
      dustMat.color.copy(_dayDust).lerp(_nightDust, nightFactor).lerp(_stormDust, stormBlend);
      dustMat.opacity = THREE.MathUtils.lerp(0.28 + nightFactor * 0.24, 0.82, stormBlend);

      // Update Silo Fill Gauge Bar
      const siloRatio = siloRatioRef.current;
      const barScaleY = Math.max(0.06, siloRatio);
      siloRig.fillBar.scale.y = barScaleY;
      siloRig.fillBar.position.y = 1.3 - (1 - barScaleY) * 0.59;
      const fillMat = siloRig.fillBar.material as THREE.MeshStandardMaterial;
      if (siloRatio >= 0.9) {
        fillMat.color.setHex(0xf43f5e);
        fillMat.emissive.setHex(0xe11d48);
      } else if (siloRatio >= 0.72) {
        fillMat.color.setHex(0xfbbf24);
        fillMat.emissive.setHex(0xd97706);
      } else {
        fillMat.color.setHex(0x22c55e);
        fillMat.emissive.setHex(0x16a34a);
      }

      // Animate Cargo Airship (Docked, Smooth 3D Flight Takeoff/Orbit/Landing, Ready Beacon)
      const currentNow = nowRef.current;
      const ship = airshipRef.current;
      const propSpeed = ship.status === 'in_flight' ? 14 : 2.6;
      airshipRig.propL.rotation.x += delta * propSpeed;
      airshipRig.propR.rotation.x -= delta * propSpeed;

      if (ship.status === 'in_flight') {
        const total = Math.max(1, ship.returnsAt - ship.departedAt);
        const fp = THREE.MathUtils.clamp((currentNow - ship.departedAt) / total, 0, 1);
        airshipRig.beaconMat.color.setHex(0x38bdf8);
        airshipRig.beaconMat.emissive.setHex(0x0284c7);
        airshipRig.beaconMat.emissiveIntensity = 0.65 + nightFactor * 0.55;
        airshipRig.beaconRing.rotation.y += delta * 3.0;

        if (fp < 0.16) {
          const u = THREE.MathUtils.smoothstep(fp / 0.16, 0, 1);
          airshipRig.airshipGroup.position.set(
            THREE.MathUtils.lerp(0, 5.2, u),
            THREE.MathUtils.lerp(1.35, 6.4, u),
            THREE.MathUtils.lerp(-0.8, -3.5, u)
          );
          airshipRig.airshipGroup.rotation.set(0, -0.45 * u, 0.12 * u);
        } else if (fp <= 0.84) {
          const u = (fp - 0.16) / 0.68;
          const ang = u * Math.PI * 2;
          const radiusX = 12.5;
          const radiusZ = 10.5;
          const ax = Math.sin(ang) * radiusX;
          const az = 3.0 - Math.cos(ang) * radiusZ;
          const ay = 6.4 + Math.sin(u * Math.PI) * 1.8;
          const dx = Math.cos(ang) * radiusX;
          const dz = Math.sin(ang) * radiusZ;
          airshipRig.airshipGroup.position.set(ax, ay, az);
          airshipRig.airshipGroup.rotation.set(0, Math.atan2(dx, dz) - Math.PI / 2, 0.08);
        } else {
          const u = THREE.MathUtils.smoothstep((fp - 0.84) / 0.16, 0, 1);
          airshipRig.airshipGroup.position.set(
            THREE.MathUtils.lerp(-4.0, 0, u),
            THREE.MathUtils.lerp(6.4, 1.35, u),
            THREE.MathUtils.lerp(-3.2, -0.8, u)
          );
          airshipRig.airshipGroup.rotation.set(0, THREE.MathUtils.lerp(0.4, 0, u), -0.08 * (1 - u));
        }
      } else if (ship.status === 'ready_to_claim') {
        airshipRig.airshipGroup.position.set(0, 1.48 + Math.sin(elapsed * 3.4) * 0.1, -0.8);
        airshipRig.airshipGroup.rotation.set(0, Math.sin(elapsed * 1.2) * 0.04, 0);
        airshipRig.beaconMat.color.setHex(0xfde047);
        airshipRig.beaconMat.emissive.setHex(0xf59e0b);
        airshipRig.beaconMat.emissiveIntensity =
          1.1 + nightFactor * 0.45 + Math.sin(elapsed * 5) * 0.4;
        airshipRig.beaconRing.rotation.y += delta * 2.5;
      } else {
        airshipRig.airshipGroup.position.set(0, 1.35 + Math.sin(elapsed * 2.0) * 0.07, -0.8);
        airshipRig.airshipGroup.rotation.set(0, 0, Math.sin(elapsed * 1.5) * 0.02);
        airshipRig.beaconMat.color.setHex(0x38bdf8);
        airshipRig.beaconMat.emissive.setHex(0x0ea5e9);
        airshipRig.beaconMat.emissiveIntensity = 0.35 + nightFactor * 0.5;
        airshipRig.beaconRing.rotation.y += delta * 0.8;
      }

      // Animate Leader & Unassigned Chibi Survivors pathfinding between buildings + idle behaviors
      const currentPlotsForNav = plotsRef.current;
      for (let wi = 0; wi < wanderingAvatars.length; wi += 1) {
        const w = wanderingAvatars[wi];
        w.rig.auraRing.rotation.y += delta * 1.15;

        if (w.mode === 'walking') {
          const targetWp = w.path[w.pathIndex];
          if (!targetWp) {
            w.mode = 'idle';
            w.idleElapsed = 0;
            w.idleDuration = 2.8 + Math.random() * 2.4;
            w.idleVariant =
              IDLE_VARIANTS[Math.floor(Math.random() * IDLE_VARIANTS.length)];
          } else {
            const dx = targetWp.x - w.x;
            const dz = targetWp.z - w.z;
            const dist = Math.hypot(dx, dz);
            const stepDist = w.speed * delta;

            if (dist <= stepDist + 0.03) {
              w.x = targetWp.x;
              w.y = targetWp.y;
              w.z = targetWp.z;
              w.currentNodeId = targetWp.id;
              w.pathIndex += 1;

              if (w.pathIndex >= w.path.length) {
                w.mode = 'idle';
                w.idleElapsed = 0;
                w.idleDuration = 2.8 + Math.random() * 2.5;
                w.idleVariant =
                  IDLE_VARIANTS[Math.floor(Math.random() * IDLE_VARIANTS.length)];
                w.lookAtYaw = targetWp.lookAtYaw ?? w.yaw;
              }
            } else {
              const nx = dx / dist;
              const nz = dz / dist;
              w.x += nx * stepDist;
              w.z += nz * stepDist;
              w.y = THREE.MathUtils.damp(w.y, targetWp.y, 10, delta);
              const moveYaw = Math.atan2(nx, nz);
              w.yaw = dampAngle(w.yaw, moveYaw, 10, delta);
            }

            // Apply subtle perpendicular lane offset while walking along cobble paths
            const perpX = Math.cos(w.yaw) * w.laneOffset;
            const perpZ = -Math.sin(w.yaw) * w.laneOffset;
            w.rig.group.position.set(w.x + perpX, w.y, w.z + perpZ);
            w.rig.group.rotation.y = w.yaw;
            applyChibiWalkPose(w.rig, elapsed, w.phaseOffset, delta);
          }
        } else {
          w.idleElapsed += delta;
          w.yaw = dampAngle(w.yaw, w.lookAtYaw, 6, delta);
          w.rig.group.position.set(
            THREE.MathUtils.damp(w.rig.group.position.x, w.x, 8, delta),
            w.y,
            THREE.MathUtils.damp(w.rig.group.position.z, w.z, 8, delta)
          );
          w.rig.group.rotation.y = w.yaw;

          applyChibiIdlePose(
            w.rig,
            w.idleVariant,
            w.idleElapsed,
            w.idleDuration,
            w.phaseOffset,
            delta
          );

          if (w.idleElapsed >= w.idleDuration) {
            const builtIndices: number[] = [];
            for (let pi = 0; pi < currentPlotsForNav.length; pi += 1) {
              if (currentPlotsForNav[pi].kind === 'building') {
                builtIndices.push(currentPlotsForNav[pi].index);
              }
            }
            const nextDest = pickNextDestination(w.currentNodeId, builtIndices);
            w.jitterSeed = (w.jitterSeed + 1.73) % 97;
            const nextPath = findPath(w.currentNodeId, nextDest, w.jitterSeed);
            if (nextPath.length > 0) {
              w.path = nextPath;
              w.pathIndex = 0;
              w.mode = 'walking';
            } else {
              w.idleElapsed = 0;
            }
          }
        }
      }

      const vpW = container.clientWidth;
      const vpH = container.clientHeight;

      // Project Landmark Overlays (clamped cleanly inside viewport edges so labels never clip)
      projectAnchorToOverlay(
        siloOverlayRef.current,
        SILO_POS.x,
        3.55,
        SILO_POS.z,
        vpW,
        vpH,
        54
      );
      projectAnchorToOverlay(
        orderBoardOverlayRef.current,
        ORDER_BOARD_POS.x,
        2.15,
        ORDER_BOARD_POS.z,
        vpW,
        vpH,
        64
      );
      const airWorldX = AIRSHIP_DOCK_POS.x + airshipRig.airshipGroup.position.x;
      const airWorldY = AIRSHIP_DOCK_POS.y + airshipRig.airshipGroup.position.y + 2.05;
      const airWorldZ = AIRSHIP_DOCK_POS.z + airshipRig.airshipGroup.position.z;
      projectAnchorToOverlay(
        airshipOverlayRef.current,
        airWorldX,
        airWorldY,
        airWorldZ,
        vpW,
        vpH,
        56
      );

      // Update Plot Animations & 3D->2D Projected Overlays
      const currentPlots = plotsRef.current;
      const selIdx = selectedRef.current;
      const pendId = pendingBuildRef.current;
      const hovIdx = hoveredPlotRef.current;

      for (let i = 0; i < 16; i += 1) {
        const plot = currentPlots[i];
        const rig = plotRigs[i];
        if (!plot || !rig) continue;

        const queue = getPlotCraftQueue(plot);
        const headCraft = queue[0];
        const cropReady = Boolean(plot.crop && currentNow >= plot.crop.endsAt);
        const headCraftReady = Boolean(headCraft && headCraft.endsAt > 0 && currentNow >= headCraft.endsAt);
        const hasReadyCrafts = (plot.readyCrafts?.length ?? 0) > 0 || headCraftReady;
        const genReady = Boolean(plot.generator && plot.generator.storedCycles > 0);
        const isReady = cropReady || hasReadyCrafts || genReady;
        const isCraftingActive = Boolean(headCraft && !headCraftReady);
        const canPlacePending = pendId !== null && plot.kind === 'empty';
        const isSelected = selIdx === i;
        const isHovered = hovIdx === i;

        if (isSelected) {
          rig.frameGroup.visible = true;
          rig.frameMat.color.setHex(0xfef08a);
          rig.frameMat.opacity = 0.96;
        } else if (canPlacePending) {
          rig.frameGroup.visible = true;
          rig.frameMat.color.setHex(0xa3e635);
          rig.frameMat.opacity = 0.55 + Math.sin(elapsed * 5.2) * 0.35;
        } else if (isReady) {
          rig.frameGroup.visible = true;
          rig.frameMat.color.setHex(0xfbbf24);
          rig.frameMat.opacity = 0.55 + Math.sin(elapsed * 4.0) * 0.35;
        } else if (isHovered) {
          rig.frameGroup.visible = true;
          rig.frameMat.color.setHex(0xfde68a);
          rig.frameMat.opacity = 0.52;
        } else {
          rig.frameGroup.visible = false;
        }

        const hooks = rig.buildingHooks;
        if (hooks) {
          if (hooks.readyOrb) {
            hooks.readyOrb.visible = isReady;
            if (isReady) {
              hooks.readyOrb.rotation.y += delta * 2.4;
              hooks.readyOrb.position.y += Math.sin(elapsed * 4 + i) * 0.0025;
            }
          }

          if (hooks.smokePuffs) {
            const activeSmoke =
              plot.buildingId === 'shelter' || isCraftingActive;
            const baseY = plot.buildingId === 'furnace' ? 1.78 : 1.48;
            hooks.smokePuffs.forEach((puff, pIdx) => {
              puff.visible = activeSmoke;
              if (!activeSmoke) return;
              const phase = (elapsed * 0.42 + pIdx * 0.33) % 1;
              puff.position.y = baseY + phase * 0.72;
              puff.position.x =
                (plot.buildingId === 'furnace' ? -0.15 : -0.42) +
                Math.sin(elapsed * 2 + pIdx) * 0.06;
              const sc = 0.65 + phase * 0.75;
              puff.scale.setScalar(sc);
            });
          }

          if (hooks.gears) {
            const gearSpeed = isCraftingActive ? 2.8 : 0.35;
            hooks.gears.forEach((g, idx) => {
              g.rotation.z += delta * gearSpeed * (idx % 2 === 0 ? 1 : -1.35);
            });
          }

          if (hooks.sparkMesh) {
            hooks.sparkMesh.visible = isCraftingActive;
            if (isCraftingActive) {
              const pulse = 0.7 + Math.abs(Math.sin(elapsed * 14)) * 0.7;
              hooks.sparkMesh.scale.setScalar(pulse);
              hooks.sparkMesh.rotation.y += delta * 9;
            }
          }

          if (hooks.emberMat) {
            hooks.emberMat.emissiveIntensity = isCraftingActive
              ? 1.15 + nightFactor * 0.55 + Math.sin(elapsed * 9) * 0.45
              : 0.28 + nightFactor * 0.55;
          }

          if (hooks.rotor) {
            const lvl = getPlotLevel(plot);
            hooks.rotor.rotation.z -= delta * (1.75 + (lvl - 1) * 0.55);
          }

          if (hooks.reservoirMat) {
            hooks.reservoirMat.emissiveIntensity = isReady
              ? 0.95 + nightFactor * 0.45 + Math.sin(elapsed * 4.5) * 0.35
              : 0.22 + nightFactor * 0.38;
          }
        }

        if (rig.cropGroup && plot.crop) {
          const rawRatio =
            (currentNow - plot.crop.plantedAt) / Math.max(1, plot.crop.durationMs);
          const progress = THREE.MathUtils.clamp(rawRatio, 0.06, 1);
          const sc = 0.28 + progress * 0.76;
          rig.cropGroup.scale.set(sc, sc, sc);
          rig.cropGroup.rotation.z = Math.sin(elapsed * 2.2 + i) * 0.04;
        }

        if (rig.survivorRig) {
          rig.survivorRig.auraRing.rotation.y += delta * 1.15;
          const isGenWorking = Boolean(
            plot.generator &&
              plot.buildingId &&
              plot.generator.storedCycles <
                getGeneratorMaxStored(plot.buildingId, getPlotLevel(plot))
          );
          const isFarmWorking = Boolean(plot.crop && !cropReady);
          const isStationWorking = isCraftingActive || isFarmWorking || isGenWorking;

          if (isStationWorking) {
            applyChibiWorkPose(rig.survivorRig, elapsed, i * 1.37, delta);
          } else {
            // Not actively working (e.g., Shelter, empty plot, idle workshop, or full storage):
            // cycle naturally between looking around, stretching, and relaxed breathing
            const cycleLen = 11.5;
            const localT = (elapsed + i * 2.7) % cycleLen;
            let stationIdle: IdleVariant = 'look_around';
            let segElapsed = localT;
            let segDur = 4.6;
            if (localT >= 4.6 && localT < 7.8) {
              stationIdle = 'stretch';
              segElapsed = localT - 4.6;
              segDur = 3.2;
            } else if (localT >= 7.8) {
              stationIdle = 'inspect_rest';
              segElapsed = localT - 7.8;
              segDur = 3.7;
            }
            applyChibiIdlePose(
              rig.survivorRig,
              stationIdle,
              segElapsed,
              segDur,
              i * 1.37,
              delta
            );
          }
        }

        if (rig.rarityCrystals.length > 0) {
          rig.rarityCrystals.forEach((cr, cIdx) => {
            cr.rotation.y += delta * 0.9;
            const bob = Math.sin(elapsed * 2.6 + i + cIdx) * 0.02;
            cr.position.y = (cr.position.y > 0.2 ? 0.34 : 0.12) + bob;
          });
        }

        if (rig.rarityMotes.length > 0) {
          rig.rarityMotes.forEach((mote, mIdx) => {
            const baseAngle = Number(mote.userData.moteAngle ?? 0);
            const baseHeight = Number(mote.userData.moteHeight ?? 0.55);
            const ang = baseAngle + elapsed * 0.85;
            const rad = 0.76 + Math.sin(elapsed * 1.8 + mIdx) * 0.08;
            mote.position.set(
              Math.cos(ang) * rad,
              baseHeight + Math.sin(elapsed * 2.8 + mIdx * 1.2) * 0.14,
              Math.sin(ang) * rad
            );
            mote.rotation.y += delta * 2.2;
          });
        }

        if (rig.stormRing) {
          rig.stormRing.rotation.y = elapsed * 2.4;
          rig.stormRing.position.y = 0.58 + Math.sin(elapsed * 3.6) * 0.06;
        }

        const overlayEl = overlayRefs.current[i];
        const anchorY = getPlotAnchorHeight(plot);
        projectAnchorToOverlay(overlayEl, rig.px, anchorY, rig.pz, vpW, vpH);
      }

      // Project 1-tap contextual Seed Bubble above selected empty farm_plot
      if (seedBubbleRef.current && selIdx !== null && plotRigs[selIdx]) {
        const targetRig = plotRigs[selIdx];
        projectAnchorToOverlay(
          seedBubbleRef.current,
          targetRig.px,
          1.15,
          targetRig.pz,
          vpW,
          vpH,
          144,
          172
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      syncPlotsFnRef.current = null;
      syncWanderersFnRef.current = null;
      syncStormFnRef.current = null;
      cameraControlsActionRef.current = null;

      plotRigs.forEach((rig) => {
        disposeObjectTree(rig.contentGroup, sharedMaterials);
        rig.frameMat.dispose();
      });
      curbGeo.dispose();
      surfaceGeo.dispose();
      hitGeo.dispose();
      frameHGeo.dispose();
      frameVGeo.dispose();
      hitMat.dispose();

      disposeObjectTree(wanderersGroup, sharedMaterials);
      disposeObjectTree(siloRig.group, sharedMaterials);
      disposeObjectTree(orderBoardGroup, sharedMaterials);
      disposeObjectTree(airshipRig.group, sharedMaterials);

      villageNightLight.dispose();
      island.oasisLight.dispose();
      disposeObjectTree(island.group, sharedMaterials);
      disposeObjectTree(island.cloudsGroup, sharedMaterials);
      dustGeo.dispose();
      dustMat.dispose();
      skyDome.geometry.dispose();
      skyMat.dispose();

      palette.dispose();
      textures.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const selectedPlot =
    selectedPlotIndex !== null ? plots[selectedPlotIndex] ?? null : null;
  const showSeedBubble = Boolean(
    !pendingBuildId &&
      selectedPlot &&
      selectedPlot.kind === 'building' &&
      selectedPlot.buildingId === 'farm_plot' &&
      !selectedPlot.crop
  );
  const siloPct = siloCapacity > 0 ? siloUsed / siloCapacity : 0;
  const ordersReadyCount = orders.filter(
    (o) => !o.cooldownUntil && hasEnoughItems(inventory as Record<ItemId, number>, o.requirements)
  ).length;
  const airshipRemMs =
    cargoAirship.status === 'in_flight' ? Math.max(0, cargoAirship.returnsAt - now) : 0;
  const filledCrates = cargoAirship.crates.filter((c) => c.filled).length;
  const survivorById = new Map(survivors.map((s) => [s.id, s]));

  return (
    <div className="relative w-full h-full flex-1 min-h-0 overflow-hidden select-none">
      {/* Three.js WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Nocturnal Dark Atmospheric Filter (driven smoothly via ref, below HUD/badges) */}
      <div
        ref={nightOverlayRef}
        className="pointer-events-none absolute inset-0 z-[5]"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 44%, rgba(10, 22, 54, 0.14) 0%, rgba(4, 10, 28, 0.42) 100%)',
        }}
      />

      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#FFF7E6]/90">
          <div className="widi-parchment rounded-3xl p-5 max-w-sm text-center text-sm font-bold text-[#4A2C11]">
            {webglError}
          </div>
        </div>
      )}

      {/* Camera Zoom, Recenter & Day/Night Phase Control (tucked cleanly below top-right HUD pills) */}
      <div className="absolute top-[68px] sm:top-20 right-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => cameraControlsActionRef.current?.zoom(0.84)}
          title="Aproximar câmera"
          aria-label="Aproximar câmera"
          className="btn-tactile w-9 h-9 rounded-full widi-pill hover:brightness-105 flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-4 h-4 text-[#4A2C11]" />
        </button>
        <button
          type="button"
          onClick={() => cameraControlsActionRef.current?.zoom(1.18)}
          title="Afastar câmera"
          aria-label="Afastar câmera"
          className="btn-tactile w-9 h-9 rounded-full widi-pill hover:brightness-105 flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-4 h-4 text-[#4A2C11]" />
        </button>
        <button
          type="button"
          onClick={() => cameraControlsActionRef.current?.reset()}
          title="Centralizar vista isométrica"
          aria-label="Centralizar vista isométrica"
          className="btn-tactile w-9 h-9 rounded-full widi-pill hover:brightness-105 flex items-center justify-center cursor-pointer"
        >
          <LocateFixed className="w-4 h-4 text-[#8C5220]" />
        </button>
        <button
          type="button"
          onClick={() => cameraControlsActionRef.current?.advanceCycle()}
          title={`Ciclo: ${PHASE_LABELS[cyclePhase]} (toque para alternar)`}
          aria-label={`Ciclo dia/noite atual: ${PHASE_LABELS[cyclePhase]}`}
          className={`btn-tactile w-9 h-9 rounded-full border-2 shadow-md hover:brightness-105 flex items-center justify-center cursor-pointer transition-colors ${
            cyclePhase === 'night'
              ? 'bg-[#1E3A6E] border-[#60A5FA] text-sky-200'
              : cyclePhase === 'sunset'
                ? 'bg-amber-500 border-[#8C5220] text-[#FFF8EB]'
                : cyclePhase === 'dawn'
                  ? 'bg-rose-400 border-[#8C5220] text-[#FFF8EB]'
                  : 'widi-pill text-amber-600'
          }`}
        >
          {cyclePhase === 'night' ? (
            <Moon className="w-4 h-4" />
          ) : cyclePhase === 'sunset' ? (
            <Sunset className="w-4 h-4" />
          ) : cyclePhase === 'dawn' ? (
            <Sunrise className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Projected 3D->2D Status Badges, Bobbing Item Balloons & Floating Feedback Popups */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {/* Landmark 1: Silo Floating Label */}
        <div
          ref={siloOverlayRef}
          className="absolute left-0 top-0 flex flex-col items-center gap-0.5 will-change-transform"
          style={{ opacity: 0 }}
        >
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 text-[10px] font-mono-num font-extrabold shadow-md whitespace-nowrap ${
              hoveredLandmark === 'silo'
                ? 'widi-btn-amber scale-105'
                : siloPct >= 0.9
                  ? 'bg-rose-500 text-white border-rose-900'
                  : 'bg-[#FFF8EB] text-[#4A2C11] border-[#8C5220]'
            }`}
          >
            <Warehouse className="w-3 h-3 shrink-0 text-[#8C5220]" />
            <span>Silo {siloUsed}/{siloCapacity}</span>
          </div>
        </div>

        {/* Landmark 2: Order Board Floating Label */}
        <div
          ref={orderBoardOverlayRef}
          className="absolute left-0 top-0 flex flex-col items-center gap-0.5 will-change-transform"
          style={{ opacity: 0 }}
        >
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 text-[10px] font-extrabold shadow-md whitespace-nowrap ${
              ordersReadyCount > 0
                ? 'widi-btn-green'
                : hoveredLandmark === 'order_board'
                  ? 'widi-btn-amber'
                  : 'bg-[#FFF8EB] text-[#4A2C11] border-[#8C5220]'
            }`}
          >
            <ClipboardList className="w-3 h-3 shrink-0" />
            <span>
              {ordersReadyCount > 0 ? `Pedidos (${ordersReadyCount})` : 'Pedidos & Ruínas'}
            </span>
          </div>
        </div>

        {/* Landmark 3: Cargo Airship Floating Label */}
        <div
          ref={airshipOverlayRef}
          className="absolute left-0 top-0 flex flex-col items-center gap-0.5 will-change-transform"
          style={{ opacity: 0 }}
        >
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 text-[10px] font-mono-num font-extrabold shadow-md whitespace-nowrap ${
              cargoAirship.status === 'ready_to_claim'
                ? 'widi-btn-amber'
                : cargoAirship.status === 'in_flight'
                  ? 'widi-btn-blue'
                  : hoveredLandmark === 'airship'
                    ? 'widi-btn-amber'
                    : 'bg-[#FFF8EB] text-[#4A2C11] border-[#8C5220]'
            }`}
          >
            <Plane className="w-3 h-3 shrink-0" />
            <span>
              {cargoAirship.status === 'ready_to_claim'
                ? 'Carga Pronta!'
                : cargoAirship.status === 'in_flight'
                  ? `Em voo · ${formatCountdown(airshipRemMs)}`
                  : `Nave (${filledCrates}/3)`}
            </span>
          </div>
        </div>

        {/* 16 Plots Projected Overlays */}
        {plots.map((plot) => {
          const isSelected = selectedPlotIndex === plot.index;
          const isHovered = hoveredPlotIndex === plot.index;
          const assigned = plot.assignedSurvivorId
            ? survivorById.get(plot.assignedSurvivorId)
            : undefined;
          const plotLevel = getPlotLevel(plot);

          const queue = getPlotCraftQueue(plot);
          const headCraft = queue[0];
          const cropReady = Boolean(plot.crop && now >= plot.crop.endsAt);
          const headCraftReady = Boolean(headCraft && headCraft.endsAt > 0 && now >= headCraft.endsAt);
          const readyCount = plot.readyCrafts?.length ?? 0;
          const hasReadyCrafts = readyCount > 0 || headCraftReady;
          const genReady = Boolean(plot.generator && plot.generator.storedCycles > 0);
          const isReady = cropReady || hasReadyCrafts || genReady;
          const hasStormDeposit = Boolean(plot.stormDeposit);

          // Determine representative ready ItemIcon for WidiLand floating balloon
          let readyIconId: ItemId | null = null;
          if (cropReady && plot.crop) {
            readyIconId = CROPS[plot.crop.cropId].id as ItemId;
          } else if (hasReadyCrafts) {
            const rc = plot.readyCrafts?.[0];
            if (rc) {
              const outKey = Object.keys(rc.outputs)[0] as ItemId | undefined;
              readyIconId = outKey ?? 'bread';
            } else if (headCraft) {
              const outKey = Object.keys(RECIPES[headCraft.recipeId].outputs)[0] as ItemId | undefined;
              readyIconId = outKey ?? 'bread';
            }
          } else if (genReady && plot.buildingId) {
            const genOut = BUILDINGS[plot.buildingId].generatorOutput;
            const outKey = genOut ? (Object.keys(genOut)[0] as ItemId | undefined) : undefined;
            readyIconId = outKey ?? 'water';
          }

          let progressPct: number | null = null;
          let countdownText: string | null = null;
          let barTone = 'bg-emerald-500';

          if (plot.crop && !cropReady) {
            const elapsed = now - plot.crop.plantedAt;
            progressPct = Math.min(100, Math.max(4, (elapsed / plot.crop.durationMs) * 100));
            countdownText = formatCountdown(plot.crop.endsAt - now);
            barTone = 'bg-emerald-500';
          } else if (headCraft && !headCraftReady && headCraft.endsAt > 0) {
            const elapsed = now - headCraft.startedAt;
            progressPct = Math.min(100, Math.max(4, (elapsed / headCraft.durationMs) * 100));
            countdownText = formatCountdown(headCraft.endsAt - now);
            barTone = 'bg-amber-500';
          } else if (plot.generator && !genReady) {
            const elapsed = now - plot.generator.lastCycleAt;
            progressPct = Math.min(100, Math.max(4, (elapsed / plot.generator.cycleMs) * 100));
            countdownText = formatCountdown(
              plot.generator.lastCycleAt + plot.generator.cycleMs - now
            );
            barTone = 'bg-sky-500';
          }

          const subLabel = plot.crop
            ? CROPS[plot.crop.cropId].name
            : headCraft
              ? RECIPES[headCraft.recipeId].name
              : plot.buildingId
                ? BUILDINGS[plot.buildingId].name
                : plot.kind === 'rubble'
                  ? 'Entulho'
                  : 'Terreno limpo';

          const popups = floatingPopups.filter((f) => f.plotIndex === plot.index);

          return (
            <div
              key={plot.index}
              ref={(el) => {
                overlayRefs.current[plot.index] = el;
              }}
              className="absolute left-0 top-0 flex flex-col items-center gap-1 will-change-transform"
              style={{ opacity: 0 }}
            >
              {popups.map((pop) => (
                <div key={pop.id} className="relative h-0 w-0 overflow-visible">
                  <div
                    style={pop.offsetY ? { marginTop: `${pop.offsetY}px` } : undefined}
                    className={`absolute left-0 top-0 whitespace-nowrap px-2.5 py-0.5 rounded-full border-2 font-mono-num text-xs font-extrabold shadow-lg anim-float-feedback ${
                      pop.tone === 'emerald'
                        ? 'bg-emerald-500 border-emerald-900 text-white'
                        : pop.tone === 'sky'
                          ? 'bg-sky-500 border-sky-900 text-white'
                          : pop.tone === 'rose'
                            ? 'bg-rose-500 border-rose-900 text-white'
                            : 'bg-amber-400 border-[#8C5220] text-[#4A2C11]'
                    }`}
                  >
                    {pop.text}
                  </div>
                </div>
              ))}

              {hasStormDeposit && (
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF7E6] border-2 border-[#C87D32] text-[#4A2C11] text-[10px] font-extrabold shadow-md">
                  <Wind className="w-3 h-3 shrink-0 text-amber-600" />
                  <span>+{plot.stormDeposit!.scrap}</span>
                </div>
              )}

              {/* Bobbing WidiLand Ready Balloon */}
              {isReady && readyIconId && (
                <div className="relative h-8 w-8 pointer-events-none">
                  <div className="anim-widi-bob absolute left-1/2 top-full flex flex-col items-center">
                    <div className="relative w-9 h-9 rounded-2xl bg-[#FFFDF7] border-2 border-[#8C5220] shadow-[0_4px_0_rgba(140,82,32,0.45)] flex items-center justify-center">
                      <ItemIcon itemId={readyIconId} className="w-5 h-5" />
                      {readyCount > 1 && (
                        <span className="absolute -top-1.5 -right-1.5 px-1 min-w-[16px] h-4 rounded-full bg-emerald-500 border border-emerald-900 text-white font-mono-num text-[9px] font-extrabold flex items-center justify-center">
                          {readyCount}
                        </span>
                      )}
                      {readyCount <= 1 && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border border-white flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="w-2 h-2 rotate-45 -mt-1 bg-[#FFFDF7] border-r-2 border-b-2 border-[#8C5220]" />
                  </div>
                </div>
              )}

              {progressPct !== null && countdownText && (
                <div className="min-w-[82px] bg-[#FFF8EB]/95 rounded-xl px-2 py-1 border-2 border-[#8C5220] shadow-md">
                  <div className="flex items-center justify-between gap-1 text-[9px] font-mono-num text-[#4A2C11] mb-0.5">
                    <span className="inline-flex items-center gap-0.5 text-[#8C5220] font-bold">
                      <Timer className="w-2.5 h-2.5 shrink-0" />
                      {queue.length > 1 && <span>{queue.length}/3</span>}
                    </span>
                    <span className="font-extrabold">{countdownText}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E6CFA8] rounded-full overflow-hidden border border-[#C87D32]/50">
                    <div
                      className={`h-full ${barTone} transition-all duration-200`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {(assigned || (plot.kind === 'building' && plotLevel > 1)) && (
                <div className="flex items-center gap-1">
                  {assigned && (
                    <div className="w-5 h-5 rounded-full border-2 border-[#8C5220] overflow-hidden bg-[#FFF7E6] shadow">
                      <img
                        src={SURVIVOR_PORTRAITS[assigned.survivorClass]}
                        alt={assigned.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  {plot.kind === 'building' && plotLevel > 1 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#FFF7E6] border border-[#8C5220] text-[9px] font-mono-num font-extrabold text-[#4A2C11] shadow">
                      ★{plotLevel}
                    </span>
                  )}
                </div>
              )}

              {(isSelected || isHovered) && !showSeedBubble && (
                <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF8EB] border-2 border-[#8C5220] text-[10px] font-extrabold text-[#4A2C11] whitespace-nowrap shadow-md">
                  <span>{subLabel}</span>
                  {plot.kind !== 'rubble' && getPlotRarity(plot) !== 'common' && (
                    <span
                      className={
                        getPlotRarity(plot) === 'epic'
                          ? 'widi-rarity-badge-epic px-1.5 rounded-full text-[8px] font-black'
                          : 'widi-rarity-badge-rare px-1.5 rounded-full text-[8px] font-black'
                      }
                    >
                      {RARITIES.meta[getPlotRarity(plot)].landLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Contextual 1-Tap Seed Picker Bubble Directly Over Empty Selected Farm Plot */}
        {showSeedBubble && selectedPlot && (
          <div
            ref={seedBubbleRef}
            className="pointer-events-auto absolute left-0 top-0 z-30 will-change-transform"
            style={{ opacity: 1 }}
          >
            <div className="widi-parchment rounded-3xl p-2.5 sm:p-3 w-[278px] sm:w-[304px] shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-1.5 px-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-display font-extrabold text-[#4A2C11] truncate">
                    Horta #{selectedPlot.index + 1}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase ${
                      getPlotRarity(selectedPlot) === 'epic'
                        ? 'widi-rarity-badge-epic'
                        : getPlotRarity(selectedPlot) === 'rare'
                          ? 'widi-rarity-badge-rare'
                          : 'widi-rarity-badge-common'
                    }`}
                  >
                    {RARITIES.meta[getPlotRarity(selectedPlot)].landLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPlotInspector(selectedPlot.index)}
                    title="Melhorar solo, alocar ou desmontar horta"
                    className="p-1 rounded-lg bg-[#EFE0C1] hover:bg-[#E5CEA2] border border-[#8C5220] text-[#4A2C11] cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onCloseSelection}
                    aria-label="Fechar sementes"
                    className="p-1 rounded-lg bg-[#EFE0C1] hover:bg-[#E5CEA2] border border-[#8C5220] text-[#4A2C11] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {Object.values(CROPS).map((crop) => {
                  const haveWater = inventory.water ?? 0;
                  const effectiveEnergy = getEffectivePlotEnergyCost(crop.energyCost, selectedPlot);
                  const canPlant = energy >= effectiveEnergy && haveWater >= crop.waterCost;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      disabled={!canPlant}
                      onClick={() => {
                        onPlantCrop(selectedPlot.index, crop.id);
                        onCloseSelection();
                      }}
                      className={`btn-tactile rounded-2xl p-1.5 flex flex-col items-center text-center gap-0.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        canPlant ? 'widi-slot-wood hover:brightness-105' : 'bg-[#E5D3B3] border-2 border-[#B3885A]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#FFFDF7] border border-[#8C5220]/60 flex items-center justify-center shadow-inner">
                        <ItemIcon itemId={crop.id as ItemId} className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-extrabold text-[#4A2C11] leading-tight truncate max-w-full">
                        {ITEMS[crop.id as ItemId].shortName}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-mono-num font-bold text-[#7A4E24]">
                        <Zap className="w-2.5 h-2.5 text-amber-600" />
                        {effectiveEnergy}
                        {crop.waterCost > 0 ? `·${crop.waterCost}💧` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mx-auto w-3.5 h-3.5 rotate-45 -mt-2 bg-[#F5E5C9] border-r-[3px] border-b-[3px] border-[#8C5220]" />
          </div>
        )}
      </div>
    </div>
  );
};

