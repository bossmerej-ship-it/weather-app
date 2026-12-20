import { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowUpRight, LoaderCircle, Search } from 'lucide-react';
import { AtmosphereControls } from './components/AtmosphereControls';
import { CitySearchDialog } from './components/CitySearchDialog';
import { CurrentWeather } from './components/CurrentWeather';
import { DailyForecast } from './components/DailyForecast';
import {
  FeelsLikeTile, HumidityTile, PrecipitationTile, PressureTile, SunTile, UvTile, VisibilityTile, WindTile,
} from './components/DetailTiles';
import { HourlyForecast } from './components/HourlyForecast';
import { SceneBackground } from './components/SceneBackground';
import { TopBar } from './components/TopBar';
import { WeatherError } from './components/WeatherFeedback';
import { useGeolocation } from './hooks/useGeolocation';
import { usePreference, useRecentCities, validBoolean, validUnit } from './hooks/usePreferences';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useWeather } from './hooks/useWeather';
import { weatherObservation } from './lib/forecast';
import { cityName, getWeatherScene, temperature } from './lib/weather';
import './WeatherPalette.css';
import './App.css';

const THEME_COLORS = { clear: '#3d78ad', clouds: '#56718a', rain: '#2c4a61', snow: '#5f7d95', storm: '#23364a', fog: '#6f8594', night: '#0c1730' };

function DashboardSkeleton() {
  return <div className="dashboard" aria-hidden="true">
    {['hourly', 'daily', 'tile', 'tile', 'tile', 'tile', 'tile', 'tile'].map((kind, index) => <div key={index} className={`card skeleton skeleton-${kind}`} />)}
  </div>;
}

export default function App() {
  const { recent, remember, clear: clearRecent } = useRecentCities();
  const { weather, loading, error, load, retry, forecastUnavailable } = useWeather(recent[0]?.query ?? 'Astana');
  const geo = useGeolocation();
  const [unit, setUnit] = usePreference('unit', 'c', validUnit);
  const [paused, setPaused] = usePreference('paused', false, validBoolean);
  const [selected, setSelected] = useState('auto');
  const [searchOpen, setSearchOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const motion = !paused && !reducedMotion;
  const actualScene = weather ? getWeatherScene(weather.current.condition.code, weather.current.is_day) : 'clear';
  const scene = selected === 'auto' ? actualScene : selected;
  const isDay = selected === 'auto' ? weather?.current.is_day !== 0 : selected !== 'night';
  const feedback = geo.error || error;
  const intensity = selected === 'auto' ? Math.min(1, Math.max(.12, (weather?.current.precip_mm || 0) / 4)) : .45;
  const observation = weather ? weatherObservation(weather, unit) : null;

  async function loadAndClose(query) {
    const result = await load(query);
    if (result) {
      remember(result.location);
      setSearchOpen(false);
    }
    return result;
  }
  function search(query) { geo.cancel(); return loadAndClose(query); }
  function locate() { geo.locate(loadAndClose); }
  function closeSearch() {
    geo.cancel();
    setSearchOpen(false);
  }
  async function retryAndClose() {
    if (geo.error) { locate(); return; }
    const result = await retry();
    if (result) setSearchOpen(false);
  }

  useLayoutEffect(() => {
    // The browser can resolve the fragment before React mounts the forecast.
    if (window.location.hash === '#forecast' && window.scrollY === 0) {
      document.getElementById('forecast')?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, []);

  useEffect(() => {
    document.title = weather ? cityName(weather.location.name) + ' ' + temperature(weather.current.temp_c, unit) + '°' + unit.toUpperCase() + ' — NEBO' : 'NEBO — погода по часам и дням';
  }, [weather, unit]);

  useEffect(() => {
    const color = THEME_COLORS[isDay ? scene : 'night'] ?? THEME_COLORS.clear;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [scene, isDay]);

  useEffect(() => {
    // "/" or Ctrl/Cmd+K opens the city search, unless the user is typing somewhere.
    function shortcut(event) {
      const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
      const palette = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);
      if (palette || (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey)) {
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const current = weather?.current;
  return <div className={'weather-app' + (motion ? '' : ' app-motion-paused')} data-scene={scene} data-day={isDay}>
    <a className="skip-link" href="#forecast">Перейти к прогнозу</a>
    <SceneBackground scene={scene} motion={motion} intensity={intensity} isDay={isDay} />
    <TopBar unit={unit} setUnit={setUnit} onSearch={() => setSearchOpen(true)} onLocate={locate} locating={geo.locating} />
    <main id="weather-main" className="page">
      <section className="hero" aria-label="Погода сейчас">
        {weather ? <CurrentWeather weather={weather} unit={unit} loading={loading} observation={observation} onChooseCity={() => setSearchOpen(true)} /> :
          <div className="hero-empty">{loading ? <p className="hero-status" role="status"><LoaderCircle size={22} className="spin" aria-hidden="true" />Загружаем погоду…</p> : <>
            <h1 className="hero-empty-title">Погода в любом городе</h1>
            {!searchOpen && feedback && <WeatherError error={feedback} onRetry={retryAndClose} />}
            <button className="hero-empty-button" type="button" onClick={() => setSearchOpen(true)}><Search size={18} aria-hidden="true" />Выбрать город</button>
          </>}</div>}
        {weather && loading && <p className="hero-updating" role="status"><LoaderCircle size={14} className="spin" aria-hidden="true" />Обновляем погоду…</p>}
        {weather && feedback && !searchOpen && <WeatherError error={feedback} onRetry={retryAndClose} />}
      </section>

      <section id="forecast" className="forecast" aria-label="Прогноз и подробности" tabIndex={-1}>
        {!weather && loading && <DashboardSkeleton />}
        {weather && <div className="dashboard" aria-busy={loading}>
          {forecastUnavailable && <div className="card forecast-unavailable">
            <span role="status">Прогноз по часам и дням пока недоступен. Показана текущая погода.</span>
            <button onClick={retryAndClose} type="button" disabled={loading}>Повторить</button>
          </div>}
          <HourlyForecast weather={weather} unit={unit} motion={motion} />
          <DailyForecast weather={weather} unit={unit} />
          <WindTile current={current} />
          <SunTile weather={weather} />
          <FeelsLikeTile current={current} unit={unit} />
          <HumidityTile current={current} unit={unit} />
          <PrecipitationTile weather={weather} />
          <UvTile current={current} />
          <PressureTile current={current} />
          <VisibilityTile current={current} />
          <AtmosphereControls selected={selected} setSelected={setSelected} paused={paused} setPaused={setPaused} reducedMotion={reducedMotion} />
        </div>}
        {!weather && !loading && <div className="dashboard">
          <AtmosphereControls selected={selected} setSelected={setSelected} paused={paused} setPaused={setPaused} reducedMotion={reducedMotion} />
        </div>}
      </section>

      <footer className="site-footer">
        <span className="site-footer-brand">NEBO</span>
        <p>Данные <a href="https://www.weatherapi.com/" target="_blank" rel="noreferrer">WeatherAPI</a>. Время показано по часовому поясу города.</p>
        <a className="site-footer-link" href="https://github.com/bossmerej-ship-it/weather-app" target="_blank" rel="noreferrer">GitHub<ArrowUpRight size={14} aria-hidden="true" /></a>
      </footer>
    </main>
    <CitySearchDialog open={searchOpen} onClose={closeSearch} onSearch={search} onGeolocation={locate} loading={loading} locating={geo.locating}
      activeCity={weather?.location.name} feedback={feedback} onRetry={retryAndClose} recent={recent} onClearRecent={clearRecent} />
  </div>;
}
