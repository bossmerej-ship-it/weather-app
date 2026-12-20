import { CloudRain, Droplets, Eye, Gauge, Snowflake, Sun, Sunrise, Sunset, Thermometer, Wind } from 'lucide-react';
import {
  durationLabel, feelsLikeNote, formatNumber, metersPerSecond, moonPhase, precipitationSummary, pressureLevel,
  signed, sunCountdown, uvLevel, visibilityLevel, windStrength,
} from '../lib/details';
import { dailyData, todaySun } from '../lib/forecast';
import { pressureInMm, temperature, windDirection } from '../lib/weather';
import './DetailTiles.css';

const FROM = { С: 'севера', СВ: 'северо-востока', В: 'востока', ЮВ: 'юго-востока', Ю: 'юга', ЮЗ: 'юго-запада', З: 'запада', СЗ: 'северо-запада' };

function Tile({ id, title, icon: Icon, className = '', children }) {
  return <section className={`card tile ${className}`} aria-labelledby={id}>
    <h3 id={id} className="card-title"><Icon size={15} aria-hidden="true" />{title}</h3>
    {children}
  </section>;
}

/** Join the available parts and start the result with a capital letter. */
function sentence(parts, separator, ending = '') {
  const text = parts.filter(Boolean).join(separator);
  return text ? text.charAt(0).toUpperCase() + text.slice(1) + ending : '';
}

function today(weather) {
  const date = weather.location?.localtime?.slice(0, 10);
  return dailyData(weather).find((day) => day.date === date) ?? null;
}

export function WindTile({ current }) {
  const speed = metersPerSecond(current.wind_kph);
  const gust = metersPerSecond(current.gust_kph);
  const bearing = current.wind_degree;
  const degrees = Number.isFinite(bearing) && bearing >= 0 && bearing <= 360 ? bearing : null;
  return <Tile id="wind-title" title="Ветер" icon={Wind} className="tile-wind">
    <div className="wind-layout">
      <div className="wind-copy">
        <p className="tile-value">{speed}<small>м/с</small></p>
        <p className="tile-label">{windStrength(current.wind_kph)}</p>
      </div>
      {degrees !== null && <div className="compass" aria-hidden="true">
        <span className="compass-n">С</span><span className="compass-e">В</span><span className="compass-s">Ю</span><span className="compass-w">З</span>
        {/* The arrow points where the wind blows to: opposite the reported "from" bearing. */}
        <svg viewBox="0 0 100 100" style={{ transform: `rotate(${degrees + 180}deg)` }}>
          <path d="M50 80 V24" />
          <path d="M41 33 L50 20 L59 33" />
          <circle cx="50" cy="80" r="4.5" />
        </svg>
      </div>}
      <ul className="tile-facts">
        {gust !== null && gust > speed && <li>Порывы до <b>{gust}&nbsp;м/с</b></li>}
        <li>{degrees === null ? 'Направление неизвестно' : <>Дует с {FROM[windDirection(degrees)]} <b>{Math.round(degrees)}°</b></>}</li>
      </ul>
    </div>
  </Tile>;
}

function MoonIcon({ fraction, waxing }) {
  const r = 11;
  const lit = Math.max(0, Math.min(1, fraction));
  const rx = Math.abs(1 - 2 * lit) * r;
  // Light the right side while waxing and the left while waning (northern-hemisphere view).
  const outer = waxing ? `M12 1 A${r} ${r} 0 0 1 12 23` : `M12 1 A${r} ${r} 0 0 0 12 23`;
  const sweep = waxing ? (lit < .5 ? 0 : 1) : (lit < .5 ? 1 : 0);
  return <svg className="moon-icon" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <circle cx="12" cy="12" r={r} className="moon-dark" />
    {lit >= .99 ? <circle cx="12" cy="12" r={r} className="moon-lit" /> :
      lit > .01 && <path className="moon-lit" d={`${outer} A${rx.toFixed(2)} ${r} 0 0 ${sweep} 12 1 Z`} />}
  </svg>;
}

function SunArc({ progress }) {
  const angle = Math.PI * (1 - progress);
  const x = 100 + 84 * Math.cos(angle);
  const y = 92 - 76 * Math.sin(angle);
  return <svg className="sun-arc" viewBox="0 0 200 100" aria-hidden="true">
    <defs>
      <linearGradient id="sun-arc-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--weather-sun)" stopOpacity=".28" />
        <stop offset="1" stopColor="var(--weather-sun)" stopOpacity="0" />
      </linearGradient>
      <clipPath id="sun-arc-progress"><rect x="0" y="0" width={x} height="100" /></clipPath>
    </defs>
    <path className="sun-arc-track" d="M16 92 A84 76 0 0 1 184 92" />
    <path d="M16 92 A84 76 0 0 1 184 92 Z" fill="url(#sun-arc-fill)" clipPath="url(#sun-arc-progress)" />
    <path className="sun-arc-done" d="M16 92 A84 76 0 0 1 184 92" clipPath="url(#sun-arc-progress)" />
    <line className="sun-arc-horizon" x1="4" y1="92" x2="196" y2="92" />
    {progress > 0 && progress < 1 && <circle className="sun-arc-glow" cx={x} cy={y} r="11" />}
    <circle className="sun-arc-sun" cx={x} cy={y} r="6" />
  </svg>;
}

export function SunTile({ weather }) {
  const sun = todaySun(weather);
  const moon = moonPhase(today(weather)?.astro);
  if (!sun && !moon) return null;
  const countdown = sunCountdown(sun);
  return <Tile id="sun-title" title="Солнце и луна" icon={Sun} className="tile-sun">
    {sun?.progress !== undefined && <SunArc progress={sun.progress} />}
    <div className="sun-times">
      {sun?.sunrise && <p><Sunrise size={17} aria-hidden="true" /><span>Восход<strong>{sun.sunrise}</strong></span></p>}
      {sun?.sunset && <p><Sunset size={17} aria-hidden="true" /><span>Закат<strong>{sun.sunset}</strong></span></p>}
    </div>
    {(countdown || sun?.daylightMinutes !== undefined) && <p className="sun-summary">
      {countdown && <span>{countdown}</span>}
      {sun?.daylightMinutes !== undefined && <span>День {durationLabel(sun.daylightMinutes)}</span>}
    </p>}
    {moon && <p className="moon-row">
      <MoonIcon fraction={moon.fraction} waxing={moon.waxing} />
      <span>{moon.label}</span>
      {moon.illumination !== null && <small><span className="sr-only">Освещённость </span>{moon.illumination}%</small>}
    </p>}
  </Tile>;
}

export function FeelsLikeTile({ current, unit }) {
  return <Tile id="feels-title" title="Ощущается" icon={Thermometer}>
    <p className="tile-value">{signed(temperature(current.feelslike_c, unit))}°</p>
    <p className="tile-note">{feelsLikeNote(current)}</p>
  </Tile>;
}

export function HumidityTile({ current, unit }) {
  const dew = current.dewpoint_c;
  return <Tile id="humidity-title" title="Влажность" icon={Droplets}>
    <p className="tile-value">{current.humidity}<small>%</small></p>
    <div className="meter" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, current.humidity))}%` }} /></div>
    {Number.isFinite(dew) && <p className="tile-note">Точка росы {signed(temperature(dew, unit))}°</p>}
  </Tile>;
}

export function PrecipitationTile({ weather }) {
  const summary = precipitationSummary(today(weather));
  const now = weather.current.precip_mm;
  if (!summary && !Number.isFinite(now)) return null;
  const snow = summary?.kind === 'snow';
  const Icon = snow ? Snowflake : CloudRain;
  const total = summary?.totalMm ?? null;
  const note = sentence([
    total !== null && (total > 0 ? `за сутки ${formatNumber(total)}\u00a0мм` : 'за сутки без осадков'),
    summary?.snowCm && `снега до ${formatNumber(summary.snowCm)}\u00a0см`,
  ], ', ', '.');
  return <Tile id="precip-title" title="Осадки" icon={Icon}>
    {summary?.chance !== null && summary?.chance !== undefined
      ? <>
        <p className="tile-value">{summary.chance}<small>%</small></p>
        <p className="tile-label">{snow ? 'Вероятность снега' : 'Вероятность дождя'} сегодня</p>
      </>
      : <>
        <p className="tile-value">{formatNumber(now)}<small>мм</small></p>
        <p className="tile-label">За последний час</p>
      </>}
    {note && <p className="tile-note">{note}</p>}
  </Tile>;
}

export function UvTile({ current }) {
  const level = uvLevel(current.uv);
  if (!level) return null;
  return <Tile id="uv-title" title="УФ-индекс" icon={Sun}>
    <p className="tile-value">{level.value}<small>{level.label}</small></p>
    <div className="uv-scale" aria-hidden="true"><i style={{ left: `${Math.min(100, level.value / 11 * 100)}%` }} /></div>
    <p className="tile-note">{current.is_day === 0 ? 'Ночью солнце не обжигает.' : level.advice}</p>
  </Tile>;
}

export function PressureTile({ current }) {
  const mm = pressureInMm(current.pressure_mb);
  const share = Math.max(0, Math.min(1, (mm - 720) / 70));
  const angle = Math.PI * (1 - share);
  return <Tile id="pressure-title" title="Давление" icon={Gauge}>
    <p className="tile-value">{mm}<small>мм рт. ст.</small></p>
    <svg className="pressure-gauge" viewBox="0 0 120 44" aria-hidden="true">
      <path d="M12 40 A48 34 0 0 1 108 40" />
      <circle cx={60 + 48 * Math.cos(angle)} cy={40 - 34 * Math.sin(angle)} r="4.5" />
    </svg>
    <p className="tile-note">{pressureLevel(mm)} · {Math.round(current.pressure_mb)}&nbsp;гПа</p>
  </Tile>;
}

export function VisibilityTile({ current }) {
  const note = visibilityLevel(current.vis_km);
  if (!note) return null;
  return <Tile id="visibility-title" title="Видимость" icon={Eye}>
    <p className="tile-value">{formatNumber(current.vis_km)}<small>км</small></p>
    <p className="tile-note">{note}</p>
  </Tile>;
}
