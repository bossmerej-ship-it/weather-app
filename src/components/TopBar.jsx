import { useEffect, useState } from 'react';
import { LoaderCircle, LocateFixed, Search } from 'lucide-react';
import './TopBar.css';

function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
    <defs>
      <linearGradient id="brand-sun" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffe3a3" />
        <stop offset="1" stopColor="#ffb86b" />
      </linearGradient>
    </defs>
    <circle cx="19.5" cy="12.5" r="6.5" fill="url(#brand-sun)" />
    <path d="M8.6 26h14.6a5.2 5.2 0 0 0 .4-10.4 7.4 7.4 0 0 0-14 1.7A4.4 4.4 0 0 0 8.6 26Z" fill="#fff" fillOpacity=".92" />
  </svg>;
}

export function TopBar({ unit, setUnit, onSearch, onLocate, locating }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return <header className="topbar" data-scrolled={scrolled}>
    <div className="topbar-inner">
      <a href="/" className="brand" aria-label="NEBO — на главную"><BrandMark /><span>NEBO</span></a>
      <button type="button" className="topbar-search" onClick={onSearch} aria-haspopup="dialog" aria-keyshortcuts="/ Control+K">
        <Search size={18} aria-hidden="true" />
        <span className="topbar-search-label">Найти город</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <button type="button" className="topbar-icon" onClick={onLocate} disabled={locating}
        aria-label={locating ? 'Определяем местоположение' : 'Погода в моём местоположении'} title="Моё местоположение">
        {locating ? <LoaderCircle size={19} className="spin" aria-hidden="true" /> : <LocateFixed size={19} aria-hidden="true" />}
      </button>
      <div className="unit-switch" role="group" aria-label="Единицы температуры">
        {['c', 'f'].map((value) => <button key={value} type="button" onClick={() => setUnit(value)} aria-pressed={unit === value}
          aria-label={value === 'c' ? 'Градусы Цельсия' : 'Градусы Фаренгейта'}>°{value.toUpperCase()}</button>)}
      </div>
    </div>
  </header>;
}
