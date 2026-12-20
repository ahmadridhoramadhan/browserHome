import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  CloudDrizzle,
  Snowflake,
  Wind,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Check,
} from 'lucide-react';
import { WeatherData } from '../../types';
import { CityOption, PRESET_CITIES, fetchWeather, searchCities } from '../../utils/weatherApi';
import { STORAGE_KEYS, loadFromStorage, saveToStorage, subscribeToStorage } from '../../utils/storage';

export const WeatherWidget: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<CityOption>(() => {
    return loadFromStorage<CityOption>(STORAGE_KEYS.WEATHER_CITY, PRESET_CITIES[0]);
  });

  useEffect(() => {
    const unsub = subscribeToStorage(STORAGE_KEYS.WEATHER_CITY, (newVal) => {
      if (newVal && typeof newVal === 'object' && 'name' in newVal) {
        setSelectedCity(newVal as CityOption);
      }
    });
    return unsub;
  }, []);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<CityOption[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const loadData = useCallback(async (city: CityOption) => {
    setLoading(true);
    try {
      const data = await fetchWeather(city);
      setWeather(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedCity);
  }, [selectedCity, loadData]);

  const handleCitySelect = (city: CityOption) => {
    setSelectedCity(city);
    saveToStorage(STORAGE_KEYS.WEATHER_CITY, city);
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
          name: 'Lokasi Saya',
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

  const renderWeatherIcon = (code: number, className = 'w-6 h-6') => {
    const cls = `${className} text-neutral-600 dark:text-neutral-300`;
    if (code === 0) return <Sun className={cls} />;
    if (code === 1 || code === 2) return <CloudSun className={cls} />;
    if (code === 3) return <Cloud className={cls} />;
    if (code === 45 || code === 48) return <CloudFog className={cls} />;
    if (code >= 51 && code <= 55) return <CloudDrizzle className={cls} />;
    if (code >= 61 && code <= 65) return <CloudRain className={cls} />;
    if (code >= 71 && code <= 77) return <Snowflake className={cls} />;
    if (code >= 95) return <CloudLightning className={cls} />;
    return <CloudSun className={cls} />;
  };

  return (
    <div className="flex flex-col gap-2.5 select-none text-xs">
      {/* City header with switcher */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowSearch(!showSearch)}
          className="flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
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
            <MapPin className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Muat ulang cuaca"
            aria-label="Muat ulang cuaca"
            onClick={() => loadData(selectedCity)}
            className="w-7 h-7 rounded-md flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* City Search/Picker Dropdown Panel */}
      {showSearch && (
        <div className="p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/80 border border-black/8 dark:border-white/10 flex flex-col gap-2">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama kota..."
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

          {/* Search Results if any */}
          {searchResults.length > 0 && (
            <div className="flex flex-col gap-0.5 max-h-24 overflow-y-auto border-b border-black/6 dark:border-white/8 pb-1.5">
              <span className="text-[11px] text-neutral-400 font-medium">Hasil pencarian</span>
              {searchResults.map((c, i) => (
                <button
                  key={`${c.name}-${i}`}
                  type="button"
                  onClick={() => handleCitySelect(c)}
                  className="text-left text-xs py-1 px-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 text-neutral-800 dark:text-neutral-200 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="truncate">{c.name}</span>
                  <span className="text-[10px] text-neutral-400 ml-2 shrink-0">{c.country}</span>
                </button>
              ))}
            </div>
          )}

          {/* Preset quick buttons */}
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-neutral-400 font-medium">Kota populer</span>
            <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
              {PRESET_CITIES.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleCitySelect(c)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer ${
                    selectedCity.name === c.name
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-neutral-950'
                      : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-black/6 dark:border-white/8 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  {selectedCity.name === c.name && <Check className="w-2.5 h-2.5" />}
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Temperature & Condition Display */}
      {weather && (
        <>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              {renderWeatherIcon(weather.weatherCode, 'w-9 h-9')}
              <div>
                <div className="flex items-baseline gap-0.5 tabular-nums">
                  <span className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white">
                    {weather.temp}°
                  </span>
                  <span className="text-xs font-medium text-neutral-400">C</span>
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {weather.condition}
                </div>
              </div>
            </div>

            {/* Humidity & Wind metrics */}
            <div className="flex flex-col gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
              <div className="flex items-center gap-1.5 justify-end">
                <Droplets className="w-3 h-3 text-neutral-400" />
                <span>{weather.humidity}%</span>
              </div>
              <div className="flex items-center gap-1.5 justify-end">
                <Wind className="w-3 h-3 text-neutral-400" />
                <span>{weather.windSpeed} km/j</span>
              </div>
            </div>
          </div>

          {/* 4-Day Daily Forecast Strip — clean unboxed columns */}
          {weather.daily && weather.daily.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-3 border-t border-black/6 dark:border-white/8">
              {weather.daily.map((d, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center gap-1 py-1 text-center"
                >
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {d.day}
                  </span>
                  {renderWeatherIcon(d.weatherCode, 'w-4 h-4')}
                  <span className="text-[11px] font-medium tabular-nums text-neutral-800 dark:text-neutral-100">
                    {d.tempMax}° <span className="text-neutral-400">{d.tempMin}°</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
