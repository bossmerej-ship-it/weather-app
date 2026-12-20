import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Clock3, CornerDownLeft, LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useCitySuggestions } from '../hooks/useCitySuggestions';
import { cityName, countryName } from '../lib/weather';
import './CitySearchDialog.css';

const QUICK_CITIES = [
  { label: 'Астана', query: 'Astana', aliases: ['Astana', 'Астана', 'Nur-Sultan'] },
  { label: 'Алматы', query: 'Almaty', aliases: ['Almaty', 'Алматы'] },
  { label: 'Москва', query: 'Moscow', aliases: ['Moscow', 'Москва'] },
  { label: 'Стамбул', query: 'Istanbul', aliases: ['Istanbul', 'Стамбул'] },
  { label: 'Дубай', query: 'Dubai', aliases: ['Dubai', 'Дубай'] },
  { label: 'Лондон', query: 'London', aliases: ['London', 'Лондон'] },
  { label: 'Нью-Йорк', query: 'New York', aliases: ['New York', 'Нью-Йорк'] },
  { label: 'Токио', query: 'Tokyo', aliases: ['Tokyo', 'Токио'] },
];

function isBackdropEvent(event) {
  if (event.target !== event.currentTarget) return false;
  const bounds = event.currentTarget.getBoundingClientRect();
  return event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom;
}

/** Arrow keys move between the input and the result buttons. */
function moveFocus(event, list) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const items = [...(list?.querySelectorAll('button:not(:disabled)') ?? [])];
  if (!items.length) return;
  event.preventDefault();
  const index = items.indexOf(document.activeElement);
  const next = event.key === 'ArrowDown' ? Math.min(items.length - 1, index + 1) : index - 1;
  if (next < 0) event.currentTarget.closest('dialog')?.querySelector('input')?.focus();
  else items[next].focus();
}

export function CitySearchDialog({ open, onClose, onSearch, onGeolocation, loading, locating, activeCity, feedback, onRetry, recent = [], onClearRecent }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const results = useRef(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const hintId = useId();
  const validationId = useId();
  const [query, setQuery] = useState('');
  const [formError, setFormError] = useState('');
  const suggestions = useCitySuggestions(query, { apiKey: import.meta.env.VITE_WEATHER_API_KEY, enabled: open });
  const typing = query.trim().length >= 2;

  useLayoutEffect(() => {
    const surface = dialog.current;
    if (!surface || !open) return;
    const opener = document.activeElement;
    const position = { x: window.scrollX, y: window.scrollY };
    const previousOverflow = document.documentElement.style.overflow;
    const restoreScroll = () => {
      if (window.scrollX !== position.x || window.scrollY !== position.y) {
        window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
      }
    };

    document.documentElement.style.overflow = 'hidden';
    setFormError('');
    if (!surface.open) surface.showModal();
    input.current?.focus({ preventScroll: true });
    input.current?.select();
    restoreScroll();

    return () => {
      if (surface.open) surface.close();
      document.documentElement.style.overflow = previousOverflow;
      if (opener?.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
      restoreScroll();
    };
  }, [open]);

  function choose(cityQuery) {
    setFormError('');
    onSearch(cityQuery);
  }

  function submit(event) {
    event.preventDefault();
    const normalized = query.trim();
    if (!normalized) {
      setFormError('Введите название города.');
      input.current?.focus();
      return;
    }
    choose(normalized);
  }

  function backdropClick(event) {
    const shouldClose = pressedBackdrop.current && isBackdropEvent(event);
    pressedBackdrop.current = false;
    if (shouldClose) onClose();
  }

  return <dialog ref={dialog} className="city-dialog" aria-labelledby={titleId} aria-describedby={hintId}
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClose={() => { if (!dialog.current?.open) onClose(); }}
    onPointerDown={(event) => { pressedBackdrop.current = event.button === 0 && isBackdropEvent(event); }}
    onPointerCancel={() => { pressedBackdrop.current = false; }} onClick={backdropClick}>
    <h2 id={titleId} className="sr-only">Выбрать город</h2>
    <p id={hintId} className="sr-only">Начните вводить название города, выберите подсказку стрелками или используйте своё местоположение.</p>

    <form className="city-dialog-form" role="search" onSubmit={submit}>
      <label className="sr-only" htmlFor="city-dialog-query">Город или место</label>
      <div className="city-dialog-search" data-invalid={Boolean(formError)}>
        {loading ? <LoaderCircle size={20} className="spin" aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
        <input ref={input} id="city-dialog-query" type="search" autoComplete="off" spellCheck="false" maxLength={120} value={query}
          placeholder="Город, например Алматы" aria-invalid={Boolean(formError)} aria-describedby={formError ? validationId : undefined}
          aria-controls={typing ? 'city-dialog-results' : undefined}
          onKeyDown={(event) => moveFocus(event, results.current)}
          onChange={(event) => { setQuery(event.target.value); setFormError(''); }} />
        {query && <button type="button" className="city-dialog-clear" onClick={() => { setQuery(''); input.current?.focus(); }} aria-label="Очистить поле">
          <X size={16} aria-hidden="true" />
        </button>}
        <button type="button" className="city-dialog-close" onClick={onClose} aria-label="Закрыть поиск"><kbd aria-hidden="true">Esc</kbd><X size={18} aria-hidden="true" /></button>
      </div>
      {formError && <p className="city-dialog-validation" id={validationId} role="alert">{formError}</p>}
    </form>

    <div className="city-dialog-body" ref={results} onKeyDown={(event) => moveFocus(event, results.current)}>
      {typing ? <section aria-label="Подсказки">
        <ul className="city-results" id="city-dialog-results" aria-busy={suggestions.loading}>
          {suggestions.results.map((city) => <li key={city.id}>
            <button type="button" className="city-result" onClick={() => choose(city.query)}>
              <MapPin size={18} aria-hidden="true" />
              <span><strong>{cityName(city.name)}</strong><small>{[city.region, countryName(city.country)].filter(Boolean).join(', ')}</small></span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </li>)}
          <li>
            <button type="button" className="city-result city-result-raw" onClick={submit}>
              <Search size={18} aria-hidden="true" />
              <span><strong>Искать «{query.trim()}»</strong><small>{suggestions.loading ? 'Ищем подсказки…' : suggestions.results.length ? 'Или выберите город выше' : 'Подсказок нет, попробуйте по-английски'}</small></span>
              <CornerDownLeft size={16} aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section> : <>
        <button type="button" className="city-dialog-location" onClick={() => { setFormError(''); onGeolocation(); }} disabled={locating}>
          <span className="city-dialog-location-icon">{locating ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : <LocateFixed size={18} aria-hidden="true" />}</span>
          <span><strong>{locating ? 'Определяем местоположение…' : 'Моё местоположение'}</strong><small>Браузер спросит разрешение</small></span>
        </button>

        {recent.length > 0 && <section className="city-dialog-group" aria-labelledby="recent-cities-title">
          <div className="city-dialog-group-heading">
            <h3 id="recent-cities-title"><Clock3 size={13} aria-hidden="true" />Недавние</h3>
            {onClearRecent && <button type="button" onClick={onClearRecent}>Очистить</button>}
          </div>
          <ul className="city-chips">{recent.map((city) => <li key={city.query}>
            <button type="button" onClick={() => choose(city.query)} aria-current={city.name === activeCity ? 'location' : undefined}>
              {cityName(city.name)}<small>{countryName(city.country)}</small>
            </button>
          </li>)}</ul>
        </section>}

        <section className="city-dialog-group" aria-labelledby="popular-cities-title">
          <div className="city-dialog-group-heading"><h3 id="popular-cities-title"><MapPin size={13} aria-hidden="true" />Популярные</h3></div>
          <ul className="city-chips">{QUICK_CITIES.map(({ label, query: cityQuery, aliases }) => <li key={cityQuery}>
            <button type="button" onClick={() => { setQuery(''); choose(cityQuery); }} aria-current={aliases.includes(activeCity) ? 'location' : undefined}>{label}</button>
          </li>)}</ul>
        </section>
      </>}

      {(loading || locating) && <p className="city-dialog-pending" role="status">{locating ? 'Ожидаем местоположение.' : 'Загружаем погоду…'}</p>}
      {feedback && <div className="city-dialog-feedback" role="alert"><p>{feedback.message}</p>
        {onRetry && feedback.code !== 'not-found' && <button type="button" onClick={onRetry}>Попробовать снова</button>}
      </div>}
    </div>
  </dialog>;
}
