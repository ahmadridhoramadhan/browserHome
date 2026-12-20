import React, { useState, useRef, useEffect } from 'react';
import {
  Cloud,
  CheckCircle2,
  AlertCircle,
  Download,
  Upload,
  RefreshCw,
  X,
  Check,
  Copy,
  Info,
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
  FileCode,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  exportAllSettings,
  importAllSettings,
  pullSettingsFromChromeSync,
  pushSettingsToChromeSync,
  getLastSyncTimes,
  getChromeExtensionId,
} from '../utils/storage';

interface SyncBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsRestored?: () => void;
}

type SyncTab = 'chrome' | 'file';

function formatTimestamp(isoStr: string | null): string {
  if (!isoStr) return 'Belum pernah';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return isoStr;
  }
}

export const SyncBackupModal: React.FC<SyncBackupModalProps> = ({
  isOpen,
  onClose,
  onSettingsRestored,
}) => {
  const [activeTab, setActiveTab] = useState<SyncTab>('chrome');
  const [isPulling, setIsPulling] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [quickPasteOpen, setQuickPasteOpen] = useState(false);
  const [quickPasteText, setQuickPasteText] = useState('');

  // Sync Times
  const [syncTimes, setSyncTimes] = useState(() => getLastSyncTimes());

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSyncTimes(getLastSyncTimes());
      setStatusMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // 1. Pull / Download latest settings from Chrome Sync
  const handlePullFromChromeSync = async () => {
    setIsPulling(true);
    setStatusMsg(null);

    try {
      const result = await pullSettingsFromChromeSync();
      if (result.success) {
        setStatusMsg({
          type: 'success',
          text: result.message || 'Pengaturan terbaru berhasil diunduh dari Chrome Sync.',
        });
        setSyncTimes(getLastSyncTimes());
        if (onSettingsRestored) {
          onSettingsRestored();
        }
      } else {
        setStatusMsg({
          type: 'error',
          text: result.message,
        });
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Gagal mengunduh: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setIsPulling(false);
    }
  };

  // 2. Push / Upload current settings to Chrome Sync
  const handlePushToChromeSync = async () => {
    setIsPushing(true);
    setStatusMsg(null);

    try {
      const result = await pushSettingsToChromeSync();
      if (result.success) {
        setStatusMsg({
          type: 'success',
          text: result.message || 'Pengaturan berhasil diunggah ke Chrome Sync.',
        });
        setSyncTimes(getLastSyncTimes());
      } else {
        setStatusMsg({
          type: 'error',
          text: result.message,
        });
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Gagal mengunggah: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setIsPushing(false);
    }
  };

  // 3. File export
  const handleExportBackup = () => {
    const jsonStr = exportAllSettings();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chrome-home-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 4. Copy JSON
  const handleCopyJson = () => {
    const jsonStr = exportAllSettings();
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 5. File import
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importAllSettings(content);
        if (success) {
          setStatusMsg({
            type: 'success',
            text: 'Cadangan berhasil dipulihkan dan diterapkan.',
          });
          setSyncTimes(getLastSyncTimes());
          if (onSettingsRestored) onSettingsRestored();
          setTimeout(() => {
            setStatusMsg(null);
            onClose();
          }, 1200);
        } else {
          setStatusMsg({
            type: 'error',
            text: 'Format file cadangan tidak valid atau rusak.',
          });
        }
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  // 6. Quick text paste import
  const handleApplyQuickPaste = () => {
    if (!quickPasteText.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'Tempelkan teks JSON pengaturan terlebih dahulu.',
      });
      return;
    }

    const success = importAllSettings(quickPasteText);
    if (success) {
      setStatusMsg({
        type: 'success',
        text: 'Pengaturan berhasil diterapkan dari teks.',
      });
      setQuickPasteText('');
      setQuickPasteOpen(false);
      setSyncTimes(getLastSyncTimes());
      if (onSettingsRestored) onSettingsRestored();
    } else {
      setStatusMsg({
        type: 'error',
        text: 'Format teks JSON tidak sesuai atau tidak mengandung pengaturan yang valid.',
      });
    }
  };

  return (
    <div
      id="sync-backup-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="sync-backup-modal-content"
        className="relative w-full max-w-xl rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col text-neutral-900 dark:text-neutral-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/6 dark:border-white/8">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold">Sinkronisasi & Cadangan</h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Kelola pengaturan lewat Chrome Cloud Sync atau file JSON
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 -mr-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-black/6 dark:border-white/8 px-5 pt-2.5 gap-5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveTab('chrome');
              setStatusMsg(null);
            }}
            className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'chrome'
                ? 'border-teal-700 dark:border-teal-400 text-teal-800 dark:text-teal-300 font-semibold'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>Chrome Cloud Sync</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('file');
              setStatusMsg(null);
            }}
            className={`pb-2.5 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'file'
                ? 'border-teal-700 dark:border-teal-400 text-teal-800 dark:text-teal-300 font-semibold'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>File & Cadangan</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-5 py-4 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
          {/* Status Feedback Banner */}
          {statusMsg && (
            <div
              className={`p-3 rounded-lg border text-xs font-medium flex items-start gap-2.5 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : statusMsg.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300'
                  : 'bg-neutral-100 dark:bg-neutral-800 border-black/10 dark:border-white/10 text-neutral-700 dark:text-neutral-200'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 leading-relaxed">{statusMsg.text}</div>
            </div>
          )}

          {/* TAB 1: Chrome Cloud Sync */}
          {activeTab === 'chrome' && (
            <div className="space-y-4">
              {/* Timestamp Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-black/6 dark:border-white/8 text-xs">
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Terakhir diunduh</div>
                    <div className="font-medium tabular-nums text-neutral-800 dark:text-neutral-200 truncate">
                      {formatTimestamp(syncTimes.download)}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400">Terakhir diunggah</div>
                    <div className="font-medium tabular-nums text-neutral-800 dark:text-neutral-200 truncate">
                      {formatTimestamp(syncTimes.upload)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Explicit Download and Upload */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Aksi sinkronisasi
                </div>

                {/* Main Download Button */}
                <button
                  type="button"
                  onClick={handlePullFromChromeSync}
                  disabled={isPulling || isPushing}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ArrowDownCircle className="w-4 h-4 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <span>Ambil pengaturan terbaru</span>
                        {isPulling && <RefreshCw className="w-3 h-3 animate-spin" />}
                      </div>
                      <div className="text-teal-50/85 dark:text-neutral-900/80 text-[11px] truncate">
                        Tarik data widget, pintasan, dan preferensi dari Chrome Cloud
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium whitespace-nowrap shrink-0">Tarik</span>
                </button>

                {/* Upload Button */}
                <button
                  type="button"
                  onClick={handlePushToChromeSync}
                  disabled={isPulling || isPushing}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-neutral-100 hover:bg-neutral-200/80 dark:bg-neutral-800 dark:hover:bg-neutral-700/80 text-neutral-900 dark:text-neutral-100 border border-black/8 dark:border-white/10 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ArrowUpCircle className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <span>Unggah pengaturan saat ini</span>
                        {isPushing && <RefreshCw className="w-3 h-3 animate-spin" />}
                      </div>
                      <div className="text-neutral-500 dark:text-neutral-400 text-[11px] truncate">
                        Simpan tata letak dan konfigurasi beranda ke Chrome Cloud
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">Unggah</span>
                </button>
              </div>

              {/* Notice */}
              <div className="pt-3 border-t border-black/6 dark:border-white/8 text-[11px] text-neutral-500 dark:text-neutral-400 flex gap-2 items-start">
                <Info className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="leading-relaxed">
                    Data yang disinkronkan meliputi posisi widget, pintasan URL, kanban, catatan, todo, jadwal sholat, cuaca, dan wallpaper.
                  </p>
                  {getChromeExtensionId() && (
                    <p className="font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                      ID Ekstensi: <span className="text-neutral-800 dark:text-neutral-200 font-medium">{getChromeExtensionId()}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: File & Cadangan */}
          {activeTab === 'file' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-neutral-100 hover:bg-neutral-200/80 dark:bg-neutral-800 dark:hover:bg-neutral-700/80 text-neutral-800 dark:text-neutral-200 font-medium text-xs transition-colors cursor-pointer border border-black/8 dark:border-white/10"
                >
                  <Download className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-semibold">Unduh file JSON</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-normal">Simpan ke perangkat</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-neutral-100 hover:bg-neutral-200/80 dark:bg-neutral-800 dark:hover:bg-neutral-700/80 text-neutral-800 dark:text-neutral-200 font-medium text-xs transition-colors cursor-pointer border border-black/8 dark:border-white/10"
                >
                  <Upload className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                  <div className="text-left">
                    <div className="font-semibold">Pulihkan dari file</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-normal">Pilih file .json</div>
                  </div>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {/* Copy to Clipboard */}
              <button
                type="button"
                onClick={handleCopyJson}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 dark:bg-neutral-800/50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-xs font-medium border border-black/8 dark:border-white/10 transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Tersalin ke clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Salin data JSON ke clipboard</span>
                  </>
                )}
              </button>

              {/* Collapsible Quick Paste Section */}
              <div className="pt-2 border-t border-black/6 dark:border-white/8">
                <button
                  type="button"
                  onClick={() => setQuickPasteOpen(!quickPasteOpen)}
                  className="text-xs text-neutral-600 dark:text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 flex items-center gap-1 cursor-pointer font-medium transition-colors"
                >
                  {quickPasteOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                  <span>Tempel teks JSON langsung</span>
                </button>

                {quickPasteOpen && (
                  <div className="mt-2.5 space-y-2">
                    <textarea
                      rows={4}
                      value={quickPasteText}
                      onChange={(e) => setQuickPasteText(e.target.value)}
                      placeholder='Tempelkan kode JSON pengaturan di sini (contoh: { "version": "1.0", ... })'
                      className="w-full p-2.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 font-mono text-[11px] text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={handleApplyQuickPaste}
                      className="w-full py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 font-medium text-xs transition-colors cursor-pointer"
                    >
                      Terapkan pengaturan
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
