import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TITLE_BACKDROP_IMAGE } from '../config/gameConfig';
import type { BuildingId, CropId, LeaderId } from '../types/game';
import {
  buildAirshipDockLandmark,
  buildBuildingModel,
  buildChibiAvatar,
  buildCropMesh,
  buildFloatingIsland,
  buildOrderBoardLandmark,
  buildPlotRarityDecor,
  buildSiloLandmark,
  createMaterialPalette,
  type BuildingModelHooks,
} from './baseModels';
import { applyChibiIdlePose } from './basePathfinding';
import { createBaseTextures } from './proceduralTextures';

interface TitleIslandBackdropProps {
  leaderId: LeaderId;
}

const PLOT_STEP = 2.55;

function getPlotPos(index: number): [number, number] {
  const row = Math.floor(index / 4);
  const col = index % 4;
  return [(col - 1.5) * PLOT_STEP, (row - 1.5) * PLOT_STEP];
}

function createSunnySkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.28, '#22b8f7');
  grad.addColorStop(0.52, '#67d4ff');
  grad.addColorStop(0.72, '#dff4ff');
  grad.addColorStop(0.9, '#9de3ff');
  grad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function disposeTree(root: THREE.Object3D, shared: Set<THREE.Material>) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry) mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          if (!shared.has(m)) m.dispose();
        });
      } else if (mesh.material && !shared.has(mesh.material)) {
        mesh.material.dispose();
      }
    }
  });
}

export const TitleIslandBackdrop: React.FC<TitleIslandBackdropProps> = ({ leaderId }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackImage, setFallbackImage] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initW = Math.max(container.clientWidth, 320);
    const initH = Math.max(container.clientHeight, 320);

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
      setFallbackImage(true);
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x9be6ff, 0.0042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.92;
    roomEnv.dispose();

    const skyTex = createSunnySkyTexture();
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), skyMat);
    scene.add(skyDome);

    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.5, 160);
    const updateCameraFraming = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      if (aspect < 0.75) {
        camera.position.set(22.5, 13.5, 22.5);
        camera.lookAt(0, -0.35, 0);
      } else {
        camera.position.set(17.2, 10.6, 17.2);
        camera.lookAt(0, -0.1, 0);
      }
    };
    updateCameraFraming(initW, initH);

    // Bright Cheerful WidiLand Oasis Lighting
    const ambientFill = new THREE.AmbientLight(0xfffbeb, 0.42);
    scene.add(ambientFill);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xf6c27a, 1.65);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
    sunLight.position.set(14, 22, 12);
    sunLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 52;
      sunLight.shadow.camera.left = -13;
      sunLight.shadow.camera.right = 13;
      sunLight.shadow.camera.top = 13;
      sunLight.shadow.camera.bottom = -13;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.48);
    rimLight.position.set(-14, 9, -12);
    scene.add(rimLight);

    const maxAniso = isSoftwareGl
      ? 1
      : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const textures = createBaseTextures(maxAniso);
    const palette = createMaterialPalette(textures, isSoftwareGl);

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

    // Turntable Showcase Root
    const turntable = new THREE.Group();
    turntable.rotation.y = 0.25;
    scene.add(turntable);

    const island = buildFloatingIsland(palette);
    turntable.add(island.group);
    turntable.add(island.cloudsGroup);

    const siloRig = buildSiloLandmark(palette);
    siloRig.group.position.set(-6.7, 0, -2.4);
    siloRig.group.rotation.y = 0.55;
    turntable.add(siloRig.group);

    const orderBoard = buildOrderBoardLandmark(palette);
    orderBoard.position.set(-6.5, 0, 3.0);
    orderBoard.rotation.y = 0.85;
    turntable.add(orderBoard);

    const airshipRig = buildAirshipDockLandmark(palette);
    airshipRig.group.position.set(0.2, 0, -6.5);
    turntable.add(airshipRig.group);

    // Populate showcase island with lively WidiLand buildings & lush oasis crops
    const curbGeo = new THREE.BoxGeometry(2.06, 0.24, 2.06);
    const surfaceGeo = new THREE.BoxGeometry(1.92, 0.08, 1.92);

    const showcaseLayout: Array<{
      index: number;
      building?: BuildingId;
      crop?: CropId;
      rarity: 'common' | 'rare' | 'epic';
    }> = [
      { index: 0, building: 'windmill', rarity: 'rare' },
      { index: 1, building: 'shelter', rarity: 'epic' },
      { index: 2, building: 'furnace', rarity: 'common' },
      { index: 3, building: 'dew_collector', rarity: 'rare' },
      { index: 4, building: 'farm_plot', crop: 'wheat', rarity: 'common' },
      { index: 5, building: 'farm_plot', crop: 'corn', rarity: 'rare' },
      { index: 6, building: 'workbench', rarity: 'common' },
      { index: 7, building: 'purifier', rarity: 'common' },
      { index: 8, building: 'farm_plot', crop: 'tomato', rarity: 'epic' },
      { index: 9, building: 'biodome', rarity: 'epic' },
      { index: 10, building: 'farm_plot', crop: 'cactus', rarity: 'common' },
      { index: 11, rarity: 'rare' },
      { index: 12, rarity: 'common' },
      { index: 13, building: 'farm_plot', crop: 'wheat', rarity: 'common' },
      { index: 14, rarity: 'common' },
      { index: 15, rarity: 'epic' },
    ];

    const animatedHooks: Array<{ buildingId: BuildingId; hooks: BuildingModelHooks; idx: number }> = [];
    const rarityMotes: THREE.Object3D[] = [];
    const rarityCrystals: THREE.Object3D[] = [];

    showcaseLayout.forEach((slot) => {
      const [px, pz] = getPlotPos(slot.index);
      const slotGroup = new THREE.Group();
      slotGroup.position.set(px, 0, pz);

      const curbMat =
        slot.rarity === 'epic'
          ? palette.epicCurb
          : slot.rarity === 'rare'
            ? palette.rareCurb
            : palette.commonCurb;
      const surfaceMat =
        slot.rarity === 'epic'
          ? palette.epicOasisGrass
          : slot.rarity === 'rare'
            ? palette.rareGrass
            : palette.oliveGrass;

      const curbMesh = new THREE.Mesh(curbGeo, curbMat);
      curbMesh.position.y = 0.02;
      curbMesh.receiveShadow = true;
      curbMesh.castShadow = true;
      slotGroup.add(curbMesh);

      const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
      surfaceMesh.position.y = 0.14;
      surfaceMesh.receiveShadow = true;
      slotGroup.add(surfaceMesh);

      if (slot.rarity !== 'common') {
        const decor = buildPlotRarityDecor(palette, slot.rarity);
        slotGroup.add(decor.group);
        rarityCrystals.push(...decor.crystals);
        rarityMotes.push(...decor.motes);
      }

      if (slot.building) {
        const hooks = buildBuildingModel(palette, slot.building);
        hooks.group.position.y = 0.18;
        if (slot.crop && hooks.cropAnchor) {
          const cropMesh = buildCropMesh(palette, slot.crop);
          hooks.cropAnchor.add(cropMesh);
        }
        slotGroup.add(hooks.group);
        animatedHooks.push({ buildingId: slot.building, hooks, idx: slot.index });
      }

      turntable.add(slotGroup);
    });

    // Place the player's Leader + 2 friendly Chibi Survivors on the oasis paths
    const leaderRig = buildChibiAvatar(palette, { type: 'leader', leaderId });
    leaderRig.group.position.set(-0.2, 0.04, 1.35);
    leaderRig.group.rotation.y = 0.4;
    turntable.add(leaderRig.group);

    const farmerRig = buildChibiAvatar(palette, { type: 'survivor', survivorClass: 'farmer' }, 'rare');
    farmerRig.group.position.set(2.4, 0.04, 1.3);
    farmerRig.group.rotation.y = -0.6;
    turntable.add(farmerRig.group);

    const engRig = buildChibiAvatar(palette, { type: 'survivor', survivorClass: 'engineer' }, 'epic');
    engRig.group.position.set(-3.4, 0.04, -1.2);
    engRig.group.rotation.y = 0.9;
    turntable.add(engRig.group);

    const handleResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      updateCameraFraming(w, h);
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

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

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const delta = Math.min((nowMs - prevMs) / 1000, 0.1);
      prevMs = nowMs;
      elapsed += delta;

      // Gentle turntable rotation & floating bob
      turntable.rotation.y += delta * 0.11;
      turntable.position.y = Math.sin(elapsed * 0.9) * 0.14;

      island.waterMesh.scale.y = 1 + Math.sin(elapsed * 2.2) * 0.08;
      island.waterWheel.rotation.x -= delta * 1.45;
      island.crystalGroup.position.y = 0.14 + Math.sin(elapsed * 1.9) * 0.04;
      island.crystalGroup.rotation.y = elapsed * 0.45;
      island.cloudsGroup.rotation.y += delta * 0.025;

      // Airship hovering & spinning propellers
      airshipRig.propL.rotation.x += delta * 5.2;
      airshipRig.propR.rotation.x -= delta * 5.2;
      airshipRig.airshipGroup.position.set(0, 1.5 + Math.sin(elapsed * 2.0) * 0.1, -0.8);
      airshipRig.airshipGroup.rotation.set(0, 0, Math.sin(elapsed * 1.4) * 0.03);
      airshipRig.beaconRing.rotation.y += delta * 1.2;

      // Animated buildings (windmill blades, chimney smoke, workshop gears)
      animatedHooks.forEach(({ buildingId, hooks, idx }) => {
        if (hooks.rotor) {
          hooks.rotor.rotation.z -= delta * 1.9;
        }
        if (hooks.gears) {
          hooks.gears.forEach((g, gi) => {
            g.rotation.z += delta * 1.1 * (gi % 2 === 0 ? 1 : -1.35);
          });
        }
        if (hooks.smokePuffs) {
          const baseY = buildingId === 'furnace' ? 1.78 : 1.48;
          hooks.smokePuffs.forEach((puff, pIdx) => {
            const phase = (elapsed * 0.42 + pIdx * 0.33 + idx * 0.1) % 1;
            puff.position.y = baseY + phase * 0.72;
            puff.scale.setScalar(0.65 + phase * 0.7);
          });
        }
      });

      rarityCrystals.forEach((cr, idx) => {
        cr.rotation.y += delta * 0.85;
        cr.position.y = (cr.position.y > 0.2 ? 0.34 : 0.12) + Math.sin(elapsed * 2.2 + idx) * 0.02;
      });
      rarityMotes.forEach((mote, mIdx) => {
        const baseAngle = Number(mote.userData.moteAngle ?? 0);
        const baseHeight = Number(mote.userData.moteHeight ?? 0.55);
        const ang = baseAngle + elapsed * 0.85;
        mote.position.set(
          Math.cos(ang) * 0.76,
          baseHeight + Math.sin(elapsed * 2.6 + mIdx) * 0.12,
          Math.sin(ang) * 0.76
        );
      });

      // Chibi idle animations
      leaderRig.auraRing.rotation.y += delta * 1.15;
      farmerRig.auraRing.rotation.y += delta * 1.15;
      engRig.auraRing.rotation.y += delta * 1.15;
      applyChibiIdlePose(leaderRig, 'look_around', elapsed % 4.5, 4.5, 0.2, delta);
      applyChibiIdlePose(farmerRig, 'stretch', (elapsed + 1.2) % 3.5, 3.5, 1.4, delta);
      applyChibiIdlePose(engRig, 'inspect_rest', (elapsed + 2.1) % 4.0, 4.0, 2.5, delta);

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

      curbGeo.dispose();
      surfaceGeo.dispose();
      island.oasisLight.dispose();
      disposeTree(turntable, sharedMaterials);

      skyDome.geometry.dispose();
      skyMat.dispose();
      skyTex.dispose();

      palette.dispose();
      textures.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [leaderId]);

  if (fallbackImage) {
    return (
      <img
        src={TITLE_BACKDROP_IMAGE}
        alt="Oásis pós-apocalíptico de The Last Land"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
    );
  }

  return <div ref={mountRef} className="absolute inset-0 w-full h-full" />;
};
