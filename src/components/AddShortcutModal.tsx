import React, { useState, useEffect } from 'react';
import { X, Globe, Plus, Check } from 'lucide-react';
import { ShortcutItem } from '../types';
import { resolveIconForShortcut } from '../utils/shortcutIconCache';

interface AddShortcutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (shortcut: ShortcutItem) => void;
  editingShortcut?: ShortcutItem | null;
  onUpdate?: (shortcut: ShortcutItem) => void;
}

export const AddShortcutModal: React.FC<AddShortcutModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  editingShortcut,
  onUpdate,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [customIcon, setCustomIcon] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [bgColor, setBgColor] = useState('');

  useEffect(() => {
    if (editingShortcut) {
      setTitle(editingShortcut.title || '');
      setUrl(editingShortcut.url || '');
      setCustomIcon(editingShortcut.icon || '');
      setBgColor(editingShortcut.bgColor || '');
      setShowAdvanced(Boolean(editingShortcut.icon || editingShortcut.bgColor));
    } else {
      setTitle('');
      setUrl('');
      setCustomIcon('');
      setBgColor('');
      setShowAdvanced(false);
    }
  }, [editingShortcut, isOpen]);

  if (!isOpen) return null;

  // Live preview calculation
  const cleanUrl = url.trim().length > 0
    ? (url.trim().startsWith('http://') || url.trim().startsWith('https://') ? url.trim() : `https://${url.trim()}`)
    : 'https://google.com';

  const previewShortcut: ShortcutItem = {
    id: editingShortcut ? editingShortcut.id : 'preview',
    title: title.trim() || 'Aplikasi',
    url: cleanUrl,
    icon: customIcon.trim() || undefined,
  };

  const resolvedPreview = resolveIconForShortcut(previewShortcut, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;

    let finalUrl = url.trim();
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }

    if (editingShortcut && onUpdate) {
      onUpdate({
        ...editingShortcut,
        title: title.trim(),
        url: finalUrl,
        icon: customIcon.trim() || undefined,
        bgColor: bgColor.trim() || undefined,
      });
    } else {
      const newShortcut: ShortcutItem = {
        id: String(Date.now()),
        title: title.trim(),
        url: finalUrl,
        icon: customIcon.trim() || undefined,
        bgColor: bgColor.trim() || undefined,
      };
      onAdd(newShortcut);
    }

    setTitle('');
    setUrl('');
    setCustomIcon('');
    setBgColor('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/6 dark:border-white/8">
          <div className="flex items-center gap-2 font-semibold text-sm text-neutral-900 dark:text-neutral-100">
            <Globe className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            <span>{editingShortcut ? 'Edit Pintasan Aplikasi' : 'Tambah Pintasan Aplikasi'}</span>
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

        {/* Live Icon Preview Banner */}
        <div className="px-5 py-3 bg-neutral-50/80 dark:bg-neutral-800/40 border-b border-black/6 dark:border-white/8 flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center bg-white dark:bg-neutral-800 border border-black/8 dark:border-white/10 overflow-hidden shrink-0"
            style={bgColor ? { backgroundColor: bgColor } : undefined}
          >
            <img
              src={resolvedPreview.iconUrl}
              alt="Icon preview"
              className="w-7 h-7 object-contain"
              referrerPolicy="no-referrer"
              onError={(e) => {
                // If preview fails, show fallback letter
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">
              {title.trim() || 'Pratinjau Icon'}
            </span>
            <span className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
              Favicon situs otomatis
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-3 text-xs">
          <div>
            <label className="block mb-1 font-medium text-neutral-700 dark:text-neutral-300">
              Nama Aplikasi / Situs
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Google Vids, Google Pics, GitHub"
              className="w-full px-3 py-2 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
            />
          </div>

          <div>
            <label className="block mb-1 font-medium text-neutral-700 dark:text-neutral-300">
              URL Situs Web
            </label>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Contoh: vids.google.com atau photos.google.com"
              className="w-full px-3 py-2 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
            />
          </div>

          {/* Advanced toggle */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer"
            >
              {showAdvanced ? '− Sembunyikan opsi lanjutan' : '+ Opsi ikon & warna kustom'}
            </button>
          </div>

          {showAdvanced && (
            <div className="flex flex-col gap-2.5 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 border border-black/6 dark:border-white/8">
              <div>
                <label className="block mb-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  URL Ikon Kustom (opsional)
                </label>
                <input
                  type="text"
                  value={customIcon}
                  onChange={(e) => setCustomIcon(e.target.value)}
                  placeholder="https://.../icon.png"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                />
              </div>

              <div>
                <label className="block mb-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                  Warna Latar Kotak (opsional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={bgColor || '#ffffff'}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-7 h-7 rounded border border-neutral-200 dark:border-neutral-700 p-0 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    placeholder="#ffffff atau biarkan default"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs font-mono focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 mt-1 pt-3 border-t border-black/6 dark:border-white/8">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 font-medium transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!title.trim() || !url.trim()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 font-medium transition-colors disabled:opacity-40 cursor-pointer"
            >
              {editingShortcut ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Simpan Pintasan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
