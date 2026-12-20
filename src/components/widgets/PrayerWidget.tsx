import React, { useState, useEffect, useCallback } from 'react';
import {
  Compass,
  Clock,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  RefreshCw,
  Search,
  Check,
  Navigation,
  CloudSun,
} from 'lucide-react';
import { PrayerData } from '../../types';
import { CityOption, PRESET_CITIES, searchCities } from '../../utils/weatherApi';
import { fetchPrayerTimes, getTimezoneLabel } from '../../utils/prayerCalc';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, subscribeToStorage } from '../../utils/storage';

export const PrayerWidget: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<CityOption>(() => {
    return loadFromStorage<CityOption>(STORAGE_KEYS.PRAYER_CITY, PRESET_CITIES[0]);
  });

  useEffect(() => {
    const unsub = subscribeToStorage(STORAGE_KEYS.PRAYER_CITY, (newVal) => {
      if (newVal && typeof newVal === 'object' && 'name' in newVal) {
        setSelectedCity(newVal as CityOption);
      }
    });
    return unsub;
  }, []);
  const [prayerData, setPrayerData] = useState<PrayerData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<CityOption[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [countdownString, setCountdownString] = useState<string>('');

  // Load weather city if available for quick sync
  const weatherCity = loadFromStorage<CityOption | null>(STORAGE_KEYS.WEATHER_CITY, null);

  const loadTimes = useCallback(async (city: CityOption) => {
    setLoading(true);
    try {
      const data = await fetchPrayerTimes(city, new Date());
      setPrayerData(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTimes(selectedCity);
  }, [selectedCity, loadTimes]);

  // Update countdown every 30 seconds
  useEffect(() => {
    const updateCountdown = () => {
      if (!prayerData || !prayerData.nextPrayer) return;
      const now = Date.now();
      const nextTime = prayerData.times.find((t) => t.name === prayerData.nextPrayer?.name);
      if (nextTime) {
        let diffMs = nextTime.timestamp - now;
        if (diffMs < 0) {
          // If passed, add 24 hours
          diffMs += 24 * 3600 * 1000;
        }
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        if (hours > 0) {
          setCountdownString(`${hours} jam ${minutes} mnt`);
        } else {
          setCountdownString(`${minutes} menit`);
        }
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 30000);
    return () => clearInterval(interval);
  }, [prayerData]);

  const handleCitySelect = (city: CityOption) => {
    setSelectedCity(city);
    saveToStorage(STORAGE_KEYS.PRAYER_CITY, city);
    setShowSearch(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await searchCities(searchQuery);
      setSearchResults(results);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const geoCity: CityOption = {
          name: 'Lokasi Saya (GPS)',
          country: 'Otomatis',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        handleCitySelect(geoCity);
      },
      () => {
        setLoading(false);
      },
      { timeout: 8000 },
    );
  };

  const tzLabel = getTimezoneLabel(prayerData?.timezone, selectedCity.longitude);

  const getPrayerIcon = (name: string) => {
    switch (name) {
      case 'Subuh':
      case 'Imsak':
      case 'Isya':
        return <Moon className="w-3.5 h-3.5" />;
      case 'Terbit':
        return <Sunrise className="w-3.5 h-3.5" />;
      case 'Dzuhur':
      case 'Ashar':
        return <Sun className="w-3.5 h-3.5" />;
      case 'Maghrib':
        return <Sunset className="w-3.5 h-3.5" />;
      default:
        return <Clock className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="flex flex-col gap-2.5 text-xs select-none">
      {/* Header with City Switcher & Quick Controls */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowSearch(!showSearch)}
          className="flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer text-left"
        >
          <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span className="truncate max-w-[180px]">{selectedCity.name}</span>
          <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">Ganti</span>
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="Gunakan lokasi GPS"
            aria-label="Gunakan lokasi GPS"
            onClick={handleUseGeolocation}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Perbarui jadwal sholat"
            aria-label="Perbarui jadwal sholat"
            onClick={() => loadTimes(selectedCity)}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* City Search / Picker Dropdown Panel */}
      {showSearch && (
        <div className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/80 border border-black/8 dark:border-white/10 flex flex-col gap-2">
          {/* Search Input Form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kota, kabupaten..."
                className="w-full text-xs pl-7 pr-2 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
              />
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2 top-2" />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-2.5 py-1.5 text-[11px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-neutral-950 font-medium transition-colors disabled:opacity-40 cursor-pointer shrink-0"
            >
              {isSearching ? '...' : 'Cari'}
            </button>
          </form>

          {/* Quick Actions (GPS & Sync with Weather) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleUseGeolocation}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 transition-colors cursor-pointer"
            >
              <Navigation className="w-3 h-3 text-neutral-400" />
              <span>Gunakan GPS</span>
            </button>

            {weatherCity && weatherCity.name !== selectedCity.name && (
              <button
                type="button"
                onClick={() => handleCitySelect(weatherCity)}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-black/8 dark:border-white/10 transition-colors cursor-pointer"
                title={`Samakan lokasi dengan widget cuaca (${weatherCity.name})`}
              >
                <CloudSun className="w-3 h-3 text-neutral-400" />
                <span className="truncate max-w-[130px]">Ikuti Cuaca ({weatherCity.name})</span>
              </button>
            )}
          </div>

          {/* Dynamic Search Results */}
          {searchResults.length > 0 && (
            <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto border-t border-b border-black/6 dark:border-white/8 py-1.5">
              <span className="text-[11px] text-neutral-400 font-medium">
                Hasil pencarian
              </span>
              {searchResults.map((c, i) => (
                <button
                  key={`${c.name}-${i}`}
                  type="button"
                  onClick={() => handleCitySelect(c)}
                  className="text-left text-xs py-1.5 px-2 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-neutral-800 dark:text-neutral-200 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="text-[10px] text-neutral-400 ml-2 shrink-0">{c.country}</span>
                </button>
              ))}
            </div>
          )}

          {/* Preset Popular Cities */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-400 font-medium">
              Kota populer
            </span>
            <div className="grid grid-cols-2 gap-1 max-h-28 overflow-y-auto">
              {PRESET_CITIES.map((c) => {
                const isSelected = selectedCity.name === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleCitySelect(c)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors flex items-center justify-between cursor-pointer truncate ${
                      isSelected
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950 font-semibold'
                        : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-black/6 dark:border-white/8 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    {isSelected && <Check className="w-3 h-3 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Next Prayer Summary — single clean hairline strip */}
      {prayerData && prayerData.nextPrayer && (
        <div className="flex items-baseline justify-between py-2.5 border-y border-black/6 dark:border-white/8">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Berikutnya: <strong className="font-semibold text-neutral-900 dark:text-white">{prayerData.nextPrayer.label}</strong>
            </span>
            <span className="text-sm font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">
              {prayerData.nextPrayer.time}
            </span>
          </div>
          {countdownString && (
            <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {countdownString} lagi
            </span>
          )}
        </div>
      )}

      {/* Prayer Times Grid — open clean columns */}
      {prayerData && (
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 pt-0.5">
          {prayerData.times.map((item) => {
            const isNext = prayerData.nextPrayer?.name === item.name;
            return (
              <div
                key={item.name}
                className={`flex flex-col items-center gap-0.5 py-1.5 px-1 rounded-lg text-center transition-colors ${
                  isNext
                    ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                <div className={isNext ? 'text-white dark:text-neutral-950' : 'text-neutral-400 dark:text-neutral-500'}>
                  {getPrayerIcon(item.name)}
                </div>
                <span className={`text-[10px] font-medium ${isNext ? 'text-white dark:text-neutral-950' : 'text-neutral-500 dark:text-neutral-400'}`}>
                  {item.label}
                </span>
                <span className="text-[11px] font-mono font-semibold tabular-nums">{item.time}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-black/6 dark:border-white/8">
        <span className="flex items-center gap-1">
          <Compass className="w-3 h-3" />
          Kemenag RI
        </span>
        <span className="tabular-nums">{tzLabel || 'Lokal'}</span>
      </div>
    </div>
  );
};
