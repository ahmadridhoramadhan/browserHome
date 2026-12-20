import React, { useState } from 'react';
import {
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  AlignLeft,
  CheckSquare,
  Calendar,
  Paperclip,
} from 'lucide-react';
import { KanbanCard, KanbanColumn } from '../../types';
import { KANBAN_LABEL_OPTIONS, formatCardDueDate } from '../KanbanCardModal';

export const KANBAN_DRAG_MIME = 'application/x-kanban-card';

interface KanbanColumnWidgetProps {
  columnId: string;
  columns: KanbanColumn[];
  cards: KanbanCard[];
  onAddCard: (columnId: string, text: string) => void;
  onOpenCard: (cardId: string) => void;
  onDeleteCard: (cardId: string) => void;
  onMoveCard: (cardId: string, targetColumnId: string, beforeCardId?: string) => void;
}

export const KanbanColumnWidget: React.FC<KanbanColumnWidgetProps> = ({
  columnId,
  columns,
  cards,
  onAddCard,
  onOpenCard,
  onDeleteCard,
  onMoveCard,
}) => {
  const [newText, setNewText] = useState('');
  const [isDragOverWindow, setIsDragOverWindow] = useState(false);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const colIndex = columns.findIndex((c) => c.id === columnId);
  const prevColumn = colIndex > 0 ? columns[colIndex - 1] : null;
  const nextColumn = colIndex >= 0 && colIndex < columns.length - 1 ? columns[colIndex + 1] : null;

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    onAddCard(columnId, trimmed);
    setNewText('');
  };

  const getDraggedCardId = (e: React.DragEvent): string => {
    return e.dataTransfer.getData(KANBAN_DRAG_MIME) || e.dataTransfer.getData('text/plain') || '';
  };

  const handleContainerDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOverWindow) setIsDragOverWindow(true);
  };

  const handleContainerDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOverWindow(false);
      setDragOverCardId(null);
    }
  };

  const handleContainerDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const cardId = getDraggedCardId(e);
    setIsDragOverWindow(false);
    setDragOverCardId(null);
    setDraggingId(null);
    if (!cardId) return;
    onMoveCard(cardId, columnId);
  };

  const handleCardDrop = (e: React.DragEvent, targetCardId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const cardId = getDraggedCardId(e);
    setIsDragOverWindow(false);
    setDragOverCardId(null);
    setDraggingId(null);
    if (!cardId || cardId === targetCardId) return;
    onMoveCard(cardId, columnId, targetCardId);
  };

  return (
    <div
      onDragOver={handleContainerDragOver}
      onDragLeave={handleContainerDragLeave}
      onDrop={handleContainerDrop}
      className={`flex flex-col gap-2 min-h-[110px] rounded-lg transition-colors duration-150 ${
        isDragOverWindow ? 'bg-teal-600/8 dark:bg-teal-400/10 ring-1 ring-teal-600/45 dark:ring-teal-400/45 p-1 -m-1' : ''
      }`}
    >
      {/* Cards List */}
      <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
        {cards.length === 0 ? (
          <div className="py-5 text-center text-xs text-neutral-400 dark:text-neutral-500">
            Kosong
          </div>
        ) : (
          cards.map((card) => {
            const isDropTarget = dragOverCardId === card.id && draggingId !== card.id;
            const labels = card.labels ?? [];
            const checklist = card.checklist ?? [];
            const attachments = card.attachments ?? [];
            const hasDesc = Boolean(card.description && card.description.trim().length > 0);
            const due = formatCardDueDate(card.dueDate);
            const doneCount = checklist.filter((i) => i.done).length;
            const hasMeta = hasDesc || Boolean(due) || checklist.length > 0 || attachments.length > 0;

            return (
              <div
                key={card.id}
                draggable
                onDragStart={(e) => {
                  setDraggingId(card.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData(KANBAN_DRAG_MIME, card.id);
                  e.dataTransfer.setData('text/plain', card.id);
                }}
                onDragEnd={() => {
                  setDraggingId(null);
                  setDragOverCardId(null);
                  setIsDragOverWindow(false);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (dragOverCardId !== card.id) setDragOverCardId(card.id);
                }}
                onDragLeave={() => {
                  if (dragOverCardId === card.id) setDragOverCardId(null);
                }}
                onDrop={(e) => handleCardDrop(e, card.id)}
                onClick={() => onOpenCard(card.id)}
                className={`group/card flex flex-col gap-1.5 px-3 py-2 rounded-lg border transition-colors duration-150 cursor-pointer ${
                  draggingId === card.id
                    ? 'opacity-40 border-teal-600/50 dark:border-teal-400/50'
                    : isDropTarget
                    ? 'border-teal-600 dark:border-teal-400 bg-teal-600/8 dark:bg-teal-400/10'
                    : 'bg-neutral-50 dark:bg-neutral-800/70 border-neutral-200/80 dark:border-neutral-700/60 hover:border-neutral-300 dark:hover:border-neutral-600'
                }`}
              >
                {/* Minimal color label bars (only shown if card has labels) */}
                {labels.length > 0 && (
                  <div className="flex items-center gap-1">
                    {labels.map((lk) => {
                      const opt = KANBAN_LABEL_OPTIONS.find((o) => o.key === lk);
                      if (!opt) return null;
                      return (
                        <span
                          key={lk}
                          title={opt.name}
                          className={`h-1 w-6 rounded-full ${opt.dot}`}
                        />
                      );
                    })}
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <span className="flex-1 min-w-0 text-left text-[13px] leading-snug text-neutral-800 dark:text-neutral-100 break-words">
                    {card.text}
                  </span>

                  <div
                    className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover/card:opacity-100 focus-within:opacity-100 transition-opacity -mr-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {prevColumn && (
                      <button
                        type="button"
                        onClick={() => onMoveCard(card.id, prevColumn.id)}
                        title={`Pindah ke ${prevColumn.title}`}
                        aria-label={`Pindah ke ${prevColumn.title}`}
                        className="w-5 h-5 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {nextColumn && (
                      <button
                        type="button"
                        onClick={() => onMoveCard(card.id, nextColumn.id)}
                        title={`Pindah ke ${nextColumn.title}`}
                        aria-label={`Pindah ke ${nextColumn.title}`}
                        className="w-5 h-5 rounded flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      title="Hapus"
                      aria-label="Hapus"
                      className="w-5 h-5 rounded flex items-center justify-center text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quiet inline indicators (only shown when details exist) */}
                {hasMeta && (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-neutral-400 dark:text-neutral-500 tabular-nums">
                    {due && (
                      <span className={`inline-flex items-center gap-1 ${due.toneClass}`}>
                        <Calendar className="w-3 h-3" aria-hidden="true" />
                        {due.text}
                      </span>
                    )}
                    {hasDesc && (
                      <span className="inline-flex items-center" title="Ada deskripsi">
                        <AlignLeft className="w-3 h-3" aria-label="Ada deskripsi" />
                      </span>
                    )}
                    {checklist.length > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 ${
                          doneCount === checklist.length
                            ? 'text-teal-700 dark:text-teal-400 font-medium'
                            : ''
                        }`}
                        title="Checklist"
                      >
                        <CheckSquare className="w-3 h-3" aria-hidden="true" />
                        {doneCount}/{checklist.length}
                      </span>
                    )}
                    {attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1" title="Lampiran">
                        <Paperclip className="w-3 h-3" aria-hidden="true" />
                        {attachments.length}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Minimal Add Card Input */}
      <form onSubmit={handleSubmitNew} className="flex items-center gap-1.5 pt-1 border-t border-black/5 dark:border-white/5">
        <Plus className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Tambah tugas..."
          className="flex-1 min-w-0 py-1 bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none"
        />
        {newText.trim() && (
          <button
            type="submit"
            className="px-2 py-1 rounded text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-700/10 dark:hover:bg-teal-400/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tambah
          </button>
        )}
      </form>
    </div>
  );
};
