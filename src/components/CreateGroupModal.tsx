import React, { useState } from 'react';
import { X, FolderPlus, Check } from 'lucide-react';
import { ShortcutItem } from '../types';
import { getOrRefreshShortcutIcon } from '../utils/shortcutIconCache';

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableShortcuts: ShortcutItem[];
  onCreateGroup: (groupTitle: string, selectedShortcutIds: string[]) => void;
  iconMap: Record<string, string>;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  onClose,
  availableShortcuts,
  onCreateGroup,
  iconMap,
}) => {
  const [title, setTitle] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  if (!isOpen) return null;

  // Filter out any shortcuts that are already groups
  const singleShortcuts = availableShortcuts.filter((s) => !s.isGroup);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCreateGroup(title.trim(), selectedIds);
    setTitle('');
    setSelectedIds([]);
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
            <FolderPlus className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
            <span>Buat Grup Pintasan Baru</span>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-5 py-4 flex flex-col gap-3.5 text-xs">
          <div>
            <label className="block mb-1 font-medium text-neutral-700 dark:text-neutral-300">
              Nama Grup / Folder
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Google Apps, Media, Pekerjaan"
              className="w-full px-3 py-2 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
              autoFocus
            />
          </div>

          {singleShortcuts.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-medium text-neutral-700 dark:text-neutral-300">
                  Pilih Aplikasi untuk Dimasukkan
                </label>
                <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums">
                  {selectedIds.length} dipilih
                </span>
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-black/5 dark:divide-white/6 rounded-lg bg-neutral-50/80 dark:bg-neutral-800/40 border border-black/8 dark:border-white/8 custom-shortcut-scrollbar">
                {singleShortcuts.map((s) => {
                  const isSelected = selectedIds.includes(s.id);
                  const iconSrc = iconMap[s.id] || getOrRefreshShortcutIcon(s, false, 0).iconUrl;

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSelect(s.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-700/10 dark:bg-teal-400/15 text-teal-900 dark:text-teal-100'
                          : 'hover:bg-black/5 dark:hover:bg-white/5 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white dark:bg-neutral-800 border border-black/6 dark:border-white/10 overflow-hidden shrink-0">
                          <img
                            src={iconSrc}
                            alt={s.title}
                            className="w-4 h-4 object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <span className="truncate text-xs font-medium">{s.title}</span>
                      </div>

                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          isSelected
                            ? 'bg-teal-700 border-teal-700 dark:bg-teal-500 dark:border-teal-500 text-white dark:text-neutral-950'
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </div>
                    </button>
                  );
                })}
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
              disabled={!title.trim()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 font-medium transition-colors disabled:opacity-40 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Buat Grup</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
