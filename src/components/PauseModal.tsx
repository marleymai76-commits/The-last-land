import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileDown,
  FileUp,
  FolderArchive,
  Landmark,
  Loader2,
  LogOut,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LEADER_PORTRAITS, LEADERS, RARITIES } from '../config/gameConfig';
import type { GameState } from '../types/game';
import { shareOrDownloadFullBackup } from '../utils/fullBackup';
import { buildBackupJsonFilename, encodeSaveToBase64, getMuseumBonuses } from '../utils/stateHelpers';

interface PauseModalProps {
  state: GameState;
  onResume: () => void;
  onOpenMuseum?: () => void;
  onBackToTitle: () => void;
  onToggleMute: () => void;
  onResetSave: () => void;
  onImportSave: (base64Code: string) => boolean;
  onImportJsonSave: (jsonText: string) => boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  state,
  onResume,
  onOpenMuseum,
  onBackToTitle,
  onToggleMute,
  onResetSave,
  onImportSave,
  onImportJsonSave,
}) => {
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [exportedCode, setExportedCode] = useState<string | null>(null);
  const [copiedOk, setCopiedOk] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [jsonFeedback, setJsonFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isPackingBackup, setIsPackingBackup] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const leaderCfg = LEADERS[state.leaderId] ?? LEADERS.common_survivor;
  const leaderPortrait = LEADER_PORTRAITS[state.leaderId] ?? LEADER_PORTRAITS.common_survivor;
  const leaderRarityMeta = RARITIES.meta[leaderCfg.rarity];

  const handleExport = async () => {
    const code = encodeSaveToBase64(state);
    setExportedCode(code);
    setShowImport(false);
    setImportError(null);
    setJsonFeedback(null);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setCopiedOk(true);
        window.setTimeout(() => setCopiedOk(false), 2500);
      }
    } catch {
      // Fallback textarea shown below
    }
  };

  const handleConfirmImport = () => {
    setImportError(null);
    const ok = onImportSave(importInput);
    if (!ok) {
      setImportError('Código Base64 inválido ou corrompido. Verifique se copiou completo.');
    } else {
      setImportInput('');
      setShowImport(false);
    }
  };

  const handleDownloadBackupJson = () => {
    setImportError(null);
    try {
      const payload = JSON.stringify({ ...state, lastSavedAt: Date.now() }, null, 2);
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const filename = buildBackupJsonFilename();
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setJsonFeedback({
        tone: 'success',
        text: `Arquivo ${filename} baixado! Salve no Google Drive para manter na nuvem.`,
      });
    } catch {
      setJsonFeedback({
        tone: 'error',
        text: 'Não foi possível gerar o arquivo de backup no navegador.',
      });
    }
  };

  const handleJsonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setJsonFeedback(null);

    try {
      if (file.size > 2 * 1024 * 1024) {
        setJsonFeedback({
          tone: 'error',
          text: 'Arquivo muito grande (máx. 2 MB). Escolha um backup válido do jogo.',
        });
        return;
      }
      const rawText = await file.text();
      const ok = onImportJsonSave(rawText);
      if (!ok) {
        setJsonFeedback({
          tone: 'error',
          text: 'Arquivo .json inválido ou incompatível com The Last Land.',
        });
      }
    } catch {
      setJsonFeedback({
        tone: 'error',
        text: 'Erro ao ler o arquivo selecionado. Tente novamente.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleFullBackupToDrive = async () => {
    if (isPackingBackup) return;
    setImportError(null);
    setJsonFeedback(null);
    setIsPackingBackup(true);

    try {
      const outcome = await shareOrDownloadFullBackup(state);
      if (outcome.method === 'cancelled') {
        setJsonFeedback({
          tone: 'error',
          text: outcome.message,
        });
      } else {
        setJsonFeedback({
          tone: 'success',
          text: `${outcome.filename}: ${outcome.message}`,
        });
      }
    } catch {
      setJsonFeedback({
        tone: 'error',
        text: 'Erro ao empacotar o backup completo (.zip). Tente novamente.',
      });
    } finally {
      setIsPackingBackup(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="widi-parchment w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#EBD4AE] border-b-2 border-[#C87D32] shrink-0">
          <div>
            <h2
              id="pause-modal-title"
              className="text-lg sm:text-xl font-display font-extrabold text-[#FFFDF7] widi-title-outline"
            >
              Menu da Base
            </h2>
            <p className="text-[11px] font-bold text-[#7A4E24]">
              Save automático ativo · Backup manual disponível
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label="Fechar menu"
            className="btn-tactile p-1.5 rounded-full widi-btn-wood cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto game-scroll p-4 sm:p-5 space-y-4">
          {/* Ficha do Líder */}
          <div
            className={`rounded-2xl p-3.5 space-y-2.5 ${
              leaderCfg.rarity === 'epic'
                ? 'widi-card-epic'
                : leaderCfg.rarity === 'rare'
                  ? 'widi-card-rare'
                  : 'widi-parchment-sub'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-[2px] rounded-xl shrink-0 shadow ${
                  leaderCfg.rarity === 'epic'
                    ? 'bg-gradient-to-b from-purple-400 to-amber-500'
                    : leaderCfg.rarity === 'rare'
                      ? 'bg-gradient-to-b from-sky-300 to-blue-700'
                      : 'bg-gradient-to-b from-amber-300 to-amber-700'
                }`}
              >
                {!portraitFailed ? (
                  <img
                    src={leaderPortrait}
                    alt={leaderCfg.name}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-12 h-12 rounded-[10px] object-cover block bg-[#FFF7E6]"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-[10px] bg-[#FFF7E6] flex items-center justify-center">
                    <User className="w-6 h-6 text-[#8C5220]" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      leaderCfg.rarity === 'epic'
                        ? 'widi-rarity-badge-epic'
                        : leaderCfg.rarity === 'rare'
                          ? 'widi-rarity-badge-rare'
                          : 'widi-rarity-badge-common'
                    }`}
                  >
                    {leaderRarityMeta.charLabel}
                  </span>
                  <span className="text-[10px] font-extrabold text-[#7A4E24]">
                    {leaderCfg.speciesTag}
                  </span>
                </div>
                <p className="font-display font-extrabold text-sm text-[#4A2C11] truncate mt-0.5">
                  {leaderCfg.name}
                </p>
                <p className="text-[11px] font-bold text-[#6B421B] truncate">
                  Base: {state.baseName} · Nível {state.level}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#D7B382] space-y-1">
              {leaderCfg.bonusesSummary.map((bonus) => (
                <p
                  key={bonus}
                  className="text-[11px] text-emerald-900 font-bold flex items-start gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{bonus}</span>
                </p>
              ))}
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-2xl widi-wood-card">
              <p className="text-[#7A4E24] font-bold">Entulhos Limpos</p>
              <p className="font-mono-num text-base font-extrabold text-[#4A2C11]">
                {state.stats.rubbleCleared}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl widi-wood-card">
              <p className="text-[#7A4E24] font-bold">Colheitas Feitas</p>
              <p className="font-mono-num text-base font-extrabold text-emerald-800">
                {state.stats.cropsHarvested}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl widi-wood-card">
              <p className="text-[#7A4E24] font-bold">Pedidos Entregues</p>
              <p className="font-mono-num text-base font-extrabold text-[#8C5220]">
                {state.stats.ordersCompleted}
              </p>
            </div>
            <div className="p-2.5 rounded-2xl widi-wood-card">
              <p className="text-[#7A4E24] font-bold">Expedições</p>
              <p className="font-mono-num text-base font-extrabold text-sky-800">
                {state.stats.expeditionsCompleted}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onResume}
              className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-green font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Continuar Jogando</span>
            </button>

            {onOpenMuseum && (
              <button
                type="button"
                onClick={onOpenMuseum}
                className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-epic font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Landmark className="w-4 h-4 shrink-0" />
                <span>
                  Museu de Relíquias ({getMuseumBonuses(state.museumArtifacts).completedCount}/
                  {getMuseumBonuses(state.museumArtifacts).totalCount} Ativas)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="btn-tactile w-full py-2 px-4 rounded-2xl widi-btn-amber font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {state.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{state.muted ? 'Ativar Efeitos Sonoros' : 'Silenciar Efeitos Sonoros'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToTitle}
              className="btn-tactile w-full py-2.5 px-4 rounded-2xl widi-btn-wood font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#8C5220]" />
              <span>Salvar e Sair para o Início</span>
            </button>
          </div>

          {/* Manual Backup */}
          <div className="pt-3 border-t-2 border-[#D7B382] space-y-2.5">
            <p className="text-xs font-extrabold text-[#4A2C11]">Backup Manual do Progresso</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="btn-tactile py-2 px-3 rounded-xl widi-btn-blue font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedOk ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{copiedOk ? 'Copiado!' : 'Exportar Base64'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowImport((v) => !v);
                  setExportedCode(null);
                  setImportError(null);
                  setJsonFeedback(null);
                }}
                className="btn-tactile py-2 px-3 rounded-xl widi-btn-amber font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar Base64</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadBackupJson}
                className="btn-tactile py-2 px-3 rounded-xl widi-btn-green font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-4 h-4 shrink-0" />
                <span>Baixar Arquivo de Backup (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setJsonFeedback(null);
                  fileInputRef.current?.click();
                }}
                className="btn-tactile py-2 px-3 rounded-xl widi-btn-wood font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileUp className="w-4 h-4 text-[#8C5220] shrink-0" />
                <span>Carregar Arquivo (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFileChange}
                className="hidden"
                aria-label="Selecionar arquivo de backup JSON"
              />
            </div>

            <button
              type="button"
              onClick={handleFullBackupToDrive}
              disabled={isPackingBackup}
              className="btn-tactile w-full py-2.5 px-3 rounded-xl widi-btn-epic disabled:opacity-60 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {isPackingBackup ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <FolderArchive className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isPackingBackup
                  ? 'Empacotando ZIP Completo...'
                  : 'Backup Completo (Código + Save) -> Google Drive'}
              </span>
            </button>

            {jsonFeedback && (
              <p
                className={`text-[11px] font-bold px-2.5 py-2 rounded-xl border ${
                  jsonFeedback.tone === 'success'
                    ? 'bg-emerald-100 border-emerald-700 text-emerald-950'
                    : 'bg-rose-100 border-rose-700 text-rose-900'
                }`}
              >
                {jsonFeedback.text}
              </p>
            )}

            {exportedCode && (
              <div className="p-2.5 rounded-xl widi-parchment-sub space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#7A4E24]">
                  <span>Código Base64 do seu save:</span>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="inline-flex items-center gap-1 text-[#4A2C11] underline cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Copiar
                  </button>
                </div>
                <textarea
                  readOnly
                  value={exportedCode}
                  onFocus={(e) => e.currentTarget.select()}
                  rows={3}
                  className="w-full rounded-lg bg-[#FFFDF7] border border-[#C87D32] p-2 text-[11px] font-mono-num text-[#4A2C11] focus:outline-none resize-none"
                />
              </div>
            )}

            {showImport && (
              <div className="p-2.5 rounded-xl widi-parchment-sub space-y-2">
                <label className="block text-[11px] font-bold text-[#4A2C11]">
                  Cole o código Base64 exportado anteriormente:
                </label>
                <textarea
                  value={importInput}
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder="Cole aqui o código do save..."
                  rows={3}
                  className="w-full rounded-lg bg-[#FFFDF7] border border-[#8C5220] p-2 text-[11px] font-mono-num text-[#4A2C11] placeholder:text-[#9A744C] focus:outline-none resize-none"
                />
                {importError && (
                  <p className="text-[11px] text-rose-700 font-bold">{importError}</p>
                )}
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={!importInput.trim()}
                  className="btn-tactile w-full py-2 rounded-xl widi-btn-blue disabled:opacity-45 font-extrabold text-xs cursor-pointer disabled:cursor-not-allowed"
                >
                  Carregar Save Importado
                </button>
              </div>
            )}
          </div>

          {/* Double-Confirmation Reset Save */}
          <div className="pt-2 border-t-2 border-[#D7B382]">
            {resetStep === 0 && (
              <button
                type="button"
                onClick={() => setResetStep(1)}
                className="w-full py-2 px-4 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-rose-600 text-rose-900 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Resetar Save</span>
              </button>
            )}

            {resetStep === 1 && (
              <div className="p-3 rounded-2xl bg-rose-100 border-2 border-rose-700 space-y-2">
                <p className="text-xs text-rose-950 font-bold text-center">
                  1ª Confirmação: Deseja realmente apagar toda a base atual?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(0)}
                    className="btn-tactile py-2 rounded-xl widi-btn-wood text-xs font-extrabold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep(2)}
                    className="btn-tactile py-2 rounded-xl bg-rose-600 border-2 border-rose-900 border-b-4 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Prosseguir
                  </button>
                </div>
              </div>
            )}

            {resetStep === 2 && (
              <div className="p-3 rounded-2xl bg-rose-200 border-2 border-rose-800 space-y-2">
                <p className="text-xs text-rose-950 font-extrabold text-center">
                  2ª Confirmação (Irreversível): Excluir progresso e começar do Nível 1?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(0)}
                    className="btn-tactile py-2 rounded-xl widi-btn-wood text-xs font-extrabold cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setResetStep(0);
                    }}
                    className="btn-tactile py-2 rounded-xl bg-rose-700 border-2 border-rose-950 border-b-4 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Apagar Tudo Agora
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] font-bold text-[#7A4E24] flex items-center justify-center gap-1.5">
            <Save className="w-3.5 h-3.5" />
            <span>Último save local atualizado automaticamente</span>
          </p>
        </div>
      </div>
    </div>
  );
};
