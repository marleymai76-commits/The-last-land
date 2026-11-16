import * as THREE from 'three';
import { LEADERS } from '../config/gameConfig';
import type { BuildingId, CropId, LeaderId, Rarity, SurvivorClass } from '../types/game';
import type { BaseTextureSet } from './proceduralTextures';

export interface MaterialPalette {
  sandTop: THREE.MeshStandardMaterial;
  sandRim: THREE.MeshStandardMaterial;
  cliff: THREE.MeshStandardMaterial;
  cliffDark: THREE.MeshStandardMaterial;
  meadowGrass: THREE.MeshStandardMaterial;
  cobblePath: THREE.MeshStandardMaterial;
  oliveGrass: THREE.MeshStandardMaterial;
  aridSoil: THREE.MeshStandardMaterial;
  plowedSoil: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  metalBright: THREE.MeshStandardMaterial;
  corrugatedSteel: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  solarBlue: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  creamWall: THREE.MeshStandardMaterial;
  redRock: THREE.MeshStandardMaterial;
  cactusGreen: THREE.MeshStandardMaterial;
  dryShrub: THREE.MeshStandardMaterial;
  oasisWater: THREE.MeshStandardMaterial;
  crystalWater: THREE.MeshStandardMaterial;
  glassDome: THREE.MeshStandardMaterial;
  funnelBlue: THREE.MeshStandardMaterial;
  smoke: THREE.MeshStandardMaterial;
  cloudWhite: THREE.MeshStandardMaterial;
  wheatGold: THREE.MeshStandardMaterial;
  cornYellow: THREE.MeshStandardMaterial;
  leafGreen: THREE.MeshStandardMaterial;
  tomatoRed: THREE.MeshStandardMaterial;
  blossomPink: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  mutantSkin: THREE.MeshStandardMaterial;
  eyeDark: THREE.MeshStandardMaterial;
  balloonCream: THREE.MeshStandardMaterial;
  balloonOrange: THREE.MeshStandardMaterial;
  treeGreenLight: THREE.MeshStandardMaterial;
  treeGreenMid: THREE.MeshStandardMaterial;
  flowerYellow: THREE.MeshStandardMaterial;
  flowerBlue: THREE.MeshStandardMaterial;
  flowerWhite: THREE.MeshStandardMaterial;
  waterFoam: THREE.MeshStandardMaterial;
  commonCurb: THREE.MeshStandardMaterial;
  rareCurb: THREE.MeshStandardMaterial;
  rareGrass: THREE.MeshStandardMaterial;
  rareCrystal: THREE.MeshStandardMaterial;
  epicCurb: THREE.MeshStandardMaterial;
  epicGold: THREE.MeshStandardMaterial;
  epicOasisGrass: THREE.MeshStandardMaterial;
  epicRuneStone: THREE.MeshStandardMaterial;
  epicMote: THREE.MeshStandardMaterial;
  auraCommon: THREE.MeshStandardMaterial;
  auraRare: THREE.MeshStandardMaterial;
  auraEpic: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialPalette(
  textures: BaseTextureSet,
  isSoftwareGl: boolean
): MaterialPalette {
  const created: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(mat: T): T => {
    created.push(mat);
    return mat;
  };

  const sandTop = reg(
    new THREE.MeshStandardMaterial({
      map: textures.aridSoil,
      color: 0xf4b179,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const sandRim = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc26c38,
      roughness: 0.86,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const cliff = reg(
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneCliff,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const cliffDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7c3419,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const meadowGrass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.oliveGrass,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const cobblePath = reg(
    new THREE.MeshStandardMaterial({
      map: textures.cobblePath,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const oliveGrass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.oliveGrass,
      roughness: 0.8,
      metalness: 0.02,
    })
  );
  const aridSoil = reg(
    new THREE.MeshStandardMaterial({
      map: textures.aridSoil,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const plowedSoil = reg(
    new THREE.MeshStandardMaterial({
      map: textures.plowedSoil,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const wood = reg(
    new THREE.MeshStandardMaterial({
      map: textures.woodPlank,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const woodDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x613619,
      roughness: 0.84,
      metalness: 0.05,
      flatShading: true,
    })
  );
  const metal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.4,
      metalness: 0.7,
      flatShading: true,
    })
  );
  const metalBright = reg(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.25,
      metalness: 0.85,
      flatShading: true,
    })
  );
  const corrugatedSteel = reg(
    new THREE.MeshStandardMaterial({
      map: textures.corrugatedSteel,
      roughness: 0.35,
      metalness: 0.72,
    })
  );
  const rustedMetal = reg(
    new THREE.MeshStandardMaterial({
      map: textures.rustedMetal,
      roughness: 0.74,
      metalness: 0.45,
      flatShading: true,
    })
  );
  const copper = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.76,
      flatShading: true,
    })
  );
  const solarBlue = reg(
    new THREE.MeshStandardMaterial({
      map: textures.solarCell,
      roughness: 0.18,
      metalness: 0.52,
    })
  );
  const brick = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd95338,
      roughness: 0.8,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const roofRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.62,
      metalness: 0.06,
      flatShading: true,
    })
  );
  const creamWall = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const redRock = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb85230,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const cactusGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      roughness: 0.68,
      metalness: 0.03,
      flatShading: true,
    })
  );
  const dryShrub = reg(
    new THREE.MeshStandardMaterial({
      color: 0xca8a04,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const oasisWater = reg(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.48,
      roughness: 0.1,
      metalness: 0.18,
      transparent: true,
      opacity: 0.9,
    })
  );
  const crystalWater = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      roughness: 0.14,
      metalness: 0.25,
      flatShading: true,
    })
  );
  const glassDome = reg(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.15,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.42,
      depthWrite: false,
    })
  );
  const funnelBlue = reg(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.2,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const smoke = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf5f5f4,
      roughness: 0.9,
      metalness: 0,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  const cloudWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.25,
      roughness: 0.85,
      metalness: 0,
      flatShading: true,
    })
  );
  const wheatGold = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.66,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const cornYellow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.55,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const leafGreen = reg(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.64,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const tomatoRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.36,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const blossomPink = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.06,
      flatShading: true,
    })
  );
  const warmWindow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.1,
    })
  );
  const skin = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfdba74,
      roughness: 0.68,
      metalness: 0.02,
      flatShading: true,
    })
  );
  const mutantSkin = reg(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      roughness: 0.65,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const eyeDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.3,
      metalness: 0.1,
    })
  );
  const balloonCream = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.65,
      metalness: 0.05,
      flatShading: true,
    })
  );
  const balloonOrange = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.58,
      metalness: 0.08,
      flatShading: true,
    })
  );
  const treeGreenLight = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7ed957,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const treeGreenMid = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4eb849,
      roughness: 0.68,
      metalness: 0.02,
    })
  );
  const flowerYellow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 0.18,
      roughness: 0.45,
      metalness: 0.02,
    })
  );
  const flowerBlue = reg(
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.16,
      roughness: 0.45,
      metalness: 0.02,
    })
  );
  const flowerWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfffdf5,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.15,
      roughness: 0.5,
      metalness: 0.02,
    })
  );
  const waterFoam = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    })
  );
  const commonCurb = reg(
    new THREE.MeshStandardMaterial({
      color: 0x56963c,
      roughness: 0.78,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const rareCurb = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.34,
      flatShading: true,
    })
  );
  const rareGrass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.oliveGrass,
      color: 0x67e8f9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const rareCrystal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.05,
      roughness: 0.14,
      metalness: 0.35,
      flatShading: true,
    })
  );
  const epicCurb = reg(
    new THREE.MeshStandardMaterial({
      color: 0x7e22ce,
      emissive: 0xa855f7,
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.48,
      flatShading: true,
    })
  );
  const epicGold = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.62,
      roughness: 0.2,
      metalness: 0.72,
      flatShading: true,
    })
  );
  const epicOasisGrass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.oliveGrass,
      color: 0x6ee7b7,
      emissive: 0x059669,
      emissiveIntensity: 0.18,
      roughness: 0.62,
      metalness: 0.08,
    })
  );
  const epicRuneStone = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.45,
      roughness: 0.42,
      metalness: 0.35,
      flatShading: true,
    })
  );
  const epicMote = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xc084fc,
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.25,
      flatShading: true,
    })
  );
  const auraCommon = reg(
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x16a34a,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      transparent: true,
      opacity: 0.68,
    })
  );
  const auraRare = reg(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.86,
    })
  );
  const auraEpic = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.0,
      roughness: 0.18,
      transparent: true,
      opacity: 0.92,
    })
  );

  return {
    sandTop,
    sandRim,
    cliff,
    cliffDark,
    meadowGrass,
    cobblePath,
    oliveGrass,
    aridSoil,
    plowedSoil,
    wood,
    woodDark,
    metal,
    metalBright,
    corrugatedSteel,
    rustedMetal,
    copper,
    solarBlue,
    brick,
    roofRed,
    creamWall,
    redRock,
    cactusGreen,
    dryShrub,
    oasisWater,
    crystalWater,
    glassDome,
    funnelBlue,
    smoke,
    cloudWhite,
    wheatGold,
    cornYellow,
    leafGreen,
    tomatoRed,
    blossomPink,
    warmWindow,
    skin,
    mutantSkin,
    eyeDark,
    balloonCream,
    balloonOrange,
    treeGreenLight,
    treeGreenMid,
    flowerYellow,
    flowerBlue,
    flowerWhite,
    waterFoam,
    commonCurb,
    rareCurb,
    rareGrass,
    rareCrystal,
    epicCurb,
    epicGold,
    epicOasisGrass,
    epicRuneStone,
    epicMote,
    auraCommon,
    auraRare,
    auraEpic,
    dispose: () => {
      created.forEach((m) => m.dispose());
    },
  };
}

function shadowAll(group: THREE.Object3D, cast = true, receive = true) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createLowPolyRock(mat: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 * scale, 0), mat.redRock);
  main.scale.set(1.2, 0.78, 0.95);
  main.position.y = 0.25 * scale;
  main.rotation.set(0.2, 0.5, 0.1);
  g.add(main);

  const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 * scale, 0), mat.cliffDark);
  sub.position.set(0.32 * scale, 0.15 * scale, 0.16 * scale);
  sub.rotation.set(0.4, 1.1, 0.2);
  g.add(sub);

  shadowAll(g);
  return g;
}

function createCartoonTree(mat: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 0.78 * scale, 8),
    mat.wood
  );
  trunk.position.y = 0.39 * scale;
  g.add(trunk);

  // Smooth round multi-lobe WidiLand cartoon canopy
  const crownMain = new THREE.Mesh(
    new THREE.SphereGeometry(0.5 * scale, 12, 9),
    mat.treeGreenMid
  );
  crownMain.position.y = 0.96 * scale;
  g.add(crownMain);

  const crownTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.36 * scale, 11, 8),
    mat.treeGreenLight
  );
  crownTop.position.set(0.14 * scale, 1.24 * scale, 0.1 * scale);
  g.add(crownTop);

  const crownSide = new THREE.Mesh(
    new THREE.SphereGeometry(0.32 * scale, 10, 8),
    mat.treeGreenLight
  );
  crownSide.position.set(-0.26 * scale, 0.92 * scale, -0.14 * scale);
  g.add(crownSide);

  shadowAll(g);
  return g;
}

function createFlowerCluster(
  mat: MaterialPalette,
  petalMat: THREE.Material,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const leaf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.2 * scale, 0.04 * scale, 7),
    mat.treeGreenMid
  );
  leaf.position.y = 0.02 * scale;
  g.add(leaf);

  const offsets: Array<[number, number, number]> = [
    [-0.08, 0.08, -0.05],
    [0.09, 0.1, 0.04],
    [0.0, 0.09, 0.09],
  ];
  offsets.forEach(([ox, oy, oz]) => {
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.065 * scale, 7, 5),
      petalMat
    );
    bloom.scale.set(1.15, 0.65, 1.15);
    bloom.position.set(ox * scale, oy * scale, oz * scale);
    g.add(bloom);

    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 * scale, 6, 4),
      mat.flowerYellow
    );
    center.position.set(ox * scale, (oy + 0.025) * scale, oz * scale);
    g.add(center);
  });

  shadowAll(g, false, true);
  return g;
}

function createDesertCactus(mat: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.13 * scale, 0.9 * scale, 7),
    mat.cactusGreen
  );
  trunk.position.y = 0.45 * scale;
  g.add(trunk);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 7, 5), mat.cactusGreen);
  cap.position.y = 0.9 * scale;
  g.add(cap);

  const armL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075 * scale, 0.08 * scale, 0.4 * scale, 6),
    mat.cactusGreen
  );
  armL.position.set(-0.18 * scale, 0.58 * scale, 0);
  armL.rotation.z = 0.35;
  g.add(armL);

  const armR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * scale, 0.075 * scale, 0.34 * scale, 6),
    mat.cactusGreen
  );
  armR.position.set(0.17 * scale, 0.48 * scale, 0);
  armR.rotation.z = -0.35;
  g.add(armR);

  const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 * scale, 0), mat.blossomPink);
  flower.position.y = 1.02 * scale;
  g.add(flower);

  shadowAll(g);
  return g;
}

function createDryShrub(mat: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i += 1) {
    const twig = new THREE.Mesh(
      new THREE.ConeGeometry(0.16 * scale, 0.36 * scale, 5),
      i === 1 ? mat.leafGreen : mat.dryShrub
    );
    twig.position.set((i - 1) * 0.1 * scale, 0.16 * scale, (i % 2 === 0 ? 0.06 : -0.06) * scale);
    twig.rotation.set((i - 1) * 0.25, i * 0.8, (1 - i) * 0.3);
    g.add(twig);
  }
  shadowAll(g, true, false);
  return g;
}

function createScrapFence(mat: MaterialPalette, length = 1.8): THREE.Group {
  const g = new THREE.Group();
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), mat.woodDark);
  postL.position.set(-length * 0.42, 0.25, 0);
  g.add(postL);

  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), mat.woodDark);
  postR.position.set(length * 0.42, 0.25, 0);
  g.add(postR);

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.06), mat.wood);
  railTop.position.set(0, 0.36, 0.04);
  g.add(railTop);

  const railBot = new THREE.Mesh(new THREE.BoxGeometry(length * 0.96, 0.07, 0.05), mat.wood);
  railBot.position.set(0, 0.18, 0.04);
  g.add(railBot);

  shadowAll(g);
  return g;
}

function createCartoonCloud(mat: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const puffs: Array<[number, number, number, number]> = [
    [0, 0, 0, 0.85],
    [-0.68, -0.1, 0.1, 0.62],
    [0.72, -0.12, -0.08, 0.66],
    [0.24, 0.24, 0.14, 0.54],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat.cloudWhite);
    m.scale.set(1.2, 0.82, 0.95);
    m.position.set(x * scale, y * scale, z * scale);
    g.add(m);
  });
  return g;
}

/**
 * Sparkling blue stream cutting along the right flank of the island
 * with a wooden footbridge and a rotating cartoon waterwheel!
 */
function createStreamAndWaterwheel(mat: MaterialPalette): {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterWheel: THREE.Group;
  crystalGroup: THREE.Group;
} {
  const group = new THREE.Group();

  // Lush moss apron along stream bank
  const bankApron = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 8.8), mat.meadowGrass);
  bankApron.position.set(6.75, 0.01, 0.2);
  group.add(bankApron);

  // Sparkling turquoise stream channel with foam ripples
  const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 8.3), mat.oasisWater);
  waterMesh.position.set(6.85, 0.06, 0.2);
  group.add(waterMesh);

  [-2.6, -0.7, 1.1, 3.2].forEach((fz, idx) => {
    const ripple = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.24), mat.waterFoam);
    ripple.position.set(6.85 + (idx % 2 === 0 ? -0.16 : 0.16), 0.13, fz);
    group.add(ripple);
  });

  // Stone pebbles along stream bank
  for (let i = 0; i < 8; i += 1) {
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat.redRock);
    pebble.scale.set(1.2, 0.65, 1.0);
    pebble.position.set(i % 2 === 0 ? 5.95 : 7.68, 0.08, -3.2 + i * 0.95);
    group.add(pebble);
  }

  // Wooden Footbridge crossing stream at z = 2.6
  const bridge = new THREE.Group();
  bridge.position.set(6.85, 0.16, 2.55);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 1.1), mat.wood);
  bridge.add(deck);
  const railN = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.06), mat.woodDark);
  railN.position.set(0, 0.3, -0.5);
  bridge.add(railN);
  const railS = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.06), mat.woodDark);
  railS.position.set(0, 0.3, 0.5);
  bridge.add(railS);
  [
    [-0.85, -0.5],
    [0.85, -0.5],
    [-0.85, 0.5],
    [0.85, 0.5],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), mat.woodDark);
    post.position.set(px, 0.16, pz);
    bridge.add(post);
  });
  group.add(bridge);

  // Wooden Mill Frame + Rotating Waterwheel at z = -0.6
  const millHousing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.9), mat.creamWall);
  millHousing.position.set(5.85, 0.36, -0.6);
  group.add(millHousing);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.45, 4), mat.roofRed);
  millRoof.rotation.y = Math.PI / 4;
  millRoof.position.set(5.85, 0.92, -0.6);
  group.add(millRoof);

  const waterWheel = new THREE.Group();
  waterWheel.position.set(6.48, 0.56, -0.6);
  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 7, 14), mat.woodDark);
  rim1.rotation.y = Math.PI / 2;
  rim1.position.x = -0.16;
  waterWheel.add(rim1);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 7, 14), mat.woodDark);
  rim2.rotation.y = Math.PI / 2;
  rim2.position.x = 0.16;
  waterWheel.add(rim2);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 8), mat.metal);
  axle.rotation.z = Math.PI / 2;
  waterWheel.add(axle);

  for (let p = 0; p < 8; p += 1) {
    const a = (p / 8) * Math.PI * 2;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.22), mat.wood);
    paddle.position.set(0, Math.sin(a) * 0.55, Math.cos(a) * 0.55);
    paddle.rotation.x = -a;
    waterWheel.add(paddle);
  }
  group.add(waterWheel);

  // Glowing crystal cluster by stream bend
  const crystalGroup = new THREE.Group();
  crystalGroup.position.set(6.1, 0.14, 1.15);
  const shard1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat.crystalWater);
  shard1.scale.set(0.65, 1.75, 0.65);
  shard1.position.y = 0.22;
  crystalGroup.add(shard1);
  const shard2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mat.crystalWater);
  shard2.scale.set(0.6, 1.4, 0.6);
  shard2.position.set(0.18, 0.12, 0.1);
  shard2.rotation.z = -0.35;
  crystalGroup.add(shard2);
  group.add(crystalGroup);

  shadowAll(group, true, true);
  waterMesh.castShadow = false;
  bankApron.castShadow = false;

  return { group, waterMesh, waterWheel, crystalGroup };
}

export interface IslandSceneRig {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterWheel: THREE.Group;
  crystalGroup: THREE.Group;
  oasisLight: THREE.PointLight;
  cloudsGroup: THREE.Group;
}

export function buildFloatingIsland(mat: MaterialPalette): IslandSceneRig {
  const group = new THREE.Group();

  // Main elevated plateau top (warm terracotta desert border)
  const plateauTop = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.9, 0.65, 8), mat.sandTop);
  plateauTop.position.y = -0.325;
  plateauTop.rotation.y = Math.PI / 8;
  plateauTop.receiveShadow = true;
  plateauTop.castShadow = true;
  group.add(plateauTop);

  // Vibrant Cartoon Green Restored Oasis Meadow covering the inner base
  const meadowBase = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.95, 0.08, 12), mat.meadowGrass);
  meadowBase.position.set(-0.2, 0.015, 0.15);
  meadowBase.receiveShadow = true;
  group.add(meadowBase);

  // Reddish/sandy layered cliffs
  const cliffMid = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 7.6, 2.0, 8), mat.cliff);
  cliffMid.position.y = -1.62;
  cliffMid.rotation.y = Math.PI / 8;
  cliffMid.receiveShadow = true;
  cliffMid.castShadow = true;
  group.add(cliffMid);

  const cliffBot = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 2.5, 2.1, 8), mat.cliffDark);
  cliffBot.position.y = -3.6;
  cliffBot.rotation.y = Math.PI / 8;
  group.add(cliffBot);

  const spikeAngles = [0.3, 1.4, 2.6, 3.8, 5.1];
  spikeAngles.forEach((ang, idx) => {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.95 + (idx % 2) * 0.35, 1.8 + (idx % 3) * 0.45, 5),
      mat.cliffDark
    );
    const rad = 4.6 + (idx % 2) * 1.1;
    spike.position.set(Math.cos(ang) * rad, -3.25, Math.sin(ang) * rad);
    spike.rotation.x = Math.PI;
    group.add(spike);
  });

  // Central grid border frame around the 4x4 plots
  const gridFrame = new THREE.Mesh(new THREE.BoxGeometry(10.85, 0.12, 10.85), mat.sandRim);
  gridFrame.position.y = -0.04;
  gridFrame.receiveShadow = true;
  group.add(gridFrame);

  // Winding Cobble Walking Paths: Perimeter Promenade + Cross-Aisles Between Buildings + Bridge Spur
  const pathSegments: Array<[number, number, number, number]> = [
    [-5.15, 0.0, 0.72, 11.4], // West promenade (Silo & Order Board)
    [5.15, 0.0, 0.62, 11.3], // East promenade (Stream & Mill)
    [0.0, -5.35, 11.0, 0.72], // North promenade (Airship Sky-Dock)
    [0.0, 5.35, 11.0, 0.72], // South promenade
    // Internal 4x4 grid cobble corridors between buildings
    [-2.55, 0.0, 0.46, 10.6],
    [0.0, 0.0, 0.46, 10.6],
    [2.55, 0.0, 0.46, 10.6],
    [0.0, -2.55, 10.2, 0.46],
    [0.0, 0.0, 10.2, 0.46],
    [0.0, 2.55, 10.2, 0.46],
    // Bridge approach spur
    [5.6, 2.55, 0.8, 0.78],
  ];
  pathSegments.forEach(([x, z, w, d]) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mat.cobblePath);
    seg.position.set(x, 0.024, z);
    seg.receiveShadow = true;
    group.add(seg);
  });

  // Sparkling Blue Stream & Rotating Waterwheel on right flank
  const stream = createStreamAndWaterwheel(mat);
  group.add(stream.group);

  const oasisLight = new THREE.PointLight(0x38bdf8, 1.6, 6.0, 2);
  oasisLight.position.set(6.4, 1.0, 1.2);
  group.add(oasisLight);

  // Stylized Round-Canopy Cartoon Trees
  const treePlacements: Array<[number, number, number]> = [
    [-7.6, -5.2, 1.12],
    [-4.6, 6.8, 1.02],
    [5.0, -6.4, 1.08],
    [4.8, 6.6, 0.98],
    [-8.1, -3.1, 0.88],
    [8.0, 1.8, 0.94],
  ];
  treePlacements.forEach(([x, z, sc]) => {
    const t = createCartoonTree(mat, sc);
    t.position.set(x, 0, z);
    group.add(t);
  });

  // Colorful Cartoon Flower Clusters along meadow & paths
  const flowerSpecs: Array<[number, number, THREE.Material, number]> = [
    [-5.8, 4.9, mat.flowerYellow, 1.1],
    [-6.0, -4.4, mat.flowerBlue, 1.05],
    [-3.7, 6.1, mat.blossomPink, 1.0],
    [1.3, 6.1, mat.flowerYellow, 1.05],
    [5.75, 4.4, mat.flowerWhite, 1.1],
    [5.7, -3.7, mat.blossomPink, 1.0],
    [3.8, -5.9, mat.flowerBlue, 1.0],
    [-2.1, -6.0, mat.flowerYellow, 0.95],
  ];
  flowerSpecs.forEach(([fx, fz, pMat, sc]) => {
    const fl = createFlowerCluster(mat, pMat, sc);
    fl.position.set(fx, 0.04, fz);
    group.add(fl);
  });

  // Low-Poly Terracotta Rocks
  const rockPlacements: Array<[number, number, number, number]> = [
    [-7.8, 0.4, 1.25, 0.4],
    [-6.6, 6.2, 1.15, 1.1],
    [3.2, -7.2, 1.25, 2.0],
    [7.8, -5.0, 1.1, 1.4],
    [-2.4, -7.4, 0.95, 0.2],
  ];
  rockPlacements.forEach(([x, z, sc, rot]) => {
    const r = createLowPolyRock(mat, sc);
    r.position.set(x, 0, z);
    r.rotation.y = rot;
    group.add(r);
  });

  // Desert Cacti
  const cactusPlacements: Array<[number, number, number, number]> = [
    [-7.4, 5.0, 0.95, 1.4],
    [7.7, 4.6, 0.9, 0.7],
    [-4.8, -6.9, 1.05, 2.2],
    [2.1, 6.9, 0.9, 0.8],
  ];
  cactusPlacements.forEach(([x, z, sc, rot]) => {
    const c = createDesertCactus(mat, sc);
    c.position.set(x, 0, z);
    c.rotation.y = rot;
    group.add(c);
  });

  // Shrubs
  const shrubPlacements: Array<[number, number, number]> = [
    [-7.9, -1.6, 1.05],
    [7.8, -2.5, 1.0],
    [-1.2, 6.9, 1.05],
    [3.5, 6.8, 0.9],
  ];
  shrubPlacements.forEach(([x, z, sc]) => {
    const s = createDryShrub(mat, sc);
    s.position.set(x, 0, z);
    group.add(s);
  });

  // Wooden Perimeter Fences
  const fences: Array<[number, number, number]> = [
    [-5.95, 0.1, Math.PI / 2],
    [-3.1, 5.95, 0],
    [3.1, 5.95, 0],
  ];
  fences.forEach(([x, z, rot]) => {
    const f = createScrapFence(mat, 1.9);
    f.position.set(x, 0, z);
    f.rotation.y = rot;
    group.add(f);
  });

  // Stylized Fluffy 3D Clouds orbiting slowly in the sky
  const cloudsGroup = new THREE.Group();
  const cloudSpecs: Array<[number, number, number, number]> = [
    [-16, 10.5, -14, 1.35],
    [15, 11.2, -16, 1.45],
    [-18, 9.2, 12, 1.15],
    [17, 9.8, 14, 1.25],
    [0, 12.0, -21, 1.55],
    [-22, 10.0, -1, 1.2],
  ];
  cloudSpecs.forEach(([x, y, z, sc], idx) => {
    const c = createCartoonCloud(mat, sc);
    c.position.set(x, y, z);
    c.rotation.y = idx * 0.9;
    cloudsGroup.add(c);
  });

  return {
    group,
    waterMesh: stream.waterMesh,
    waterWheel: stream.waterWheel,
    crystalGroup: stream.crystalGroup,
    oasisLight,
    cloudsGroup,
  };
}

/**
 * Clickable Landmark 1: Cylindrical Corrugated Metal Silo (Armazém)
 */
export interface SiloLandmarkRig {
  group: THREE.Group;
  fillBar: THREE.Mesh;
}

export function buildSiloLandmark(mat: MaterialPalette): SiloLandmarkRig {
  const group = new THREE.Group();
  group.userData.landmarkId = 'silo';

  // Concrete / Stone Base Plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.26, 0.24, 14), mat.sandRim);
  plinth.position.y = 0.12;
  group.add(plinth);

  // Main Corrugated Cylindrical Silo Body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 16), mat.corrugatedSteel);
  body.position.y = 1.34;
  group.add(body);

  // Conical Cartoon Red-Orange Cap Roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.72, 16), mat.roofRed);
  roof.position.y = 2.78;
  group.add(roof);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 10), mat.metalBright);
  finial.position.y = 3.2;
  group.add(finial);

  // Steel Ladder up the side
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.06), mat.metal);
  railL.position.set(-0.22, 1.32, 0.96);
  group.add(railL);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.1, 0.06), mat.metal);
  railR.position.set(0.22, 1.32, 0.96);
  group.add(railR);
  for (let r = 0; r < 6; r += 1) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.04), mat.metalBright);
    rung.position.set(0, 0.45 + r * 0.33, 0.97);
    group.add(rung);
  }

  // Fill Gauge Indicator Window on right-front
  const gaugeBacking = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.28, 0.08), mat.woodDark);
  gaugeBacking.position.set(0.7, 1.3, 0.66);
  gaugeBacking.rotation.y = 0.72;
  group.add(gaugeBacking);

  const fillMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const fillBar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.18, 0.1), fillMat);
  fillBar.position.set(0.71, 1.3, 0.67);
  fillBar.rotation.y = 0.72;
  group.add(fillBar);

  // Side Grain Crate
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.48), mat.wood);
  crate.position.set(-0.95, 0.28, 0.6);
  crate.rotation.y = 0.35;
  group.add(crate);

  shadowAll(group);
  return { group, fillBar };
}

/**
 * Clickable Landmark 2: Quadro de Pedidos (Order Board)
 */
export function buildOrderBoardLandmark(mat: MaterialPalette): THREE.Group {
  const group = new THREE.Group();
  group.userData.landmarkId = 'order_board';

  // Stone platform
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.1), mat.sandRim);
  pad.position.y = 0.07;
  group.add(pad);

  // Twin Wooden Support Posts
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), mat.woodDark);
  postL.position.set(-0.68, 0.82, 0);
  group.add(postL);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), mat.woodDark);
  postR.position.set(0.68, 0.82, 0);
  group.add(postR);

  // Bulletin Board Backing
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.92, 0.12), mat.wood);
  board.position.set(0, 1.0, 0);
  group.add(board);

  // 4 Colorful Order Cards pinned to the Board
  const noteColors = [0xfef08a, 0xbae6fd, 0xbbf7d0, 0xfecaca];
  noteColors.forEach((col, idx) => {
    const nx = idx % 2 === 0 ? -0.3 : 0.3;
    const ny = idx < 2 ? 1.18 : 0.8;
    const noteMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), noteMat);
    note.position.set(nx, ny, 0.08);
    note.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.06;
    group.add(note);
  });

  // Cheerful Awning Roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 0.78), mat.copper);
  roof.position.set(0, 1.62, 0.08);
  roof.rotation.x = 0.24;
  group.add(roof);

  // Glowing Lantern on right post
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat.warmWindow);
  lantern.position.set(0.84, 1.35, 0.14);
  group.add(lantern);

  shadowAll(group);
  return group;
}

/**
 * Clickable Landmark 3: Sky-Dock & Cartoon Cargo Airship (Nave de Carga)
 */
export interface AirshipLandmarkRig {
  group: THREE.Group;
  airshipGroup: THREE.Group;
  propL: THREE.Object3D;
  propR: THREE.Object3D;
  beaconMat: THREE.MeshStandardMaterial;
  beaconRing: THREE.Mesh;
}

export function buildAirshipDockLandmark(mat: MaterialPalette): AirshipLandmarkRig {
  const group = new THREE.Group();
  group.userData.landmarkId = 'airship';

  // Wooden Sky-Dock Pier extending off the island edge
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.2), mat.wood);
  pier.position.set(0, 0.1, -0.45);
  group.add(pier);

  [
    [-1.1, -1.4],
    [1.1, -1.4],
    [-1.1, 0.45],
    [1.1, 0.45],
  ].forEach(([px, pz]) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.48, 8), mat.woodDark);
    bollard.position.set(px, 0.34, pz);
    group.add(bollard);
  });

  // Beacon Lamp on dock corner
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), beaconMat);
  beaconRing.position.set(1.15, 0.72, 0.45);
  group.add(beaconRing);

  // Cartoon Cargo Airship
  const airshipGroup = new THREE.Group();
  airshipGroup.position.set(0, 1.35, -0.8);

  // Dirigible Balloon Envelope (multi-band capsule/ellipsoid look)
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), mat.balloonCream);
  hull.scale.set(1.72, 0.86, 0.88);
  hull.position.y = 1.02;
  airshipGroup.add(hull);

  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 8, 16), mat.balloonOrange);
  stripe.rotation.y = Math.PI / 2;
  stripe.position.set(0, 1.02, 0);
  airshipGroup.add(stripe);

  const noseCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 10), mat.copper);
  noseCap.rotation.z = -Math.PI / 2;
  noseCap.position.set(1.56, 1.02, 0);
  airshipGroup.add(noseCap);

  // Tail Fins
  const finTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.06), mat.roofRed);
  finTop.position.set(-1.38, 1.38, 0);
  finTop.rotation.z = 0.25;
  airshipGroup.add(finTop);

  const finSideL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.56), mat.roofRed);
  finSideL.position.set(-1.38, 1.02, -0.45);
  airshipGroup.add(finSideL);
  const finSideR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.56), mat.roofRed);
  finSideR.position.set(-1.38, 1.02, 0.45);
  airshipGroup.add(finSideR);

  // Wooden Cargo Gondola suspended under balloon
  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.46, 0.72), mat.wood);
  gondola.position.set(0, 0.08, 0);
  airshipGroup.add(gondola);

  const crateInCargo = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), mat.copper);
  crateInCargo.position.set(-0.22, 0.32, 0);
  airshipGroup.add(crateInCargo);

  const cabinWindow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.76), mat.warmWindow);
  cabinWindow.position.set(0.38, 0.14, 0);
  airshipGroup.add(cabinWindow);

  // Struts connecting gondola & balloon
  [
    [-0.45, -0.28],
    [0.45, -0.28],
    [-0.45, 0.28],
    [0.45, 0.28],
  ].forEach(([sx, sz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), mat.woodDark);
    strut.position.set(sx, 0.42, sz);
    airshipGroup.add(strut);
  });

  // Twin Spinning Brass Propellers
  const makeProp = (zOffset: number): THREE.Group => {
    const p = new THREE.Group();
    p.position.set(-0.72, 0.18, zOffset);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.09), mat.metalBright);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.52), mat.metalBright);
    p.add(b1, b2);
    return p;
  };
  const propL = makeProp(-0.48);
  const propR = makeProp(0.48);
  airshipGroup.add(propL, propR);

  group.add(airshipGroup);
  shadowAll(group);

  return { group, airshipGroup, propL, propR, beaconMat, beaconRing };
}

/**
 * Chibi / Cartoon 3D Avatar Rig (supports all 4 Leaders + 3 Survivor Classes)
 */
export interface ChibiAvatarRig {
  group: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  auraRing: THREE.Group;
}

export function buildChibiAvatar(
  mat: MaterialPalette,
  kind:
    | { type: 'leader'; leaderId: LeaderId }
    | { type: 'survivor'; survivorClass: SurvivorClass },
  rarityOverride?: Rarity,
  starsOverride = 1
): ChibiAvatarRig {
  const g = new THREE.Group();
  const rarity: Rarity =
    rarityOverride ??
    (kind.type === 'leader' ? LEADERS[kind.leaderId]?.rarity ?? 'common' : 'common');
  const stars = Math.min(5, Math.max(1, Math.floor(starsOverride || 1)));

  let suitColor = 0xd97706;
  let hatColor = 0x78350f;
  let useMutantSkin = false;
  let isCyborg = false;
  let isNomad = false;
  let isBotanical = false;

  if (kind.type === 'leader') {
    if (kind.leaderId === 'common_survivor') {
      suitColor = 0xb45309;
      hatColor = 0xf59e0b;
    } else if (kind.leaderId === 'desert_nomad') {
      suitColor = 0x0284c7;
      hatColor = 0xe0f2fe;
      isNomad = true;
    } else if (kind.leaderId === 'botanical_mutant') {
      suitColor = 0x10b981;
      hatColor = 0x22c55e;
      useMutantSkin = true;
      isBotanical = true;
    } else {
      suitColor = 0xea580c;
      hatColor = 0x475569;
      isCyborg = true;
    }
  } else {
    if (kind.survivorClass === 'engineer') {
      suitColor = 0xf59e0b;
      hatColor = 0xfacc15;
    } else if (kind.survivorClass === 'farmer') {
      suitColor = 0x22c55e;
      hatColor = 0xd97706;
    } else {
      suitColor = 0x38bdf8;
      hatColor = 0x0369a1;
    }
  }

  const suitMat = new THREE.MeshStandardMaterial({
    color: suitColor,
    roughness: 0.55,
    metalness: 0.08,
    flatShading: true,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: hatColor,
    roughness: 0.5,
    metalness: 0.12,
    flatShading: true,
  });

  // Articulated Chibi Legs (bottom sits flush at y = 0)
  const legL = new THREE.Group();
  legL.position.set(-0.075, 0.16, 0);
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.1), mat.woodDark);
  legLMesh.position.y = -0.08;
  legL.add(legLMesh);
  g.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.075, 0.16, 0);
  const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.1), mat.woodDark);
  legRMesh.position.y = -0.08;
  legR.add(legRMesh);
  g.add(legR);

  // Articulated Upper Body pivoted at hips (y = 0.16) for breathing, stretching & lean
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.16, 0);
  g.add(upperBody);

  // Chubby Cartoon Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.28, 8), suitMat);
  torso.position.y = 0.14;
  upperBody.add(torso);

  // Arms pivoted at shoulders
  const armL = new THREE.Group();
  armL.position.set(-0.19, 0.22, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), suitMat);
  armLMesh.position.y = -0.09;
  armL.add(armLMesh);
  upperBody.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.19, 0.22, 0);
  const armRMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.2, 0.08),
    isCyborg ? mat.metalBright : suitMat
  );
  armRMesh.position.y = -0.09;
  armR.add(armRMesh);
  upperBody.add(armR);

  // Articulated Head Group pivoted at neck (y = 0.28 inside upperBody -> 0.44 world)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, 0);
  upperBody.add(headGroup);

  // Oversized Cute Chibi Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    useMutantSkin ? mat.mutantSkin : mat.skin
  );
  head.position.y = 0.14;
  headGroup.add(head);

  // Cute Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), mat.eyeDark);
  eyeL.position.set(-0.06, 0.15, 0.15);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), mat.eyeDark);
  eyeR.position.set(0.06, 0.15, 0.15);
  headGroup.add(eyeL, eyeR);

  // Species / Class Distinct Hat or Accessory
  if (isNomad) {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 8), hatMat);
    hood.position.y = 0.3;
    headGroup.add(hood);
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), mat.copper);
    goggles.position.set(0, 0.18, 0.14);
    headGroup.add(goggles);
  } else if (isBotanical) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 5), mat.leafGreen);
    stem.position.y = 0.34;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mat.leafGreen);
    leaf.position.set(0.05, 0.42, 0);
    headGroup.add(stem, leaf);
  } else if (isCyborg) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.09), mat.warmWindow);
    visor.position.set(0.04, 0.16, 0.14);
    headGroup.add(visor);
  } else {
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10), hatMat);
    hatBrim.position.y = 0.27;
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.11, 10), hatMat);
    hatCrown.position.y = 0.33;
    headGroup.add(hatBrim, hatCrown);
  }

  // Leader Crown/Star Marker or Evolved Survivor Star Halo (★ to ★★★★★)
  if (kind.type === 'leader') {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      rarity === 'epic' ? mat.epicMote : rarity === 'rare' ? mat.rareCrystal : mat.wheatGold
    );
    star.position.y = 0.54;
    headGroup.add(star);
  } else if (stars >= 2) {
    const starArc = new THREE.Group();
    starArc.position.y = 0.5;
    const spread = 0.065;
    for (let sIdx = 0; sIdx < stars; sIdx += 1) {
      const offset = (sIdx - (stars - 1) / 2) * spread;
      const starGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        stars >= 5 ? mat.epicMote : mat.epicGold
      );
      starGem.position.set(offset, Math.abs(offset) * -0.25, 0);
      starArc.add(starGem);
    }
    headGroup.add(starArc);
    const scaleBoost = 1 + (stars - 1) * 0.03;
    g.scale.setScalar(scaleBoost);
  }

  // Rarity Ground Aura Ring under Chibi Avatar
  const auraRing = new THREE.Group();
  auraRing.position.y = 0.025;
  if (rarity === 'epic') {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 6, 20), mat.auraEpic);
    outer.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 6, 18), mat.epicGold);
    inner.rotation.x = Math.PI / 2;
    auraRing.add(outer, inner);
    for (let k = 0; k < 4; k += 1) {
      const a = (k / 4) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mat.epicMote);
      bead.position.set(Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28);
      auraRing.add(bead);
    }
  } else if (rarity === 'rare') {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.02, 6, 18), mat.auraRare);
    outer.rotation.x = Math.PI / 2;
    auraRing.add(outer);
    for (let k = 0; k < 2; k += 1) {
      const a = k * Math.PI;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), mat.rareCrystal);
      shard.position.set(Math.cos(a) * 0.25, 0.04, Math.sin(a) * 0.25);
      auraRing.add(shard);
    }
  } else {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 16), mat.auraCommon);
    outer.rotation.x = Math.PI / 2;
    auraRing.add(outer);
  }
  g.add(auraRing);

  shadowAll(g);
  auraRing.traverse((c) => {
    c.castShadow = false;
  });
  return { group: g, upperBody, headGroup, legL, legR, armL, armR, auraRing };
}

export interface PlotRarityDecorRig {
  group: THREE.Group;
  crystals: THREE.Object3D[];
  motes: THREE.Object3D[];
}

export function buildPlotRarityDecor(mat: MaterialPalette, rarity: Rarity): PlotRarityDecorRig {
  const group = new THREE.Group();
  const crystals: THREE.Object3D[] = [];
  const motes: THREE.Object3D[] = [];

  if (rarity === 'common') {
    return { group, crystals, motes };
  }

  const corners: Array<[number, number, number]> = [
    [-0.92, -0.92, 0.4],
    [0.92, -0.92, 1.9],
    [-0.92, 0.92, 3.6],
    [0.92, 0.92, 5.1],
  ];

  if (rarity === 'rare') {
    // 4-sided glowing sapphire border around the plot perimeter
    const rareBarH = new THREE.BoxGeometry(1.94, 0.04, 0.055);
    const rareBarV = new THREE.BoxGeometry(0.055, 0.04, 1.94);
    const rN = new THREE.Mesh(rareBarH, mat.rareCrystal);
    rN.position.set(0, 0.16, -0.96);
    const rS = new THREE.Mesh(rareBarH, mat.rareCrystal);
    rS.position.set(0, 0.16, 0.96);
    const rW = new THREE.Mesh(rareBarV, mat.rareCrystal);
    rW.position.set(-0.96, 0.16, 0);
    const rE = new THREE.Mesh(rareBarV, mat.rareCrystal);
    rE.position.set(0.96, 0.16, 0);
    group.add(rN, rS, rW, rE);

    corners.forEach(([cx, cz, rot], idx) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, 0.12, cz);

      const mainShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat.rareCrystal);
      mainShard.scale.set(0.65, 1.65, 0.65);
      mainShard.position.y = 0.14;
      mainShard.rotation.set(0.15 * (idx % 2 ? 1 : -1), rot, -0.18);
      cluster.add(mainShard);

      const sideShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat.crystalWater);
      sideShard.scale.set(0.6, 1.35, 0.6);
      sideShard.position.set(cx > 0 ? -0.09 : 0.09, 0.08, cz > 0 ? -0.06 : 0.06);
      sideShard.rotation.set(0.3, rot + 0.8, 0.35);
      cluster.add(sideShard);

      group.add(cluster);
      crystals.push(cluster);
    });
    shadowAll(group, true, false);
    return { group, crystals, motes };
  }

  // Epic: Runic corner pillars + dual purple/golden rim trim + floating magic motes
  const trimBarH = new THREE.BoxGeometry(1.94, 0.045, 0.06);
  const trimBarV = new THREE.BoxGeometry(0.06, 0.045, 1.94);
  const tN = new THREE.Mesh(trimBarH, mat.epicGold);
  tN.position.set(0, 0.165, -0.96);
  const tS = new THREE.Mesh(trimBarH, mat.epicGold);
  tS.position.set(0, 0.165, 0.96);
  const tW = new THREE.Mesh(trimBarV, mat.epicGold);
  tW.position.set(-0.96, 0.165, 0);
  const tE = new THREE.Mesh(trimBarV, mat.epicGold);
  tE.position.set(0.96, 0.165, 0);
  group.add(tN, tS, tW, tE);

  corners.forEach(([cx, cz], idx) => {
    const pillar = new THREE.Group();
    pillar.position.set(cx, 0.12, cz);

    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.24, 6), mat.epicRuneStone);
    baseStone.position.y = 0.12;
    pillar.add(baseStone);

    const runeCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), mat.epicGold);
    runeCap.position.y = 0.34;
    runeCap.rotation.y = idx * 0.7;
    pillar.add(runeCap);

    group.add(pillar);
    crystals.push(runeCap);
  });

  for (let m = 0; m < 6; m += 1) {
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), mat.epicMote);
    const ang = (m / 6) * Math.PI * 2;
    mote.position.set(Math.cos(ang) * 0.78, 0.45 + (m % 3) * 0.22, Math.sin(ang) * 0.78);
    mote.userData.moteAngle = ang;
    mote.userData.moteHeight = 0.45 + (m % 3) * 0.22;
    group.add(mote);
    motes.push(mote);
  }

  shadowAll(group, true, false);
  return { group, crystals, motes };
}

export function buildRubbleGroup(
  mat: MaterialPalette,
  variant: number,
  hiddenRarity: Rarity = 'common'
): THREE.Group {
  const g = new THREE.Group();

  const mound = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.22, 7), mat.aridSoil);
  mound.position.y = 0.11;
  g.add(mound);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.46, 10), mat.rustedMetal);
  barrel.position.set(-0.28 + variant * 0.08, 0.24, -0.18);
  barrel.rotation.z = variant === 1 ? 1.15 : 0.08;
  g.add(barrel);

  const barrelBand = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.02, 6, 10), mat.copper);
  barrelBand.rotation.x = Math.PI / 2;
  barrelBand.position.copy(barrel.position);
  g.add(barrelBand);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.44), mat.metal);
  plate.position.set(0.2, 0.22, 0.14);
  plate.rotation.set(0.28, 0.4 + variant * 0.5, -0.22);
  g.add(plate);

  const block = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), mat.redRock);
  block.position.set(0.28, 0.14, -0.26);
  block.rotation.y = 0.6;
  g.add(block);

  // Subtle glowing mineral/runic veins peeking out of Rare/Epic rubble plots
  if (hiddenRarity === 'rare') {
    const vein1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat.rareCrystal);
    vein1.scale.set(0.65, 1.5, 0.65);
    vein1.position.set(-0.42, 0.18, 0.34);
    vein1.rotation.set(0.2, 0.5, -0.25);
    const vein2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat.rareCrystal);
    vein2.scale.set(0.6, 1.3, 0.6);
    vein2.position.set(0.44, 0.15, -0.36);
    vein2.rotation.set(-0.2, 1.1, 0.22);
    g.add(vein1, vein2);
  } else if (hiddenRarity === 'epic') {
    const rune1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat.epicGold);
    rune1.scale.set(0.7, 1.6, 0.7);
    rune1.position.set(-0.44, 0.22, 0.36);
    rune1.rotation.set(0.18, 0.7, -0.2);
    const rune2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat.epicMote);
    rune2.scale.set(0.65, 1.4, 0.65);
    rune2.position.set(0.45, 0.19, -0.38);
    rune2.rotation.set(-0.22, 1.4, 0.25);
    g.add(rune1, rune2);
  }

  shadowAll(g);
  return g;
}

export function buildStormDepositGroup(mat: MaterialPalette): {
  group: THREE.Group;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), mat.copper);
  crate.position.set(0.45, 0.24, 0.45);
  crate.rotation.y = 0.45;
  group.add(crate);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.3,
    metalness: 0.5,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 16), ringMat);
  ring.position.set(0.45, 0.58, 0.45);
  group.add(ring);

  shadowAll(group);
  return { group, ring };
}

export function buildCropMesh(
  mat: MaterialPalette,
  cropId: CropId
): THREE.Group {
  const g = new THREE.Group();

  if (cropId === 'wheat') {
    const offsets = [
      [-0.36, -0.28],
      [0, -0.3],
      [0.36, -0.26],
      [-0.32, 0.24],
      [0.04, 0.26],
      [0.36, 0.24],
    ];
    offsets.forEach(([x, z], idx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.58, 5), mat.leafGreen);
      stalk.position.set(x, 0.29, z);
      stalk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.08;
      g.add(stalk);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 5), mat.wheatGold);
      head.position.set(x, 0.64, z);
      g.add(head);
    });
  } else if (cropId === 'corn') {
    const offsets = [
      [-0.34, -0.26],
      [0.34, -0.24],
      [-0.3, 0.28],
      [0.32, 0.26],
    ];
    offsets.forEach(([x, z]) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.78, 6), mat.leafGreen);
      stalk.position.set(x, 0.39, z);
      g.add(stalk);

      const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.26, 7), mat.cornYellow);
      cob.position.set(x + 0.08, 0.5, z + 0.06);
      cob.rotation.z = -0.35;
      g.add(cob);

      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), mat.wheatGold);
      tassel.position.set(x, 0.84, z);
      g.add(tassel);
    });
  } else if (cropId === 'tomato') {
    const offsets = [
      [-0.32, -0.24],
      [0.32, -0.22],
      [-0.28, 0.28],
      [0.32, 0.26],
    ];
    offsets.forEach(([x, z]) => {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat.leafGreen);
      bush.position.set(x, 0.26, z);
      g.add(bush);

      const tom1 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat.tomatoRed);
      tom1.position.set(x + 0.14, 0.34, z + 0.12);
      g.add(tom1);

      const tom2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat.tomatoRed);
      tom2.position.set(x - 0.13, 0.26, z + 0.15);
      g.add(tom2);
    });
  } else {
    // Cactus d'Agua
    const offsets = [
      [-0.26, -0.18, 0.85],
      [0.28, 0.14, 1.0],
      [-0.12, 0.28, 0.72],
    ];
    offsets.forEach(([x, z, s]) => {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * s, 0.13 * s, 0.62 * s, 7),
        mat.cactusGreen
      );
      body.position.set(x, 0.31 * s, z);
      g.add(body);

      const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.09 * s, 0), mat.blossomPink);
      bloom.position.set(x, 0.66 * s, z);
      g.add(bloom);
    });
  }

  shadowAll(g);
  return g;
}

export interface BuildingModelHooks {
  group: THREE.Group;
  smokePuffs?: THREE.Mesh[];
  gears?: THREE.Object3D[];
  rotor?: THREE.Object3D;
  emberMat?: THREE.MeshStandardMaterial;
  reservoirMat?: THREE.MeshStandardMaterial;
  sparkMesh?: THREE.Mesh;
  cropAnchor?: THREE.Group;
  readyOrb?: THREE.Group;
}

function makeGearMesh(mat: THREE.Material, radius: number): THREE.Group {
  const gear = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.08, 10), mat);
  hub.rotation.x = Math.PI / 2;
  gear.add(hub);

  for (let i = 0; i < 6; i += 1) {
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.35, radius * 0.45, 0.09),
      mat
    );
    const a = (i / 6) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * radius * 1.05, Math.sin(a) * radius * 1.05, 0);
    tooth.rotation.z = a;
    gear.add(tooth);
  }
  return gear;
}

function makeReadyOrb(yPos: number): THREE.Group {
  const orb = new THREE.Group();
  orb.position.set(0, yPos, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.3,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coreMat);
  orb.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 14), coreMat);
  ring.rotation.x = Math.PI / 2;
  orb.add(ring);
  orb.visible = false;
  return orb;
}

export function buildBuildingModel(
  mat: MaterialPalette,
  buildingId: BuildingId
): BuildingModelHooks {
  const group = new THREE.Group();

  if (buildingId === 'shelter') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 1.08), mat.creamWall);
    base.position.y = 0.36;
    group.add(base);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 1.14), mat.wood);
    trim.position.y = 0.08;
    group.add(trim);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.78, 0);
    roofShape.lineTo(0.78, 0);
    roofShape.lineTo(0, 0.48);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    roofGeo.center();
    const roof = new THREE.Mesh(roofGeo, mat.roofRed);
    roof.position.y = 0.94;
    group.add(roof);

    const solarFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.84), mat.metalBright);
    solarFrame.position.set(0.32, 1.03, 0);
    solarFrame.rotation.z = -0.52;
    group.add(solarFrame);

    const solarFace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.76), mat.solarBlue);
    solarFace.position.set(0.33, 1.05, 0);
    solarFace.rotation.z = -0.52;
    group.add(solarFace);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.06), mat.woodDark);
    door.position.set(-0.22, 0.24, 0.54);
    group.add(door);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.06), mat.warmWindow);
    win.position.set(0.28, 0.42, 0.54);
    group.add(win);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.2), mat.brick);
    chimney.position.set(-0.42, 1.15, -0.25);
    group.add(chimney);

    const smokePuffs: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i += 1) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + i * 0.02, 0), mat.smoke);
      puff.position.set(-0.42, 1.52 + i * 0.22, -0.25);
      group.add(puff);
      smokePuffs.push(puff);
    }

    shadowAll(group);
    smokePuffs.forEach((p) => {
      p.castShadow = false;
      p.receiveShadow = false;
    });
    return { group, smokePuffs };
  }

  if (buildingId === 'dew_collector') {
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.25, 6), mat.metalBright);
      leg.position.set(Math.cos(a) * 0.46, 0.6, Math.sin(a) * 0.46);
      leg.rotation.z = Math.cos(a) * 0.16;
      leg.rotation.x = -Math.sin(a) * 0.16;
      group.add(leg);
    }

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 6, 14), mat.copper);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.15;
    group.add(collar);

    const funnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.12, 0.54, 12, 1, true),
      mat.funnelBlue
    );
    funnel.position.y = 1.0;
    funnel.renderOrder = 3;
    group.add(funnel);

    const reservoirMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.25,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.48, 12), reservoirMat);
    tank.position.y = 0.28;
    group.add(tank);

    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), mat.metalBright);
    tankCap.position.y = 0.54;
    group.add(tankCap);

    const readyOrb = makeReadyOrb(1.65);
    group.add(readyOrb);

    shadowAll(group);
    funnel.castShadow = false;
    return { group, reservoirMat, readyOrb };
  }

  if (buildingId === 'farm_plot') {
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 1.58), mat.plowedSoil);
    soil.position.y = 0.07;
    group.add(soil);

    const railConfigs: Array<[number, number, number, number]> = [
      [0, -0.82, 1.72, 0.12],
      [0, 0.82, 1.72, 0.12],
      [-0.82, 0, 0.12, 1.56],
      [0.82, 0, 0.12, 1.56],
    ];
    railConfigs.forEach(([x, z, w, d]) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), mat.wood);
      rail.position.set(x, 0.11, z);
      group.add(rail);
    });

    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 6), mat.copper);
    pipe.position.set(-0.7, 0.24, -0.7);
    group.add(pipe);

    const cropAnchor = new THREE.Group();
    cropAnchor.position.y = 0.14;
    group.add(cropAnchor);

    const readyOrb = makeReadyOrb(1.28);
    group.add(readyOrb);

    shadowAll(group);
    return { group, cropAnchor, readyOrb };
  }

  if (buildingId === 'furnace') {
    // Cartoon Bakery & Brick Oven
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 1.24), mat.sandRim);
    plinth.position.y = 0.09;
    group.add(plinth);

    const kilnBody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.72, 10), mat.brick);
    kilnBody.position.set(-0.15, 0.52, -0.05);
    group.add(kilnBody);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 7, 0, Math.PI * 2, 0, Math.PI / 2),
      mat.roofRed
    );
    dome.position.set(-0.15, 0.86, -0.05);
    group.add(dome);

    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.64, 8), mat.brick);
    chimney.position.set(-0.15, 1.38, -0.2);
    group.add(chimney);

    // Striped Bakery Awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.48), mat.creamWall);
    awning.position.set(0.08, 0.82, 0.46);
    awning.rotation.x = 0.35;
    group.add(awning);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.1,
    });
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.16), emberMat);
    firebox.position.set(-0.15, 0.32, 0.44);
    group.add(firebox);

    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.55), mat.wood);
    rack.position.set(0.45, 0.34, 0.1);
    group.add(rack);

    const smokePuffs: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i += 1) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + i * 0.025, 0), mat.smoke);
      puff.position.set(-0.15, 1.75 + i * 0.2, -0.2);
      group.add(puff);
      smokePuffs.push(puff);
    }

    const readyOrb = makeReadyOrb(1.78);
    group.add(readyOrb);

    shadowAll(group);
    smokePuffs.forEach((p) => {
      p.castShadow = false;
      p.receiveShadow = false;
    });
    return { group, emberMat, smokePuffs, readyOrb };
  }

  if (buildingId === 'workbench') {
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.92), mat.wood);
    tableTop.position.y = 0.54;
    group.add(tableTop);

    [
      [-0.6, -0.36],
      [0.6, -0.36],
      [-0.6, 0.36],
      [0.6, 0.36],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.11), mat.woodDark);
      leg.position.set(lx, 0.26, lz);
      group.add(leg);
    });

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), mat.metalBright);
    postL.position.set(-0.56, 0.92, -0.32);
    group.add(postL);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), mat.metalBright);
    postR.position.set(0.56, 0.92, -0.32);
    group.add(postR);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.26), mat.solarBlue);
    beam.position.set(0, 1.26, -0.28);
    group.add(beam);

    const gear1 = makeGearMesh(mat.copper, 0.24);
    gear1.position.set(-0.22, 0.96, -0.22);
    group.add(gear1);

    const gear2 = makeGearMesh(mat.metalBright, 0.17);
    gear2.position.set(0.18, 0.88, -0.22);
    group.add(gear2);

    const vise = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), mat.metal);
    vise.position.set(0.36, 0.68, 0.16);
    group.add(vise);

    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 8), mat.copper);
    lampShade.position.set(0, 1.18, -0.2);
    group.add(lampShade);
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat.warmWindow);
    lampBulb.position.set(0, 1.12, -0.2);
    group.add(lampBulb);

    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const sparkMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), sparkMat);
    sparkMesh.position.set(0.36, 0.84, 0.16);
    sparkMesh.visible = false;
    group.add(sparkMesh);

    const readyOrb = makeReadyOrb(1.7);
    group.add(readyOrb);

    shadowAll(group);
    return { group, gears: [gear1, gear2], sparkMesh, readyOrb };
  }

  if (buildingId === 'windmill') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.68, 1.48, 8), mat.creamWall);
    base.position.y = 0.74;
    group.add(base);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 8), mat.roofRed);
    cap.position.y = 1.7;
    group.add(cap);

    const millWin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.08), mat.warmWindow);
    millWin.position.set(0, 0.82, 0.59);
    group.add(millWin);

    const millDoor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.08), mat.woodDark);
    millDoor.position.set(0, 0.22, 0.63);
    group.add(millDoor);

    const rotor = new THREE.Group();
    rotor.position.set(0, 1.56, 0.56);
    const hub = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 8), mat.copper);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    for (let b = 0; b < 4; b += 1) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.04), mat.woodDark);
      spar.position.y = 0.45;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.02), mat.balloonCream);
      sail.position.set(0.09, 0.5, 0);
      sail.rotation.y = 0.22;
      bladeWrap.add(spar, sail);
      rotor.add(bladeWrap);
    }
    group.add(rotor);

    const reservoirMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.18,
      roughness: 0.48,
      metalness: 0.5,
    });
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.45), reservoirMat);
    bin.position.set(0.55, 0.18, 0.36);
    group.add(bin);

    const readyOrb = makeReadyOrb(2.25);
    group.add(readyOrb);

    shadowAll(group);
    return { group, rotor, reservoirMat, readyOrb };
  }

  if (buildingId === 'purifier') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.16, 10), mat.metalBright);
    base.position.y = 0.08;
    group.add(base);

    const reservoirMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.25,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 12), reservoirMat);
    tank.position.set(-0.22, 0.58, 0);
    group.add(tank);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.15, 8), mat.metalBright);
    tower.position.set(0.3, 0.72, -0.15);
    group.add(tower);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.54), mat.solarBlue);
    panel.position.set(0.28, 1.28, 0.15);
    panel.rotation.x = 0.45;
    group.add(panel);

    const readyOrb = makeReadyOrb(1.85);
    group.add(readyOrb);

    shadowAll(group);
    return { group, reservoirMat, readyOrb };
  }

  // Biodome
  const ringBase = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.9, 0.22, 10), mat.sandRim);
  ringBase.position.y = 0.11;
  group.add(ringBase);

  const centerTree = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.46, 6), mat.wood);
  centerTree.position.y = 0.4;
  group.add(centerTree);

  const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), mat.leafGreen);
  canopy.position.y = 0.7;
  group.add(canopy);

  const fruit1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 7, 6), mat.tomatoRed);
  fruit1.position.set(0.24, 0.36, 0.24);
  group.add(fruit1);

  const reservoirMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.3,
  });
  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 6, 16), reservoirMat);
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.y = 0.24;
  group.add(rimGlow);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.78, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mat.glassDome
  );
  dome.position.y = 0.22;
  dome.renderOrder = 4;
  group.add(dome);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.35), mat.solarBlue);
  wing.position.set(0.74, 0.36, -0.35);
  wing.rotation.z = -0.4;
  group.add(wing);

  const readyOrb = makeReadyOrb(1.5);
  group.add(readyOrb);

  shadowAll(group);
  dome.castShadow = false;
  return { group, reservoirMat, readyOrb };
}
