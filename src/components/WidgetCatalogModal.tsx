import React, { useState } from 'react';
import {
  X,
  Clock,
  CloudSun,
  CheckSquare,
  Compass,
  FileText,
  Check,
  Plus,
  RotateCcw,
  Code,
  Edit3,
  Trash2,
  Columns3,
} from 'lucide-react';
import { CustomWidgetDef, KanbanColumn, WidgetState } from '../types';
import { getCustomWidgetIcon } from '../utils/iconMap';

interface WidgetCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: WidgetState[];
  customWidgets: CustomWidgetDef[];
  kanbanColumns: KanbanColumn[];
  onCreateKanbanColumn: (title: string) => void;
  onDeleteKanbanColumn: (columnId: string) => void;
  onToggleWidget: (id: string) => void;
  onResetLayout: () => void;
  onCreateCustomWidget: () => void;
  onEditCustomWidget: (widget: CustomWidgetDef) => void;
  onDeleteCustomWidget: (id: string) => void;
}

export const WidgetCatalogModal: React.FC<WidgetCatalogModalProps> = ({
  isOpen,
  onClose,
  widgets,
  customWidgets,
  kanbanColumns,
  onCreateKanbanColumn,
  onDeleteKanbanColumn,
  onToggleWidget,
  onResetLayout,
  onCreateCustomWidget,
  onEditCustomWidget,
  onDeleteCustomWidget,
}) => {
  const [newBlockTitle, setNewBlockTitle] = useState('');

  if (!isOpen) return null;

  const defaultCatalog = [
    {
      id: 'clock',
      title: 'Jam & Kalender',
      desc: 'Waktu digital, tanggal, format 12/24 jam, dan opsi detik.',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'weather',
      title: 'Prakiraan Cuaca',
      desc: 'Suhu terkini, kelembapan, angin, dan prakiraan 4 hari.',
      icon: <CloudSun className="w-4 h-4" />,
    },
    {
      id: 'todo',
      title: 'Daftar Tugas',
      desc: 'Checklist harian dengan prioritas dan filter status.',
      icon: <CheckSquare className="w-4 h-4" />,
    },
    {
      id: 'prayer',
      title: 'Jadwal Sholat',
      desc: 'Waktu sholat otomatis beserta hitung mundur berikutnya.',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'notes',
      title: 'Catatan Cepat',
      desc: 'Memo ringkas yang tersimpan otomatis.',
      icon: <FileText className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/6 dark:border-white/8">
          <h2 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
            Kelola Widget
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 -mr-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 flex flex-col gap-5 overflow-y-auto">
          {/* Custom Widget Action Row — flat neutral surface, no rainbow gradient */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-black/6 dark:border-white/8">
            <div className="flex items-center gap-3 min-w-0">
              <Code className="w-4 h-4 text-neutral-600 dark:text-neutral-300 shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="font-medium text-xs text-neutral-900 dark:text-white">
                  Widget kustom
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  Buat dengan HTML, CSS, dan JavaScript.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCreateCustomWidget}
              className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat</span>
            </button>
          </div>

          {/* User Custom Widgets */}
          {customWidgets.length > 0 && (
            <div className="flex flex-col">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Widget kustom saya
              </span>

              <div className="divide-y divide-black/6 dark:divide-white/6 border-y border-black/6 dark:border-white/6">
                {customWidgets.map((custom) => {
                  const currentWidget = widgets.find((w) => w.id === custom.id);
                  const isAdded = Boolean(currentWidget && currentWidget.isOpen);

                  return (
                    <div
                      key={custom.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-neutral-500 dark:text-neutral-400 shrink-0">
                          {getCustomWidgetIcon(custom.icon, 'w-4 h-4')}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="font-medium text-xs text-neutral-800 dark:text-neutral-100 truncate">
                            {custom.title}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                            {custom.width} × {custom.height}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditCustomWidget(custom)}
                          title="Edit"
                          aria-label="Edit"
                          className="p-1.5 rounded-md text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomWidget(custom.id)}
                          title="Hapus"
                          aria-label="Hapus"
                          className="p-1.5 rounded-md text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleWidget(custom.id)}
                          className={`ml-1 px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                            isAdded
                              ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300'
                              : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950'
                          }`}
                        >
                          {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                          <span>{isAdded ? 'Aktif' : 'Buka'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kanban Block Windows Section */}
          <div className="flex flex-col">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              Blok Kanban
            </span>

            <div className="divide-y divide-black/6 dark:divide-white/6 border-y border-black/6 dark:border-white/6">
              {kanbanColumns.map((col) => {
                const widgetId = `kanban-${col.id}`;
                const currentWidget = widgets.find(
                  (w) => w.id === widgetId || w.kanbanColumnId === col.id,
                );
                const isAdded = Boolean(currentWidget && currentWidget.isOpen);
                const isBuiltIn = ['todo', 'in-progress', 'done'].includes(col.id);

                return (
                  <div
                    key={col.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Columns3 className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                      <span className="font-medium text-xs text-neutral-800 dark:text-neutral-100 truncate">
                        {col.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => onDeleteKanbanColumn(col.id)}
                          title="Hapus blok"
                          aria-label="Hapus blok"
                          className="p-1.5 rounded-md text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleWidget(currentWidget?.id || widgetId)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                          isAdded
                            ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300'
                            : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950'
                        }`}
                      >
                        {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{isAdded ? 'Aktif' : 'Buka'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newBlockTitle.trim()) return;
                onCreateKanbanColumn(newBlockTitle.trim());
                setNewBlockTitle('');
              }}
              className="flex items-center gap-1.5 mt-2.5"
            >
              <input
                type="text"
                value={newBlockTitle}
                onChange={(e) => setNewBlockTitle(e.target.value)}
                placeholder="Tambah blok baru (mis. Review)..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
              />
              <button
                type="submit"
                disabled={!newBlockTitle.trim()}
                className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-xs font-medium disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tambah
              </button>
            </form>
          </div>

          {/* Built-in Widgets */}
          <div className="flex flex-col">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              Widget bawaan
            </span>

            <div className="divide-y divide-black/6 dark:divide-white/6 border-y border-black/6 dark:border-white/6">
              {defaultCatalog.map((item) => {
                const currentWidget = widgets.find((w) => w.id === item.id);
                const isAdded = Boolean(currentWidget && currentWidget.isOpen);

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-neutral-500 dark:text-neutral-400 mt-0.5 shrink-0">
                        {item.icon}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-xs text-neutral-800 dark:text-neutral-100">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                          {item.desc}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleWidget(item.id)}
                      className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                        isAdded
                          ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300'
                          : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950'
                      }`}
                    >
                      {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{isAdded ? 'Aktif' : 'Buka'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-black/6 dark:border-white/8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onResetLayout();
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rapikan posisi</span>
          </button>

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
