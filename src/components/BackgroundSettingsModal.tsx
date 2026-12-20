import React, { useState } from 'react';
import { X, Upload, Link, Check, Sliders, Image as ImageIcon } from 'lucide-react';
import { BackgroundConfig } from '../types';
import { PRESET_WALLPAPERS, PRESET_GRADIENTS } from '../utils/storage';

interface BackgroundSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BackgroundConfig;
  onChange: (newConfig: BackgroundConfig) => void;
}

export const BackgroundSettingsModal: React.FC<BackgroundSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  onChange,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'custom' | 'gradients'>('presets');
  const [customUrl, setCustomUrl] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSelectPreset = (url: string) => {
    onChange({
      ...config,
      type: 'preset',
      value: url,
    });
  };

  const handleSelectGradient = (grad: string) => {
    onChange({
      ...config,
      type: 'gradient',
      value: grad,
    });
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;

    let finalUrl = customUrl.trim();

    // Auto-convert Google Drive sharing links to high-res direct image thumbnail link
    const driveFileMatch = finalUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveFileMatch && driveFileMatch[1]) {
      finalUrl = `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w2560`;
    } else if (finalUrl.includes('drive.google.com')) {
      const driveIdMatch = finalUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (driveIdMatch && driveIdMatch[1]) {
        finalUrl = `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w2560`;
      }
    }

    onChange({
      ...config,
      type: 'custom-url',
      value: finalUrl,
    });
    setCustomUrl('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Harap pilih file gambar (JPG, PNG, WebP).');
      return;
    }

    // Read and optimize with canvas if needed to keep localStorage light
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1920;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          onChange({
            ...config,
            type: 'upload',
            value: dataUrl,
          });
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/6 dark:border-white/8">
          <div className="flex items-center gap-2 font-semibold text-sm text-neutral-900 dark:text-neutral-100">
            <ImageIcon className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            <span>Kustomisasi Latar Belakang</span>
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

        {/* Tab Selection */}
        <div className="flex border-b border-black/6 dark:border-white/8 px-5 pt-2.5 gap-5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`pb-2.5 transition-colors relative whitespace-nowrap cursor-pointer ${
              activeTab === 'presets'
                ? 'text-teal-800 dark:text-teal-300 font-semibold'
                : 'hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Wallpaper Pilihan
            {activeTab === 'presets' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-700 dark:bg-teal-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gradients')}
            className={`pb-2.5 transition-colors relative whitespace-nowrap cursor-pointer ${
              activeTab === 'gradients'
                ? 'text-teal-800 dark:text-teal-300 font-semibold'
                : 'hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Gradien Minimalis
            {activeTab === 'gradients' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-700 dark:bg-teal-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`pb-2.5 transition-colors relative whitespace-nowrap cursor-pointer ${
              activeTab === 'custom'
                ? 'text-teal-800 dark:text-teal-300 font-semibold'
                : 'hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            Upload / Link Kustom
            {activeTab === 'custom' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-700 dark:bg-teal-400" />
            )}
          </button>
        </div>

        {/* Tab Contents */}
        <div className="px-5 py-4 flex-1 overflow-y-auto">
          {activeTab === 'presets' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESET_WALLPAPERS.map((wp) => {
                const isSelected = config.value === wp.url;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => handleSelectPreset(wp.url)}
                    className={`relative rounded-xl overflow-hidden aspect-video border-2 transition-colors group cursor-pointer ${
                      isSelected
                        ? 'border-teal-700 dark:border-teal-400'
                        : 'border-transparent hover:border-neutral-300 dark:hover:border-neutral-600'
                    }`}
                  >
                    <img
                      src={wp.thumbnail}
                      alt={wp.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-1.5">
                      <span className="text-[10px] text-white font-medium truncate">{wp.name}</span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-neutral-950 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'gradients' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PRESET_GRADIENTS.map((grad, i) => {
                const isSelected = config.value === grad;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSelectGradient(grad)}
                    style={{ background: grad }}
                    className={`h-16 rounded-xl border-2 transition-colors relative flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'border-teal-700 dark:border-teal-400'
                        : 'border-transparent hover:border-neutral-400/60 dark:hover:border-neutral-500'
                    }`}
                  >
                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-teal-700 dark:bg-teal-500 text-white dark:text-neutral-950 flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'custom' && (
            <div className="flex flex-col gap-4 text-xs">
              {/* Image URL Form */}
              <form onSubmit={handleApplyUrl} className="flex flex-col gap-1.5">
                <label className="font-medium text-neutral-700 dark:text-neutral-300">
                  URL Gambar Web / Google Drive
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="url"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://... atau link Google Drive"
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                    />
                    <Link className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                  </div>
                  <button
                    type="submit"
                    disabled={!customUrl.trim()}
                    className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 font-medium transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Terapkan
                  </button>
                </div>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Mendukung link langsung (JPG/PNG/WebP) dan Google Drive (akses &apos;Anyone with link&apos;).
                </span>
              </form>

              {/* Local File Upload */}
              <div className="pt-3 border-t border-black/6 dark:border-white/8 flex flex-col gap-1.5">
                <label className="font-medium text-neutral-700 dark:text-neutral-300">
                  Unggah dari Perangkat
                </label>
                <label className="border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-teal-600 dark:hover:border-teal-400 bg-neutral-50/70 dark:bg-neutral-800/30 rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-colors group">
                  <Upload className="w-5 h-5 text-neutral-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 mb-1.5 transition-colors" />
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    Pilih gambar dari perangkat
                  </span>
                  <span className="text-[11px] text-neutral-400 mt-0.5">
                    JPG, PNG, atau WebP (tersimpan lokal)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {uploadError && <p className="text-rose-600 dark:text-rose-400 text-[11px]">{uploadError}</p>}
              </div>
            </div>
          )}

          {/* Adjustments: Blur & Dimming */}
          <div className="mt-5 pt-4 border-t border-black/6 dark:border-white/8 flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-neutral-400" />
                Efek Blur Latar Belakang
              </span>
              <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {config.blur}px
              </span>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70">
              {[0, 4, 8, 12, 16].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => onChange({ ...config, blur: b })}
                  className={`flex-1 py-1 rounded-md text-center text-[11px] font-medium transition-colors cursor-pointer tabular-nums ${
                    config.blur === b
                      ? 'bg-teal-700 dark:bg-teal-500 text-white dark:text-neutral-950'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {b === 0 ? 'Off' : `${b}px`}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between mt-1">
              <span className="font-medium text-neutral-700 dark:text-neutral-300">
                Redupkan Latar Belakang
              </span>
              <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {config.overlayOpacity}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="70"
              step="5"
              value={config.overlayOpacity}
              onChange={(e) => onChange({ ...config, overlayOpacity: Number(e.target.value) })}
              className="w-full accent-teal-700 dark:accent-teal-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-neutral-50/70 dark:bg-neutral-950/40 border-t border-black/6 dark:border-white/8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 font-medium text-xs transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
