import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { TodoItem } from '../../types';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, subscribeToStorage } from '../../utils/storage';

const PRIORITY_META: Record<TodoItem['priority'], { label: string; textClass: string }> = {
  high: { label: 'Tinggi', textClass: 'text-rose-600 dark:text-rose-400 font-medium' },
  medium: { label: 'Sedang', textClass: 'text-amber-600 dark:text-amber-400' },
  low: { label: 'Rendah', textClass: 'text-neutral-400 dark:text-neutral-500' },
};

export const TodoWidget: React.FC = () => {
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    return loadFromStorage<TodoItem[]>(STORAGE_KEYS.TODOS, []);
  });

  useEffect(() => {
    const unsub = subscribeToStorage(STORAGE_KEYS.TODOS, (newVal) => {
      if (Array.isArray(newVal)) {
        setTodos(newVal as TodoItem[]);
      }
    });
    return unsub;
  }, []);

  const [inputText, setInputText] = useState('');
  const [priority, setPriority] = useState<TodoItem['priority']>('medium');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const updateTodos = (newTodos: TodoItem[]) => {
    setTodos(newTodos);
    saveToStorage(STORAGE_KEYS.TODOS, newTodos);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newItem: TodoItem = {
      id: String(Date.now()),
      text: inputText.trim(),
      completed: false,
      priority,
      createdAt: Date.now(),
    };

    updateTodos([newItem, ...todos]);
    setInputText('');
  };

  const toggleTodo = (id: string) => {
    updateTodos(todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  };

  const deleteTodo = (id: string) => {
    updateTodos(todos.filter((t) => t.id !== id));
  };

  const clearCompleted = () => {
    updateTodos(todos.filter((t) => !t.completed));
  };

  const filteredTodos = todos.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;

  return (
    <div className="flex flex-col gap-3 text-xs select-none h-full">
      {/* Add Form */}
      <form onSubmit={handleAddTodo} className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Tambah tugas..."
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-neutral-100/80 dark:bg-neutral-800/70 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 text-xs focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-teal-700 hover:bg-teal-800 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-neutral-950 transition-colors disabled:opacity-30 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            title="Tambah tugas"
            aria-label="Tambah tugas"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>Prioritas</span>
          <div className="flex items-center gap-1">
            {(['low', 'medium', 'high'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  priority === p
                    ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950'
                    : 'text-neutral-500 dark:text-neutral-400 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                {PRIORITY_META[p].label}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between pt-2 border-t border-black/6 dark:border-white/8 text-[11px]">
        <div className="flex items-center gap-1">
          {([
            { id: 'all', label: `Semua ${todos.length}` },
            { id: 'active', label: `Aktif ${activeCount}` },
            { id: 'completed', label: 'Selesai' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2 py-1 rounded-md font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-teal-700/10 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {todos.some((t) => t.completed) && (
          <button
            type="button"
            onClick={clearCompleted}
            className="text-[11px] text-neutral-400 hover:text-rose-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Bersihkan
          </button>
        )}
      </div>

      {/* Todo Rows — hairline separated instead of nested card boxes */}
      <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5 max-h-48 overflow-y-auto pr-0.5">
        {filteredTodos.length === 0 ? (
          <div className="py-6 text-center text-neutral-400 dark:text-neutral-500 text-xs">
            {filter === 'completed'
              ? 'Belum ada tugas selesai'
              : filter === 'active'
              ? 'Semua tugas selesai'
              : 'Belum ada tugas'}
          </div>
        ) : (
          filteredTodos.map((todo) => (
            <div
              key={todo.id}
              className={`group flex items-center justify-between gap-2 py-2 ${
                todo.completed ? 'opacity-55' : ''
              }`}
            >
              <div
                className="flex items-center gap-2 flex-1 cursor-pointer min-w-0"
                onClick={() => toggleTodo(todo.id)}
              >
                <button
                  type="button"
                  aria-label={todo.completed ? 'Tandai belum selesai' : 'Tandai selesai'}
                  className="text-neutral-400 hover:text-teal-700 dark:hover:text-teal-400 transition-colors shrink-0 cursor-pointer"
                >
                  {todo.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </button>
                <span
                  className={`truncate text-[13px] ${
                    todo.completed
                      ? 'line-through text-neutral-400 dark:text-neutral-500'
                      : 'text-neutral-800 dark:text-neutral-100'
                  }`}
                >
                  {todo.text}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[11px] ${PRIORITY_META[todo.priority].textClass}`}>
                  {PRIORITY_META[todo.priority].label}
                </span>
                <button
                  type="button"
                  onClick={() => deleteTodo(todo.id)}
                  title="Hapus tugas"
                  aria-label="Hapus tugas"
                  className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-rose-500 transition-opacity rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
