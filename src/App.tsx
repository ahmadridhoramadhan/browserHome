import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Clock,
  CloudSun,
  CheckSquare,
  Compass,
  FileText,
  Edit3,
  Columns3,
} from 'lucide-react';
import {
  BackgroundConfig,
  Position,
  ShortcutItem,
  ThemeMode,
  WidgetState,
  CustomWidgetDef,
  KanbanBoardData,
  KanbanCard,
  KanbanColumn,
  KanbanLabelColor,
  KanbanChecklistItem,
  KanbanAttachment,
} from './types';
import {
  STORAGE_KEYS,
  DEFAULT_SHORTCUTS,
  DEFAULT_BACKGROUND,
  getDefaultWidgets,
  loadFromStorage,
  saveToStorage,
  initStorageSync,
  subscribeToStorage,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { WindowFrame } from './components/WindowFrame';
import { ClockWidget } from './components/widgets/ClockWidget';
import { WeatherWidget } from './components/widgets/WeatherWidget';
import { TodoWidget } from './components/widgets/TodoWidget';
import { PrayerWidget } from './components/widgets/PrayerWidget';
import { NotesWidget } from './components/widgets/NotesWidget';
import { KanbanColumnWidget } from './components/widgets/KanbanWidget';
import { CustomRendererWidget } from './components/widgets/CustomRendererWidget';
import { AppShortcuts } from './components/AppShortcuts';
import { BackgroundSettingsModal } from './components/BackgroundSettingsModal';
import { WidgetCatalogModal } from './components/WidgetCatalogModal';
import { CustomWidgetEditorModal } from './components/CustomWidgetEditorModal';
import { SyncBackupModal } from './components/SyncBackupModal';
import { KanbanCardModal } from './components/KanbanCardModal';
import { getCustomWidgetIcon } from './utils/iconMap';

const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

function getInitialKanbanData(): KanbanBoardData {
  return {
    columns: DEFAULT_KANBAN_COLUMNS,
    cards: [],
  };
}

function sanitizeKanbanData(raw: unknown): KanbanBoardData {
  if (!raw || typeof raw !== 'object') return getInitialKanbanData();
  const obj = raw as {
    columns?: Array<{ id?: string; title?: string }>;
    cards?: Array<{
      id?: string;
      columnId?: string;
      text?: string;
      title?: string;
      description?: string;
      labels?: unknown;
      dueDate?: string;
      checklist?: unknown;
      attachments?: unknown;
      createdAt?: number;
    }>;
  };
  const columns: KanbanColumn[] =
    Array.isArray(obj.columns) && obj.columns.length > 0
      ? obj.columns
          .filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string')
          .map((c) => ({ id: c.id!, title: c.title! }))
      : DEFAULT_KANBAN_COLUMNS;

  const validLabelSet = new Set<KanbanLabelColor>(['red', 'amber', 'emerald', 'blue', 'violet']);
  const validColIds = new Set(columns.map((c) => c.id));
  const cards: KanbanCard[] = Array.isArray(obj.cards)
    ? obj.cards
        .map((c): KanbanCard | null => {
          const text = typeof c?.text === 'string' ? c.text : typeof c?.title === 'string' ? c.title : '';
          if (!c?.id || !text.trim()) return null;
          const labels = Array.isArray(c.labels)
            ? c.labels.filter((l): l is KanbanLabelColor => validLabelSet.has(l as KanbanLabelColor))
            : undefined;
          const checklist = Array.isArray(c.checklist)
            ? (c.checklist.filter(
                (it): it is KanbanChecklistItem =>
                  Boolean(it) &&
                  typeof (it as KanbanChecklistItem).id === 'string' &&
                  typeof (it as KanbanChecklistItem).text === 'string',
              ) as KanbanChecklistItem[])
            : undefined;
          const attachments = Array.isArray(c.attachments)
            ? (c.attachments.filter(
                (a): a is KanbanAttachment =>
                  Boolean(a) &&
                  typeof (a as KanbanAttachment).id === 'string' &&
                  typeof (a as KanbanAttachment).url === 'string' &&
                  /^https?:\/\//i.test((a as KanbanAttachment).url),
              ) as KanbanAttachment[])
            : undefined;

          return {
            id: c.id,
            columnId: validColIds.has(c.columnId || '') ? c.columnId! : columns[0].id,
            text: text.trim(),
            ...(typeof c.description === 'string' ? { description: c.description } : {}),
            ...(labels && labels.length > 0 ? { labels } : {}),
            ...(typeof c.dueDate === 'string' && c.dueDate ? { dueDate: c.dueDate } : {}),
            ...(checklist && checklist.length > 0 ? { checklist } : {}),
            ...(attachments && attachments.length > 0 ? { attachments } : {}),
            createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
          };
        })
        .filter((c): c is KanbanCard => c !== null)
    : [];

  return { columns, cards };
}

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<ThemeMode>(() => {
    return loadFromStorage<ThemeMode>(STORAGE_KEYS.THEME, 'dark');
  });

  // TopBar fold state (persisted in localStorage)
  const [isTopBarFolded, setIsTopBarFolded] = useState<boolean>(() => {
    return loadFromStorage<boolean>(STORAGE_KEYS.TOPBAR_FOLDED, false);
  });

  const handleToggleTopBarFold = (folded: boolean) => {
    setIsTopBarFolded(folded);
    saveToStorage(STORAGE_KEYS.TOPBAR_FOLDED, folded);
  };

  // Background configuration state
  const [background, setBackground] = useState<BackgroundConfig>(() => {
    return loadFromStorage<BackgroundConfig>(STORAGE_KEYS.BACKGROUND, DEFAULT_BACKGROUND);
  });

  // Shortcuts state
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>(() => {
    const raw = loadFromStorage<ShortcutItem[]>(STORAGE_KEYS.SHORTCUTS, DEFAULT_SHORTCUTS);
    const legacyDomainColors = [
      '#4285F4', '#FF0000', '#EA4335', '#24292e', '#10A37F',
      '#25D366', '#333333', '#000000', '#4C1D95', '#0F9D58',
      '#F4B400', '#7248B9',
    ];
    let hasLegacy = false;
    const sanitized = raw.map((s) => {
      if (s.bgColor && legacyDomainColors.includes(s.bgColor)) {
        hasLegacy = true;
        const { bgColor, ...rest } = s;
        return rest;
      }
      return s;
    });
    if (hasLegacy) {
      saveToStorage(STORAGE_KEYS.SHORTCUTS, sanitized);
    }
    return sanitized;
  });

  // Custom widgets definitions state
  const [customWidgets, setCustomWidgets] = useState<CustomWidgetDef[]>(() => {
    const raw = loadFromStorage<CustomWidgetDef[]>(STORAGE_KEYS.CUSTOM_WIDGETS, []);
    // Auto-migrate any previously saved clock presets that have backdrop-filter or dark background:
    return raw.map((w) => {
      if (w.css && (w.css.includes('backdrop-filter') || w.css.includes('radial-gradient'))) {
        const cleanedCss = w.css
          .replace(/background:\s*radial-gradient\([^;]+;\s*/g, 'background: transparent;\n')
          .replace(/backdrop-filter:\s*blur\([^;]+;\s*/g, '')
          .replace(/-webkit-backdrop-filter:\s*blur\([^;]+;\s*/g, '');
        return { ...w, css: cleanedCss };
      }
      return w;
    });
  });

  // Kanban shared board state (each column renders in its own separate WindowFrame)
  const [kanbanData, setKanbanData] = useState<KanbanBoardData>(() => {
    const stored = loadFromStorage<unknown>(STORAGE_KEYS.KANBAN, null);
    return sanitizeKanbanData(stored);
  });

  // Widgets state
  const [widgets, setWidgets] = useState<WidgetState[]>(() => {
    const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const defaults = getDefaultWidgets(winWidth);
    const loaded = loadFromStorage<WidgetState[]>(STORAGE_KEYS.WIDGETS, defaults);

    // Drop legacy single 'kanban' window entry if present
    const withoutLegacyKanban = loaded.filter((w) => w.id !== 'kanban');

    // Sanitize and re-index so any previously inflated z-index from localStorage is safely reset to 10..N
    return withoutLegacyKanban.map((w, idx) => ({
      ...w,
      zIndex: 10 + idx,
      isTransparent: w.isTransparent !== undefined ? w.isTransparent : (w.type === 'custom'),
    }));
  });

  // Helper to bring a specific widget to front while preserving array order so iframes are never reloaded by DOM re-parenting
  const bringWidgetToFront = useCallback((list: WidgetState[], focusedId: string): WidgetState[] => {
    const target = list.find((w) => w.id === focusedId);
    if (!target) return list;

    const maxZ = Math.max(...list.map((w) => w.zIndex || 10), 10);
    // If it is already the top-most window, keep the list unchanged
    if ((target.zIndex || 10) === maxZ && list.filter((w) => (w.zIndex || 10) === maxZ).length === 1) {
      return list;
    }

    const sorted = [...list].sort((a, b) => (a.zIndex || 10) - (b.zIndex || 10));
    const withoutTarget = sorted.filter((w) => w.id !== focusedId);

    const zMap = new Map<string, number>();
    let curZ = 10;
    withoutTarget.forEach((w) => {
      zMap.set(w.id, curZ++);
    });
    zMap.set(focusedId, curZ);

    return list.map((w) => ({
      ...w,
      zIndex: zMap.get(w.id) ?? w.zIndex,
    }));
  }, []);

  // Modals state
  const [isWidgetCatalogOpen, setIsWidgetCatalogOpen] = useState(false);
  const [isWallpaperModalOpen, setIsWallpaperModalOpen] = useState(false);
  const [isCustomEditorOpen, setIsCustomEditorOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [editingCustomWidget, setEditingCustomWidget] = useState<CustomWidgetDef | null>(null);
  const [selectedKanbanCardId, setSelectedKanbanCardId] = useState<string | null>(null);

  const handleReloadAllSettings = useCallback(() => {
    setTheme(loadFromStorage<ThemeMode>(STORAGE_KEYS.THEME, 'dark'));
    setBackground(loadFromStorage<BackgroundConfig>(STORAGE_KEYS.BACKGROUND, DEFAULT_BACKGROUND));
    setShortcuts(loadFromStorage<ShortcutItem[]>(STORAGE_KEYS.SHORTCUTS, DEFAULT_SHORTCUTS));
    setCustomWidgets(loadFromStorage<CustomWidgetDef[]>(STORAGE_KEYS.CUSTOM_WIDGETS, []));
    setWidgets(
      loadFromStorage<WidgetState[]>(
        STORAGE_KEYS.WIDGETS,
        getDefaultWidgets(typeof window !== 'undefined' ? window.innerWidth : 1280),
      ),
    );
    setIsTopBarFolded(loadFromStorage<boolean>(STORAGE_KEYS.TOPBAR_FOLDED, false));
    setKanbanData(sanitizeKanbanData(loadFromStorage<unknown>(STORAGE_KEYS.KANBAN, null)));
  }, []);

  // Initialize Chrome Storage Sync & subscribe to real-time changes across devices and tabs
  useEffect(() => {
    const cleanupSync = initStorageSync();

    const unsubBg = subscribeToStorage(STORAGE_KEYS.BACKGROUND, (newVal) => {
      if (newVal) setBackground(newVal as BackgroundConfig);
    });
    const unsubWidgets = subscribeToStorage(STORAGE_KEYS.WIDGETS, (newVal) => {
      if (Array.isArray(newVal)) setWidgets(newVal as WidgetState[]);
    });
    const unsubShortcuts = subscribeToStorage(STORAGE_KEYS.SHORTCUTS, (newVal) => {
      if (Array.isArray(newVal)) setShortcuts(newVal as ShortcutItem[]);
    });
    const unsubTheme = subscribeToStorage(STORAGE_KEYS.THEME, (newVal) => {
      if (newVal === 'dark' || newVal === 'light') setTheme(newVal);
    });
    const unsubCustom = subscribeToStorage(STORAGE_KEYS.CUSTOM_WIDGETS, (newVal) => {
      if (Array.isArray(newVal)) setCustomWidgets(newVal as CustomWidgetDef[]);
    });
    const unsubFold = subscribeToStorage(STORAGE_KEYS.TOPBAR_FOLDED, (newVal) => {
      if (typeof newVal === 'boolean') setIsTopBarFolded(newVal);
    });
    const unsubKanban = subscribeToStorage(STORAGE_KEYS.KANBAN, (newVal) => {
      if (newVal) setKanbanData(sanitizeKanbanData(newVal));
    });

    return () => {
      cleanupSync();
      unsubBg();
      unsubWidgets();
      unsubShortcuts();
      unsubTheme();
      unsubCustom();
      unsubFold();
      unsubKanban();
    };
  }, [handleReloadAllSettings]);

  // Sync theme with html document element
  const isFirstThemeMount = useRef(true);
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (isFirstThemeMount.current) {
      isFirstThemeMount.current = false;
      return;
    }
    saveToStorage(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  // Debounced auto-save for widgets
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const triggerWidgetsSave = useCallback((newWidgets: WidgetState[]) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveToStorage(STORAGE_KEYS.WIDGETS, newWidgets);
    }, 400);
  }, []);

  const handleBackgroundChange = (newBg: BackgroundConfig) => {
    setBackground(newBg);
    saveToStorage(STORAGE_KEYS.BACKGROUND, newBg);
  };

  const handleAddShortcut = (newShortcut: ShortcutItem) => {
    const updated = [...shortcuts, newShortcut];
    setShortcuts(updated);
    saveToStorage(STORAGE_KEYS.SHORTCUTS, updated);
  };

  const handleRemoveShortcut = (id: string) => {
    const updated = shortcuts.filter((s) => s.id !== id);
    setShortcuts(updated);
    saveToStorage(STORAGE_KEYS.SHORTCUTS, updated);
  };

  const handleReorderShortcuts = (reordered: ShortcutItem[]) => {
    setShortcuts(reordered);
    saveToStorage(STORAGE_KEYS.SHORTCUTS, reordered);
  };

  const handleUpdateShortcut = (updatedShortcut: ShortcutItem) => {
    const updated = shortcuts.map((s) => (s.id === updatedShortcut.id ? updatedShortcut : s));
    setShortcuts(updated);
    saveToStorage(STORAGE_KEYS.SHORTCUTS, updated);
  };

  // Custom Widgets Management
  const handleSaveCustomWidget = (def: CustomWidgetDef) => {
    setCustomWidgets((prev) => {
      const exists = prev.some((w) => w.id === def.id);
      const updated = exists
        ? prev.map((w) => (w.id === def.id ? def : w))
        : [...prev, def];
      saveToStorage(STORAGE_KEYS.CUSTOM_WIDGETS, updated);
      return updated;
    });

    // Also update or open the active window for this custom widget
    setWidgets((prev) => {
      const existing = prev.find((w) => w.id === def.id || w.customId === def.id);
      let updated: WidgetState[];
      if (existing) {
        updated = prev.map((w) =>
          w.id === existing.id
            ? {
                ...w,
                title: def.title,
                size: { width: def.width, height: def.height },
              }
            : w,
        );
        updated = bringWidgetToFront(updated, existing.id);
      } else {
        const newW: WidgetState = {
          id: def.id,
          type: 'custom',
          title: def.title,
          isOpen: true,
          isMinimized: false,
          position: {
            x: Math.max(40, window.innerWidth / 2 - def.width / 2),
            y: 130,
          },
          zIndex: 10 + prev.length,
          size: { width: def.width, height: def.height },
          customId: def.id,
          isTransparent: true,
        };
        updated = bringWidgetToFront([...prev, newW], def.id);
      }
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  const handleDeleteCustomWidget = (id: string) => {
    setCustomWidgets((prev) => {
      const updated = prev.filter((w) => w.id !== id);
      saveToStorage(STORAGE_KEYS.CUSTOM_WIDGETS, updated);
      return updated;
    });
    // Remove from active desktop windows
    setWidgets((prev) => {
      const updated = prev.filter((w) => w.id !== id && w.customId !== id);
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  const handleOpenCreateCustom = () => {
    setEditingCustomWidget(null);
    setIsCustomEditorOpen(true);
  };

  const handleOpenEditCustom = (def: CustomWidgetDef) => {
    setEditingCustomWidget(def);
    setIsCustomEditorOpen(true);
  };

  // Window Focus: bring to front safely within 10..35
  const handleFocusWidget = (id: string) => {
    setWidgets((prev) => {
      const updated = bringWidgetToFront(prev, id);
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Position change from dragging
  const handlePositionChange = useCallback((id: string, newPos: Position) => {
    setWidgets((prev) => {
      const updated = prev.map((w) => (w.id === id ? { ...w, position: newPos } : w));
      triggerWidgetsSave(updated);
      return updated;
    });
  }, [triggerWidgetsSave]);

  // Kanban state mutators (shared across separate block windows)
  const updateKanban = useCallback((updater: (prev: KanbanBoardData) => KanbanBoardData) => {
    setKanbanData((prev) => {
      const next = updater(prev);
      saveToStorage(STORAGE_KEYS.KANBAN, next);
      return next;
    });
  }, []);

  const handleAddKanbanCard = useCallback((columnId: string, text: string) => {
    const newCard: KanbanCard = {
      id: `k_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      columnId,
      text,
      createdAt: Date.now(),
    };
    updateKanban((prev) => ({ ...prev, cards: [...prev.cards, newCard] }));
  }, [updateKanban]);

  const handleUpdateKanbanCard = useCallback((cardId: string, patch: Partial<KanbanCard>) => {
    updateKanban((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    }));
  }, [updateKanban]);

  const handleDeleteKanbanCard = useCallback((cardId: string) => {
    updateKanban((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
  }, [updateKanban]);

  const handleMoveKanbanCard = useCallback((cardId: string, targetColumnId: string, beforeCardId?: string) => {
    updateKanban((prev) => {
      const source = prev.cards.find((c) => c.id === cardId);
      if (!source) return prev;
      const moved: KanbanCard = { ...source, columnId: targetColumnId };
      const remaining = prev.cards.filter((c) => c.id !== cardId);
      if (beforeCardId) {
        const targetIdx = remaining.findIndex((c) => c.id === beforeCardId);
        if (targetIdx !== -1) {
          remaining.splice(targetIdx, 0, moved);
          return { ...prev, cards: remaining };
        }
      }
      return { ...prev, cards: [...remaining, moved] };
    });
  }, [updateKanban]);

  const handleCreateKanbanColumn = useCallback((rawTitle: string) => {
    const title = rawTitle.trim();
    if (!title) return;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'blok';
    const colId = `${slug}-${Date.now().toString(36)}`;
    const widgetId = `kanban-${colId}`;

    updateKanban((prev) => ({
      ...prev,
      columns: [...prev.columns, { id: colId, title }],
    }));

    setWidgets((prev) => {
      const newW: WidgetState = {
        id: widgetId,
        type: 'kanban',
        kanbanColumnId: colId,
        title,
        isOpen: true,
        isMinimized: false,
        position: {
          x: Math.max(40, Math.round(window.innerWidth / 2 - 140)),
          y: 160,
        },
        zIndex: 10 + prev.length,
        size: { width: 276, height: 220 },
      };
      const updated = bringWidgetToFront([...prev, newW], widgetId);
      triggerWidgetsSave(updated);
      return updated;
    });
  }, [bringWidgetToFront, triggerWidgetsSave, updateKanban]);

  const handleDeleteKanbanColumn = useCallback((columnId: string) => {
    updateKanban((prev) => {
      if (prev.columns.length <= 1) return prev;
      const fallback = prev.columns.find((c) => c.id !== columnId)!;
      return {
        columns: prev.columns.filter((c) => c.id !== columnId),
        cards: prev.cards.map((card) =>
          card.columnId === columnId ? { ...card, columnId: fallback.id } : card,
        ),
      };
    });
    setWidgets((prev) => {
      const updated = prev.filter((w) => w.kanbanColumnId !== columnId);
      triggerWidgetsSave(updated);
      return updated;
    });
  }, [triggerWidgetsSave, updateKanban]);

  // Minimize / Expand toggle
  const handleMinimizeToggle = (id: string) => {
    setWidgets((prev) => {
      const updated = prev.map((w) => (w.id === id ? { ...w, isMinimized: !w.isMinimized } : w));
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Close / Hide widget
  const handleCloseWidget = (id: string) => {
    setWidgets((prev) => {
      const updated = prev.map((w) => (w.id === id ? { ...w, isOpen: false } : w));
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Toggle Transparent / Wallpaper Blending mode
  const handleToggleTransparent = (id: string) => {
    setWidgets((prev) => {
      const updated = prev.map((w) => {
        if (w.id === id) {
          const currentVal = w.isTransparent !== undefined ? w.isTransparent : (w.type === 'custom');
          return { ...w, isTransparent: !currentVal };
        }
        return w;
      });
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Toggle widget visibility from catalog
  const handleToggleWidget = (id: string) => {
    setWidgets((prev) => {
      const existing = prev.find((w) => w.id === id || w.customId === id);
      let updated: WidgetState[];

      if (existing) {
        const nextIsOpen = !existing.isOpen;
        if (nextIsOpen) {
          const toggled = prev.map((w) =>
            w.id === existing.id ? { ...w, isOpen: true, isMinimized: false } : w,
          );
          updated = bringWidgetToFront(toggled, existing.id);
        } else {
          updated = prev.map((w) => (w.id === existing.id ? { ...w, isOpen: false } : w));
        }
      } else {
        // Check if this id belongs to a custom widget
        const customDef = customWidgets.find((cw) => cw.id === id);
        if (customDef) {
          const newW: WidgetState = {
            id: customDef.id,
            type: 'custom',
            title: customDef.title,
            isOpen: true,
            isMinimized: false,
            position: {
              x: Math.max(40, window.innerWidth / 2 - customDef.width / 2),
              y: 130,
            },
            zIndex: 10 + prev.length,
            size: { width: customDef.width, height: customDef.height },
            customId: customDef.id,
            isTransparent: true,
          };
          updated = bringWidgetToFront([...prev, newW], customDef.id);
        } else {
          // Check if this id belongs to a Kanban column window
          const kanbanCol = kanbanData.columns.find(
            (col) => `kanban-${col.id}` === id || col.id === id,
          );
          if (kanbanCol) {
            const widgetId = `kanban-${kanbanCol.id}`;
            const newW: WidgetState = {
              id: widgetId,
              type: 'kanban',
              kanbanColumnId: kanbanCol.id,
              title: kanbanCol.title,
              isOpen: true,
              isMinimized: false,
              position: { x: Math.max(40, Math.round(window.innerWidth / 2 - 140)), y: 150 },
              zIndex: 10 + prev.length,
              size: { width: 276, height: 220 },
            };
            updated = bringWidgetToFront([...prev, newW], widgetId);
          } else {
            // Standard built-in widgets
            const defs: Record<string, { title: string; width: number; height: number; type: WidgetState['type'] }> = {
              clock: { title: 'Jam & Kalender', width: 360, height: 190, type: 'clock' },
              weather: { title: 'Prakiraan Cuaca', width: 360, height: 275, type: 'weather' },
              prayer: { title: 'Jadwal Sholat', width: 380, height: 285, type: 'prayer' },
              todo: { title: 'Daftar Tugas Harian', width: 380, height: 360, type: 'todo' },
              notes: { title: 'Catatan Cepat', width: 320, height: 220, type: 'notes' },
            };
            const def = defs[id] || { title: 'Widget', width: 340, height: 240, type: 'notes' };
            const newW: WidgetState = {
              id,
              type: def.type,
              title: def.title,
              isOpen: true,
              isMinimized: false,
              position: { x: Math.max(40, window.innerWidth / 2 - 180), y: 150 },
              zIndex: 10 + prev.length,
              size: { width: def.width, height: def.height },
            };
            updated = bringWidgetToFront([...prev, newW], id);
          }
        }
      }

      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Reset window positions to clean desktop arrangement (without forcing closed widgets open)
  const handleResetLayout = () => {
    const defaults = getDefaultWidgets(window.innerWidth);
    setWidgets((prev) => {
      const updated = prev.map((w) => {
        const match = defaults.find((d) => d.id === w.id);
        if (match) {
          return {
            ...w,
            isMinimized: false,
            position: match.position,
            zIndex: match.zIndex,
          };
        }
        return {
          ...w,
          isMinimized: false,
          position: { x: 80, y: 140 },
        };
      });
      triggerWidgetsSave(updated);
      return updated;
    });
  };

  // Render widget content
  const renderWidgetContent = (widget: WidgetState) => {
    if (widget.type === 'custom') {
      const customDef = customWidgets.find((cw) => cw.id === widget.id || cw.id === widget.customId);
      if (!customDef) {
        return (
          <div className="p-4 text-center text-xs text-neutral-400">
            Widget kustom tidak ditemukan atau telah dihapus.
          </div>
        );
      }
      return <CustomRendererWidget customDef={customDef} />;
    }

    switch (widget.type) {
      case 'clock':
        return <ClockWidget />;
      case 'weather':
        return <WeatherWidget />;
      case 'todo':
        return <TodoWidget />;
      case 'kanban': {
        const colId = widget.kanbanColumnId || widget.id.replace(/^kanban-/, '');
        const colCards = kanbanData.cards.filter((c) => c.columnId === colId);
        return (
          <KanbanColumnWidget
            columnId={colId}
            columns={kanbanData.columns}
            cards={colCards}
            onAddCard={handleAddKanbanCard}
            onOpenCard={setSelectedKanbanCardId}
            onDeleteCard={handleDeleteKanbanCard}
            onMoveCard={handleMoveKanbanCard}
          />
        );
      }
      case 'prayer':
        return <PrayerWidget />;
      case 'notes':
        return <NotesWidget />;
      default:
        return null;
    }
  };

  // Render widget icon
  const renderWidgetIcon = (widget: WidgetState) => {
    if (widget.type === 'custom') {
      const customDef = customWidgets.find((cw) => cw.id === widget.id || cw.id === widget.customId);
      return (
        <span className="flex items-center justify-center">
          {getCustomWidgetIcon(customDef?.icon, 'w-3.5 h-3.5')}
        </span>
      );
    }

    switch (widget.type) {
      case 'clock':
        return <Clock className="w-3.5 h-3.5" />;
      case 'weather':
        return <CloudSun className="w-3.5 h-3.5" />;
      case 'todo':
        return <CheckSquare className="w-3.5 h-3.5" />;
      case 'kanban':
        return <Columns3 className="w-3.5 h-3.5" />;
      case 'prayer':
        return <Compass className="w-3.5 h-3.5" />;
      case 'notes':
        return <FileText className="w-3.5 h-3.5" />;
      default:
        return <FileText className="w-3.5 h-3.5" />;
    }
  };

  // Background styling computation
  const getBackgroundStyle = (): React.CSSProperties => {
    if (background.type === 'gradient') {
      return { background: background.value };
    }
    return {
      backgroundImage: `url(${background.value})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  };

  const activeWidgets = widgets.filter((w) => w.isOpen);

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none font-sans">
      {/* Dynamic Custom Background */}
      <div
        className="absolute inset-0 transition-all duration-300 pointer-events-none"
        style={{
          ...getBackgroundStyle(),
          filter: background.blur > 0 ? `blur(${background.blur}px)` : 'none',
          transform: background.blur > 0 ? 'scale(1.05)' : 'none',
        }}
      />

      {/* Dim / Readability Overlay */}
      <div
        className="absolute inset-0 transition-opacity duration-200 pointer-events-none"
        style={{
          backgroundColor: theme === 'dark' ? '#000000' : '#ffffff',
          opacity: background.overlayOpacity / 100,
        }}
      />

      {/* Top Application Bar */}
      <TopBar
        onOpenWidgetCatalog={() => setIsWidgetCatalogOpen(true)}
        onOpenWallpaperModal={() => setIsWallpaperModalOpen(true)}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        activeWidgetCount={activeWidgets.length}
        isFolded={isTopBarFolded}
        onToggleFold={handleToggleTopBarFold}
      />

      {/* Main Desktop Canvas for Draggable Windows */}
      <main
        className={`relative w-full h-full ${
          isTopBarFolded ? 'pt-4 sm:pt-6' : 'pt-14'
        } pb-28 overflow-hidden transition-all duration-200`}
      >
        {/* Render all open windows */}
        {activeWidgets.map((widget) => {
          const customDef =
            widget.type === 'custom'
              ? customWidgets.find((cw) => cw.id === widget.id || cw.id === widget.customId)
              : undefined;

          return (
            <WindowFrame
              key={widget.id}
              id={widget.id}
              title={widget.title}
              icon={renderWidgetIcon(widget)}
              position={widget.position}
              zIndex={widget.zIndex}
              isMinimized={widget.isMinimized}
              isTransparent={widget.isTransparent !== undefined ? widget.isTransparent : (widget.type === 'custom')}
              onPositionChange={handlePositionChange}
              onFocus={handleFocusWidget}
              onMinimizeToggle={handleMinimizeToggle}
              onToggleTransparent={handleToggleTransparent}
              onClose={handleCloseWidget}
              defaultWidth={widget.size?.width || 360}
              minY={isTopBarFolded ? 8 : 12}
              headerRightContent={
                widget.type === 'custom' && customDef ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditCustom(customDef);
                    }}
                    title="Edit Kode & Desain Widget"
                    className="w-6 h-6 rounded flex items-center justify-center text-neutral-500 hover:text-teal-700 dark:text-neutral-400 dark:hover:text-teal-400 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                ) : widget.type === 'kanban' ? (
                  <span className="text-[11px] font-mono tabular-nums text-teal-700 dark:text-teal-400 font-medium pr-1">
                    {kanbanData.cards.filter((c) => c.columnId === (widget.kanbanColumnId || widget.id.replace(/^kanban-/, ''))).length}
                  </span>
                ) : undefined
              }
            >
              {renderWidgetContent(widget)}
            </WindowFrame>
          );
        })}

        {/* Center / Bottom App Shortcuts Dock */}
        <div className="absolute bottom-4 left-0 right-0 z-30 pointer-events-none">
          <AppShortcuts
            shortcuts={shortcuts}
            onAddShortcut={handleAddShortcut}
            onRemoveShortcut={handleRemoveShortcut}
            onReorderShortcuts={handleReorderShortcuts}
            onUpdateShortcut={handleUpdateShortcut}
          />
        </div>
      </main>

      {/* Modals */}
      <WidgetCatalogModal
        isOpen={isWidgetCatalogOpen}
        onClose={() => setIsWidgetCatalogOpen(false)}
        widgets={widgets}
        customWidgets={customWidgets}
        kanbanColumns={kanbanData.columns}
        onCreateKanbanColumn={handleCreateKanbanColumn}
        onDeleteKanbanColumn={handleDeleteKanbanColumn}
        onToggleWidget={handleToggleWidget}
        onResetLayout={handleResetLayout}
        onCreateCustomWidget={handleOpenCreateCustom}
        onEditCustomWidget={handleOpenEditCustom}
        onDeleteCustomWidget={handleDeleteCustomWidget}
      />

      <CustomWidgetEditorModal
        isOpen={isCustomEditorOpen}
        onClose={() => {
          setIsCustomEditorOpen(false);
          setEditingCustomWidget(null);
        }}
        onSave={handleSaveCustomWidget}
        initialWidget={editingCustomWidget}
      />

      <BackgroundSettingsModal
        isOpen={isWallpaperModalOpen}
        onClose={() => setIsWallpaperModalOpen(false)}
        config={background}
        onChange={handleBackgroundChange}
      />

      <SyncBackupModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        onSettingsRestored={handleReloadAllSettings}
      />

      <KanbanCardModal
        card={selectedKanbanCardId ? kanbanData.cards.find((c) => c.id === selectedKanbanCardId) ?? null : null}
        columns={kanbanData.columns}
        onClose={() => setSelectedKanbanCardId(null)}
        onUpdateCard={handleUpdateKanbanCard}
        onMoveCard={(cardId, targetColId) => handleMoveKanbanCard(cardId, targetColId)}
        onDeleteCard={handleDeleteKanbanCard}
      />
    </div>
  );
}
