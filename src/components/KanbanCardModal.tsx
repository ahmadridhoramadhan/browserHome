import React, { useState, useEffect } from 'react';
import {
  X,
  CheckSquare,
  Square,
  Calendar,
  Paperclip,
  Trash2,
  ExternalLink,
  Plus,
  AlignLeft,
  Tag,
} from 'lucide-react';
import {
  KanbanAttachment,
  KanbanCard,
  KanbanChecklistItem,
  KanbanColumn,
  KanbanLabelColor,
} from '../types';

export const KANBAN_LABEL_OPTIONS: Array<{
  key: KanbanLabelColor;
  name: string;
  dot: string;
  ring: string;
}> = [
  { key: 'red', name: 'Penting', dot: 'bg-rose-500', ring: 'ring-rose-500/40' },
  { key: 'amber', name: 'Perhatian', dot: 'bg-amber-500', ring: 'ring-amber-500/40' },
  { key: 'emerald', name: 'Aman', dot: 'bg-emerald-500', ring: 'ring-emerald-500/40' },
  { key: 'blue', name: 'Info', dot: 'bg-blue-500', ring: 'ring-blue-500/40' },
  { key: 'violet', name: 'Ide', dot: 'bg-violet-500', ring: 'ring-violet-500/40' },
];

export function formatCardDueDate(iso?: string): { text: string; toneClass: string } | null {
  if (!iso) return null;
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((parsed.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) {
    return { text: `${parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} (telat)`, toneClass: 'text-rose-600 dark:text-rose-400' };
  }
  if (diffDays === 0) {
    return { text: 'Hari ini', toneClass: 'text-amber-600 dark:text-amber-400' };
  }
  if (diffDays === 1) {
    return { text: 'Besok', toneClass: 'text-neutral-600 dark:text-neutral-300' };
  }
  return {
    text: parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
    toneClass: 'text-neutral-500 dark:text-neutral-400',
  };
}

function normalizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

interface KanbanCardModalProps {
  card: KanbanCard | null;
  columns: KanbanColumn[];
  onClose: () => void;
  onUpdateCard: (cardId: string, patch: Partial<KanbanCard>) => void;
  onMoveCard: (cardId: string, targetColumnId: string) => void;
  onDeleteCard: (cardId: string) => void;
}

export const KanbanCardModal: React.FC<KanbanCardModalProps> = ({
  card,
  columns,
  onClose,
  onUpdateCard,
  onMoveCard,
  onDeleteCard,
}) => {
  const [newCheckText, setNewCheckText] = useState('');
  const [attachUrl, setAttachUrl] = useState('');
  const [attachLabel, setAttachLabel] = useState('');
  const [attachError, setAttachError] = useState('');

  useEffect(() => {
    setNewCheckText('');
    setAttachUrl('');
    setAttachLabel('');
    setAttachError('');
  }, [card?.id]);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  if (!card) return null;

  const labels = card.labels ?? [];
  const checklist = card.checklist ?? [];
  const attachments = card.attachments ?? [];
  const doneCount = checklist.filter((i) => i.done).length;
  const progressPct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  const toggleLabel = (key: KanbanLabelColor) => {
    const next = labels.includes(key) ? labels.filter((l) => l !== key) : [...labels, key];
    onUpdateCard(card.id, { labels: next });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCheckText.trim();
    if (!text) return;
    const item: KanbanChecklistItem = {
      id: `ck_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      done: false,
    };
    onUpdateCard(card.id, { checklist: [...checklist, item] });
    setNewCheckText('');
  };

  const handleToggleChecklist = (itemId: string) => {
    onUpdateCard(card.id, {
      checklist: checklist.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
    });
  };

  const handleDeleteChecklist = (itemId: string) => {
    onUpdateCard(card.id, {
      checklist: checklist.filter((it) => it.id !== itemId),
    });
  };

  const handleAddAttachment = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeSafeUrl(attachUrl);
    if (!safeUrl) {
      setAttachError('Masukkan tautan URL yang valid.');
      return;
    }
    setAttachError('');
    const hostname = (() => {
      try {
        return new URL(safeUrl).hostname.replace(/^www\./, '');
      } catch {
        return safeUrl;
      }
    })();
    const item: KanbanAttachment = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: attachLabel.trim() || hostname,
      url: safeUrl,
    };
    onUpdateCard(card.id, { attachments: [...attachments, item] });
    setAttachUrl('');
    setAttachLabel('');
  };

  const handleDeleteAttachment = (attId: string) => {
    onUpdateCard(card.id, {
      attachments: attachments.filter((a) => a.id !== attId),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs select-text"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Editable Title + Close */}
        <div className="flex items-start gap-2 px-5 py-3.5 border-b border-black/6 dark:border-white/8">
          <input
            type="text"
            value={card.text}
            onChange={(e) => onUpdateCard(card.id, { text: e.target.value })}
            placeholder="Judul tugas..."
            className="flex-1 min-w-0 bg-transparent text-base font-semibold text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 -mr-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 py-4 flex flex-col gap-5 overflow-y-auto text-xs">
          {/* Column Status Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {columns.map((col) => {
              const isActive = card.columnId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onMoveCard(card.id, col.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-500 dark:border-teal-500 dark:text-neutral-950'
                      : 'bg-transparent text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:text-neutral-900 dark:hover:text-neutral-100'
                  }`}
                >
                  {col.title}
                </button>
              );
            })}
          </div>

          {/* Label Colors & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Label</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {KANBAN_LABEL_OPTIONS.map((opt) => {
                  const active = labels.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleLabel(opt.key)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? `border-neutral-400 dark:border-neutral-500 bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 ring-1 ${opt.ring}`
                          : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} aria-hidden="true" />
                      <span>{opt.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tenggat Waktu</span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={card.dueDate ?? ''}
                  onChange={(e) =>
                    onUpdateCard(card.id, { dueDate: e.target.value || undefined })
                  }
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs tabular-nums focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                />
                {card.dueDate && (
                  <button
                    type="button"
                    onClick={() => onUpdateCard(card.id, { dueDate: undefined })}
                    title="Hapus tenggat"
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium">
              <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Deskripsi</span>
            </div>
            <textarea
              value={card.description ?? ''}
              onChange={(e) => onUpdateCard(card.id, { description: e.target.value })}
              rows={3}
              placeholder="Tambahkan catatan atau detail tugas..."
              className="w-full px-3 py-2 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs leading-relaxed focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors resize-none"
            />
          </div>

          {/* Checklist */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium">
                <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Checklist</span>
              </div>
              {checklist.length > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {doneCount}/{checklist.length}
                </span>
              )}
            </div>

            {checklist.length > 0 && (
              <>
                <div className="h-1 w-full rounded-full bg-neutral-200/80 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full transition-all duration-200 bg-teal-700 dark:bg-teal-400"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      className="group/ck flex items-center gap-2 py-1 px-1.5 -mx-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800/60"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(item.id)}
                        className="text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 shrink-0 cursor-pointer transition-colors"
                      >
                        {item.done ? (
                          <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <span
                        onClick={() => handleToggleChecklist(item.id)}
                        className={`flex-1 cursor-pointer leading-snug ${
                          item.done
                            ? 'line-through text-neutral-400 dark:text-neutral-500'
                            : 'text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteChecklist(item.id)}
                        aria-label="Hapus item"
                        className="opacity-0 group-hover/ck:opacity-100 p-0.5 text-neutral-400 hover:text-rose-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            <form onSubmit={handleAddChecklist} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                placeholder="Tambah item checklist..."
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
              />
              <button
                type="submit"
                disabled={!newCheckText.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-xs font-medium disabled:opacity-35 transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </form>
          </div>

          {/* Attachments (Links) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium">
              <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lampiran Tautan</span>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-col gap-1">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="group/att flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-neutral-100/70 dark:bg-neutral-800/60"
                  >
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 min-w-0 text-teal-700 dark:text-teal-400 hover:underline font-medium"
                    >
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{att.label}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteAttachment(att.id)}
                      aria-label="Hapus lampiran"
                      className="opacity-0 group-hover/att:opacity-100 p-0.5 text-neutral-400 hover:text-rose-500 shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddAttachment} className="flex flex-col gap-1.5">
              <div className="flex flex-col sm:flex-row gap-1.5">
                <input
                  type="text"
                  value={attachLabel}
                  onChange={(e) => setAttachLabel(e.target.value)}
                  placeholder="Nama (opsional)"
                  className="sm:w-36 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                />
                <input
                  type="text"
                  value={attachUrl}
                  onChange={(e) => {
                    setAttachUrl(e.target.value);
                    if (attachError) setAttachError('');
                  }}
                  placeholder="https://contoh.com/dokumen"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!attachUrl.trim()}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-xs font-medium disabled:opacity-35 transition-colors shrink-0 cursor-pointer"
                >
                  Simpan
                </button>
              </div>
              {attachError && (
                <span className="text-[11px] text-rose-600 dark:text-rose-400">{attachError}</span>
              )}
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-black/6 dark:border-white/8 bg-neutral-50/70 dark:bg-neutral-950/40">
          <button
            type="button"
            onClick={() => {
              onDeleteCard(card.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus kartu</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-neutral-950 text-xs font-medium transition-colors cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
