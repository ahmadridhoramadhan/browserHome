import React, { useState, useEffect } from 'react';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, subscribeToStorage, isChromeSyncAvailable } from '../../utils/storage';

export const NotesWidget: React.FC = () => {
  const [content, setContent] = useState<string>(() => {
    return loadFromStorage<string>(STORAGE_KEYS.NOTES, '');
  });

  useEffect(() => {
    const unsub = subscribeToStorage(STORAGE_KEYS.NOTES, (newVal) => {
      if (typeof newVal === 'string') {
        setContent(newVal);
      }
    });
    return unsub;
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    saveToStorage(STORAGE_KEYS.NOTES, val);
  };

  return (
    <div className="flex flex-col gap-2 h-full select-none text-xs">
      <textarea
        value={content}
        onChange={handleChange}
        placeholder="Tulis catatan..."
        className="w-full h-36 p-2.5 rounded-lg bg-neutral-100/70 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700/70 text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors font-sans text-[13px] leading-relaxed resize-none select-text"
      />
      <div className="flex justify-between items-center text-[11px] text-neutral-400 dark:text-neutral-500">
        <span>{isChromeSyncAvailable() ? 'Tersinkronisasi' : 'Tersimpan otomatis'}</span>
        <span className="font-mono tabular-nums">{content.length} karakter</span>
      </div>
    </div>
  );
};
