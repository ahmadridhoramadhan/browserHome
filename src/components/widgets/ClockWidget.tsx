import React, { useState, useEffect } from 'react';

export const ClockWidget: React.FC = () => {
  const [time, setTime] = useState<Date>(new Date());
  const [use24Hour, setUse24Hour] = useState<boolean>(() => {
    return localStorage.getItem('clock_24h') !== 'false';
  });
  const [showSeconds, setShowSeconds] = useState<boolean>(() => {
    return localStorage.getItem('clock_seconds') !== 'false';
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggle24h = () => {
    const newVal = !use24Hour;
    setUse24Hour(newVal);
    localStorage.setItem('clock_24h', String(newVal));
  };

  const toggleSeconds = () => {
    const newVal = !showSeconds;
    setShowSeconds(newVal);
    localStorage.setItem('clock_seconds', String(newVal));
  };

  const hours = time.getHours();
  const minutes = String(time.getMinutes()).padStart(2, '0');
  const seconds = String(time.getSeconds()).padStart(2, '0');

  let displayHours = hours;
  let ampm = '';
  if (!use24Hour) {
    ampm = hours >= 12 ? 'PM' : 'AM';
    displayHours = hours % 12 || 12;
  }
  const formattedHours = String(displayHours).padStart(2, '0');

  let greeting = 'Selamat Malam';
  if (hours >= 4 && hours < 11) greeting = 'Selamat Pagi';
  else if (hours >= 11 && hours < 15) greeting = 'Selamat Siang';
  else if (hours >= 15 && hours < 18) greeting = 'Selamat Sore';

  const formattedDate = time.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="flex flex-col items-center text-center select-none py-1">
      {/* Quiet unboxed greeting */}
      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
        {greeting}
      </span>

      {/* Crisp tabular digital clock (no blinking colon) */}
      <div className="mt-1 flex items-baseline justify-center font-mono tabular-nums tracking-tight text-neutral-900 dark:text-white">
        <span className="text-4xl sm:text-5xl font-semibold">{formattedHours}</span>
        <span className="text-3xl sm:text-4xl text-teal-700/75 dark:text-teal-400/80 mx-0.5">:</span>
        <span className="text-4xl sm:text-5xl font-semibold">{minutes}</span>
        {showSeconds && (
          <span className="text-xl font-medium text-neutral-400 dark:text-neutral-500 ml-1">
            {seconds}
          </span>
        )}
        {!use24Hour && (
          <span className="ml-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {ampm}
          </span>
        )}
      </div>

      {/* Plain date line */}
      <span className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
        {formattedDate}
      </span>

      {/* Subtle segmented toggles */}
      <div className="flex items-center gap-1 mt-3 pt-2.5 border-t border-black/6 dark:border-white/8 w-full justify-center">
        <button
          id="clock-toggle-24h-btn"
          type="button"
          onClick={toggle24h}
          className={`px-2.5 py-1 text-[11px] rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            use24Hour
              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950'
              : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          {use24Hour ? '24 jam' : '12 jam'}
        </button>
        <button
          id="clock-toggle-seconds-btn"
          type="button"
          onClick={toggleSeconds}
          className={`px-2.5 py-1 text-[11px] rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            showSeconds
              ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950'
              : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          Detik
        </button>
      </div>
    </div>
  );
};
