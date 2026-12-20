import React, { useState } from 'react';
import {
  Search,
  Plus,
  Image as ImageIcon,
  ChevronUp,
  ChevronDown,
  Cloud,
} from 'lucide-react';

interface TopBarProps {
  onOpenWidgetCatalog: () => void;
  onOpenWallpaperModal: () => void;
  onOpenSyncModal?: () => void;
  activeWidgetCount: number;
  isFolded?: boolean;
  onToggleFold: (folded: boolean) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenWidgetCatalog,
  onOpenWallpaperModal,
  onOpenSyncModal,
  activeWidgetCount,
  isFolded = false,
  onToggleFold,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState<'google' | 'duckduckgo' | 'bing' | 'youtube'>(
    'google',
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const q = encodeURIComponent(searchQuery.trim());
    let url = `https://www.google.com/search?q=${q}`;
    if (searchEngine === 'duckduckgo') url = `https://duckduckgo.com/?q=${q}`;
    if (searchEngine === 'bing') url = `https://www.bing.com/search?q=${q}`;
    if (searchEngine === 'youtube') url = `https://www.youtube.com/results?search_query=${q}`;

    window.location.href = url;
    setSearchQuery('');
  };

  if (isFolded) {
    return (
      <div className="fixed top-3 right-3 sm:right-6 z-40 flex items-center">
        <button
          type="button"
          onClick={() => onToggleFold(false)}
          title="Tampilkan bilah atas"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-neutral-900/85 backdrop-blur-md border border-black/8 dark:border-white/10 shadow-sm text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-white dark:hover:bg-neutral-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ChevronDown className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
          <span>Menu</span>
          {activeWidgetCount > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-teal-700 dark:text-teal-400 font-medium">
              {activeWidgetCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  const engineLabel =
    searchEngine === 'google'
      ? 'Google'
      : searchEngine === 'youtube'
      ? 'YouTube'
      : searchEngine === 'duckduckgo'
      ? 'DuckDuckGo'
      : 'Bing';

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-13 px-3 sm:px-6 flex items-center justify-between gap-4 backdrop-blur-md bg-white/55 dark:bg-neutral-950/55 border-b border-black/6 dark:border-white/8 transition-colors duration-150">
      {/* Search Bar */}
      <div className="flex-1 flex items-center min-w-0">
        <form
          onSubmit={handleSearchSubmit}
          className="w-full max-w-md flex items-center gap-2 h-9 px-3 rounded-lg bg-white/80 dark:bg-neutral-900/80 border border-black/8 dark:border-white/10 focus-within:border-teal-600 dark:focus-within:border-teal-400 transition-colors"
        >
          <select
            value={searchEngine}
            onChange={(e) =>
              setSearchEngine(e.target.value as 'google' | 'duckduckgo' | 'bing' | 'youtube')
            }
            aria-label="Mesin pencari"
            className="bg-transparent text-xs font-medium text-neutral-600 dark:text-neutral-300 focus:outline-none cursor-pointer pr-1 shrink-0"
          >
            <option value="google" className="bg-white dark:bg-neutral-900">
              Google
            </option>
            <option value="youtube" className="bg-white dark:bg-neutral-900">
              YouTube
            </option>
            <option value="duckduckgo" className="bg-white dark:bg-neutral-900">
              DuckDuckGo
            </option>
            <option value="bing" className="bg-white dark:bg-neutral-900">
              Bing
            </option>
          </select>

          <div className="h-3.5 w-px bg-neutral-300/80 dark:bg-neutral-700 shrink-0" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Cari di ${engineLabel}...`}
            className="w-full min-w-0 bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!searchQuery.trim()}
            title="Cari"
            aria-label="Cari"
            className="p-1 rounded text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 transition-colors disabled:opacity-35 shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* Right Controls — quiet monochrome chrome */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onOpenWidgetCatalog}
          className="h-9 flex items-center gap-2 px-3 rounded-lg bg-white/75 dark:bg-neutral-900/75 hover:bg-white dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 text-neutral-800 dark:text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Kelola widget"
        >
          <Plus className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
          <span className="text-xs font-medium hidden sm:inline">Widget</span>
          {activeWidgetCount > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-teal-700 dark:text-teal-400 font-medium">
              {activeWidgetCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenWallpaperModal}
          title="Latar belakang"
          aria-label="Latar belakang"
          className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/75 dark:bg-neutral-900/75 hover:bg-white dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        {onOpenSyncModal && (
          <button
            type="button"
            onClick={onOpenSyncModal}
            title="Sinkronisasi & cadangan"
            aria-label="Sinkronisasi & cadangan"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/75 dark:bg-neutral-900/75 hover:bg-white dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <Cloud className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleFold(true)}
          title="Sembunyikan bilah atas"
          aria-label="Sembunyikan bilah atas"
          className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/75 dark:bg-neutral-900/75 hover:bg-white dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
