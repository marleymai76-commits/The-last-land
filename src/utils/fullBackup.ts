import JSZip from 'jszip';
import {
  ARTIFACTS,
  BUILDINGS,
  CROPS,
  EXPEDITION_ZONES,
  GAME_BALANCE,
  GAME_VERSION,
  ITEMS,
  LEADERS,
  RARITIES,
  RECIPES,
  SAVE_STORAGE_KEY,
  SHOP_CONFIG,
} from '../config/gameConfig';
import type { GameState } from '../types/game';

export interface FullBackupOutcome {
  method: 'share' | 'download' | 'cancelled';
  filename: string;
  message: string;
}

export function buildFullBackupZipFilename(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `TheLastLand-FullBackup-${year}-${month}-${day}.zip`;
}

function resolveCurrentSaveState(fallbackState: GameState): GameState {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.plots)) {
        const storedSavedAt = typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : 0;
        if (storedSavedAt >= (fallbackState.lastSavedAt ?? 0)) {
          return {
            ...fallbackState,
            ...parsed,
          } as GameState;
        }
      }
    }
  } catch {
    // Fallback to live React state if localStorage read fails
  }
  return fallbackState;
}

function buildRestorationReadme(state: GameState, exportedAt: string): string {
  return [
    '# Backup Completo — The Last Land',
    '',
    `- **Base:** ${state.baseName}`,
    `- **Nível:** ${state.level}`,
    `- **Líder:** ${LEADERS[state.leaderId]?.name ?? state.leaderId}`,
    `- **Caps:** ${state.inventory.caps} | **Cristais Solares:** ${state.gems ?? 0}`,
    `- **Sobreviventes:** ${state.survivors.length}`,
    `- **Exportado em:** ${exportedAt}`,
    '',
    '## Conteúdo deste pacote (.zip)',
    '1. `save-state.json` — Estado completo do jogo (`GameState` do `localStorage`) pronto para restauração.',
    '2. `project-config.json` — Configurações de balanceamento (`GAME_BALANCE`), líderes, receitas, raridades, construções e loja.',
    '3. `README-RESTAURACAO.md` — Este guia rápido de restauração.',
    '',
    '## Como restaurar seu progresso (Save) no jogo',
    '1. Extraia o arquivo `save-state.json` deste `.zip`.',
    '2. Abra **The Last Land** no navegador ou no Google AI Studio.',
    '3. Acesse o **Menu da Base** (botão de engrenagem/menu no topo esquerdo).',
    '4. Clique em **"Carregar Arquivo (.json)"** e selecione `save-state.json`.',
    '5. Sua ilha, inventário, sobreviventes e artefatos serão restaurados imediatamente.',
    '',
    '## Como restaurar configurações no Google AI Studio',
    '1. No painel de código do Google AI Studio, abra `src/config/gameConfig.ts`.',
    '2. Utilize `project-config.json` como referência exata dos valores de `GAME_BALANCE`, líderes, receitas e raridades.',
    '3. Caso deseje restaurar manualmente via console do navegador (`F12`), execute:',
    '   `localStorage.setItem("the_last_land_save_v1", "<conteudo-de-save-state.json>")` e recarregue a página.',
    '',
  ].join('\n');
}

export async function createFullBackupZipBlob(state: GameState): Promise<{
  blob: Blob;
  filename: string;
}> {
  const exportedAt = new Date().toISOString();
  const currentSave = resolveCurrentSaveState(state);
  const savePayload = {
    ...currentSave,
    lastSavedAt: Date.now(),
    exportedAt,
  };

  const configPayload = {
    projectName: 'The Last Land',
    gameVersion: GAME_VERSION,
    storageKey: SAVE_STORAGE_KEY,
    exportedAt,
    GAME_BALANCE,
    leaders: LEADERS,
    recipes: RECIPES,
    rarities: RARITIES,
    buildings: BUILDINGS,
    crops: CROPS,
    items: ITEMS,
    artifacts: ARTIFACTS,
    expeditionZones: EXPEDITION_ZONES,
    shop: SHOP_CONFIG,
  };

  const readmeText = buildRestorationReadme(currentSave, exportedAt);

  const zip = new JSZip();
  zip.file('save-state.json', JSON.stringify(savePayload, null, 2));
  zip.file('project-config.json', JSON.stringify(configPayload, null, 2));
  zip.file('README-RESTAURACAO.md', readmeText);

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    blob,
    filename: buildFullBackupZipFilename(),
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function shareOrDownloadFullBackup(state: GameState): Promise<FullBackupOutcome> {
  const { blob, filename } = await createFullBackupZipBlob(state);

  const canTryWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  if (canTryWebShare) {
    const backupFile = new File([blob], filename, { type: 'application/zip' });
    let isShareSupported = false;
    try {
      isShareSupported = navigator.canShare({ files: [backupFile] });
    } catch {
      isShareSupported = false;
    }

    if (isShareSupported) {
      try {
        await navigator.share({
          files: [backupFile],
          title: 'Backup Completo - The Last Land',
          text: `Backup completo da base ${state.baseName} (Nv.${state.level}) — salve no Google Drive.`,
        });
        return {
          method: 'share',
          filename,
          message: 'Backup compartilhado! Confirme o envio no Google Drive.',
        };
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return {
            method: 'cancelled',
            filename,
            message: 'Compartilhamento cancelado.',
          };
        }
        // If share fails on restricted webview/iframe, fall through to download
      }
    }
  }

  triggerBlobDownload(blob, filename);
  return {
    method: 'download',
    filename,
    message: 'Arquivo baixado! Envie para sua pasta no Google Drive.',
  };
}
