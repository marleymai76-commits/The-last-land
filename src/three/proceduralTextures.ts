import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface BaseTextureSet {
  oliveGrass: THREE.CanvasTexture;
  aridSoil: THREE.CanvasTexture;
  plowedSoil: THREE.CanvasTexture;
  sandstoneCliff: THREE.CanvasTexture;
  solarCell: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  rustedMetal: THREE.CanvasTexture;
  corrugatedSteel: THREE.CanvasTexture;
  cobblePath: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createBaseTextures(maxAnisotropy = 4): BaseTextureSet {
  // 1. Vibrant WidiLand Cartoon Green Meadow Grass (#7ED957 / #5CB85C)
  const [grassCanvas, gCtx] = makeCanvas(256);
  gCtx.fillStyle = '#7ED957';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i += 1) {
    const x = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 256;
    const y = Math.abs((Math.sin(i * 78.233) * 19341.123) % 1) * 256;
    gCtx.fillStyle = i % 3 === 0 ? '#91E569' : i % 3 === 1 ? '#5CB85C' : '#A1EE78';
    gCtx.fillRect(x, y, 7 + (i % 6), 5 + (i % 5));
  }
  gCtx.strokeStyle = '#C3F99B';
  gCtx.lineWidth = 2;
  for (let i = 0; i < 42; i += 1) {
    const px = ((i * 53) % 236) + 10;
    const py = ((i * 97) % 236) + 10;
    gCtx.beginPath();
    gCtx.moveTo(px, py);
    gCtx.lineTo(px - 3, py - 6);
    gCtx.moveTo(px, py);
    gCtx.lineTo(px + 3, py - 6);
    gCtx.stroke();
  }
  const oliveGrass = finalizeColorTexture(grassCanvas, maxAnisotropy);

  // 2. Warm Stylized Desert Sandy Soil for island rim & rubble
  const [aridCanvas, aCtx] = makeCanvas(256);
  aCtx.fillStyle = '#DF955B';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i += 1) {
    const px = Math.abs((Math.sin(i * 31.7) * 9817.3) % 1) * 256;
    const py = Math.abs((Math.sin(i * 63.1) * 6213.9) % 1) * 256;
    aCtx.fillStyle = i % 2 === 0 ? '#CE7F45' : '#EEAA72';
    aCtx.fillRect(px, py, 8 + (i % 9), 5 + (i % 6));
  }
  aCtx.strokeStyle = 'rgba(128, 62, 26, 0.28)';
  aCtx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const sx = ((i * 47) % 220) + 18;
    const sy = ((i * 83) % 220) + 18;
    aCtx.beginPath();
    aCtx.moveTo(sx, sy);
    aCtx.lineTo(sx + 16, sy + 9);
    aCtx.lineTo(sx + 26, sy + 3);
    aCtx.stroke();
  }
  const aridSoil = finalizeColorTexture(aridCanvas, maxAnisotropy);

  // 3. Plowed rich fertile soil for Farm Plot
  const [plowCanvas, pCtx] = makeCanvas(256);
  pCtx.fillStyle = '#6B4226';
  pCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row += 1) {
    const y = row * 32;
    pCtx.fillStyle = '#4F2E18';
    pCtx.fillRect(0, y + 4, 256, 12);
    pCtx.fillStyle = '#855331';
    pCtx.fillRect(0, y + 18, 256, 10);
  }
  const plowedSoil = finalizeColorTexture(plowCanvas, maxAnisotropy);

  // 4. Vibrant Terracotta / Sandstone Cliff Strata
  const [cliffCanvas, cCtx] = makeCanvas(256);
  cCtx.fillStyle = '#C96134';
  cCtx.fillRect(0, 0, 256, 256);
  const bandColors = ['#DB7344', '#B24F28', '#E98A58', '#9D4220', '#CD6739'];
  for (let y = 0; y < 256; y += 22) {
    cCtx.fillStyle = bandColors[(y / 22) % bandColors.length];
    cCtx.fillRect(0, y, 256, 18);
  }
  const sandstoneCliff = finalizeColorTexture(cliffCanvas, maxAnisotropy, 3, 1);

  // 5. Blue photovoltaic solar cell grid
  const [solarCanvas, sCtx] = makeCanvas(128);
  sCtx.fillStyle = '#2563EB';
  sCtx.fillRect(0, 0, 128, 128);
  sCtx.strokeStyle = '#BAE6FD';
  sCtx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 32) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i, 128);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(0, i);
    sCtx.lineTo(128, i);
    sCtx.stroke();
  }
  const solarCell = finalizeColorTexture(solarCanvas, maxAnisotropy);

  // 6. Cheerful warm wood planks
  const [woodCanvas, wCtx] = makeCanvas(128);
  wCtx.fillStyle = '#BA733C';
  wCtx.fillRect(0, 0, 128, 128);
  wCtx.fillStyle = '#8C5220';
  for (let y = 0; y < 128; y += 24) {
    wCtx.fillRect(0, y, 128, 3);
  }
  const woodPlank = finalizeColorTexture(woodCanvas, maxAnisotropy);

  // 7. Rusted scrap metal texture
  const [rustCanvas, rCtx] = makeCanvas(128);
  rCtx.fillStyle = '#827770';
  rCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 120; i += 1) {
    const px = (i * 37) % 120;
    const py = (i * 71) % 120;
    rCtx.fillStyle = i % 2 === 0 ? '#C26133' : '#685F5A';
    rCtx.fillRect(px, py, 8, 6);
  }
  const rustedMetal = finalizeColorTexture(rustCanvas, maxAnisotropy);

  // 8. Corrugated Silver-Steel for Cylindrical Silo
  const [siloCanvas, siCtx] = makeCanvas(128);
  siCtx.fillStyle = '#D8E1EC';
  siCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    siCtx.fillStyle = '#ECF2F8';
    siCtx.fillRect(0, y, 128, 6);
    siCtx.fillStyle = '#9FB0C4';
    siCtx.fillRect(0, y + 8, 128, 4);
  }
  const corrugatedSteel = finalizeColorTexture(siloCanvas, maxAnisotropy, 2, 2);

  // 9. Clean WidiLand Beige Stone Tile Path (Lajotas Bege)
  const [pathCanvas, paCtx] = makeCanvas(128);
  paCtx.fillStyle = '#C9A46D';
  paCtx.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const ox = (row % 2) * 14;
      const x = (col * 32 + ox) % 128;
      const y = row * 32;
      paCtx.fillStyle = (row + col) % 2 === 0 ? '#F2DFBF' : '#E5CAA0';
      paCtx.fillRect(x + 2, y + 2, 27, 27);
      paCtx.fillStyle = '#FFF3DF';
      paCtx.fillRect(x + 3, y + 3, 25, 4);
    }
  }
  const cobblePath = finalizeColorTexture(pathCanvas, maxAnisotropy, 2, 2);

  // 10. Soft radial contact shadow
  const [shadowCanvas, shCtx] = makeCanvas(128);
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(34, 20, 10, 0.34)');
  grad.addColorStop(0.65, 'rgba(34, 20, 10, 0.12)');
  grad.addColorStop(1, 'rgba(34, 20, 10, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.needsUpdate = true;

  return {
    oliveGrass,
    aridSoil,
    plowedSoil,
    sandstoneCliff,
    solarCell,
    woodPlank,
    rustedMetal,
    corrugatedSteel,
    cobblePath,
    contactShadow,
    dispose: () => {
      oliveGrass.dispose();
      aridSoil.dispose();
      plowedSoil.dispose();
      sandstoneCliff.dispose();
      solarCell.dispose();
      woodPlank.dispose();
      rustedMetal.dispose();
      corrugatedSteel.dispose();
      cobblePath.dispose();
      contactShadow.dispose();
    },
  };
}
