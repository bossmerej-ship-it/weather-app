import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock3, Droplets, Snowflake } from 'lucide-react';
import { curveLevels, monotonePath } from '../lib/curve';
import { signed, temperatureColor } from '../lib/details';
import { forecastDayLabel, forecastHourStart, formatForecastTime, precipitationChance, precipitationType, upcomingHours } from '../lib/forecast';
import { temperature, weatherIconKind } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import './HourlyForecast.css';

const HOURS = 24;

function TemperatureCurve({ points }) {
  const gradientId = useId();
  const fillId = useId();
  const count = points.length;
  const levels = curveLevels(points.map((point) => point.degrees));
  const coordinates = points.map((_, index) => ({ x: index * 100 + 50, y: levels[index] }));
  const line = monotonePath(coordinates);
  const area = `${line} L${(count - 1) * 100 + 50} 100 L50 100 Z`;

  return <div className="temperature-curve" aria-hidden="true">
    <svg viewBox={`0 0 ${count * 100} 100`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={count * 100} y2="0">
          {points.map((point, index) => <stop key={point.time_epoch} offset={(index + .5) / count} stopColor={temperatureColor(point.temp_c)} />)}
        </linearGradient>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${fillId})`} />
      <path d={line} fill="none" stroke={`url(#${gradientId})`} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
    {points.map((point, index) => <span key={point.time_epoch} className="curve-point"
      style={{ left: `${(index + .5) / count * 100}%`, top: `${levels[index]}%`, '--point-color': temperatureColor(point.temp_c) }}>
      <b>{signed(point.degrees)}°</b>
    </span>)}
  </div>;
}

function useScrollEdges(itemCount) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const update = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const max = element.scrollWidth - element.clientWidth;
    setEdges({ start: element.scrollLeft <= 2, end: element.scrollLeft >= max - 2 });
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = window.ResizeObserver ? new ResizeObserver(update) : null;
    observer?.observe(element);
    return () => {
      element.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [update, itemCount]);
  return [ref, edges];
}

export function HourlyForecast({ weather, unit, motion }) {
  const hours = upcomingHours(weather, HOURS);
  const [scroller, edges] = useScrollEdges(hours.length);
  if (!hours.length) return null;

  const currentHour = forecastHourStart(weather);
  const points = hours.map((hour) => ({ ...hour, timeLabel: formatForecastTime(hour), degrees: temperature(hour.temp_c, unit) }));
  const scroll = (direction) => {
    const element = scroller.current;
    element?.scrollBy({ left: direction * element.clientWidth * .75, behavior: motion ? 'smooth' : 'auto' });
  };

  return <section className="card hourly-card" aria-labelledby="hourly-title">
    <div className="card-header">
      <h2 id="hourly-title" className="card-title"><Clock3 size={15} aria-hidden="true" />Почасовой прогноз</h2>
      <div className="hourly-nav" data-hidden={edges.start && edges.end}>
        <button type="button" onClick={() => scroll(-1)} disabled={edges.start} aria-label="Предыдущие часы"><ChevronLeft size={18} aria-hidden="true" /></button>
        <button type="button" onClick={() => scroll(1)} disabled={edges.end} aria-label="Следующие часы"><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
    </div>
    <div className="hourly-scroll" ref={scroller} tabIndex={0} role="region" aria-label="Почасовой прогноз, прокручивается по горизонтали"
      data-fade-start={!edges.start} data-fade-end={!edges.end}>
      <div className="hourly-track" style={{ '--hour-count': points.length }}>
        <div className="hourly-row hourly-times">{points.map((hour) => {
          const isCurrent = hour.time_epoch === currentHour;
          const newDay = !isCurrent && hour.timeLabel === '00:00';
          return <div key={hour.time_epoch} className="hourly-cell" data-current={isCurrent || undefined} data-new-day={newDay || undefined}>
            <span className="hour-label" aria-current={isCurrent ? 'time' : undefined}>
              {isCurrent ? 'Сейчас' : newDay ? forecastDayLabel(hour.time.slice(0, 10), weather) : hour.timeLabel}
            </span>
            <WeatherIcon kind={weatherIconKind(hour.condition.code, hour.is_day)} size={30} />
          </div>;
        })}</div>
        <TemperatureCurve points={points} />
        <div className="hourly-row hourly-precip">{points.map((hour) => {
          const chance = precipitationChance(hour);
          const snow = precipitationType(hour) === 'snow';
          const Icon = snow ? Snowflake : Droplets;
          return <div key={hour.time_epoch} className="hourly-cell" data-level={chance === null ? 'none' : chance >= 50 ? 'high' : chance >= 20 ? 'some' : 'low'}
            title={chance === null ? 'Вероятность осадков недоступна' : `${snow ? 'Снег' : 'Дождь'}: ${chance}%`}>
            {chance !== null && <Icon size={12} aria-hidden="true" />}<span>{chance === null ? '—' : `${chance}%`}</span>
          </div>;
        })}</div>
        <span className="hourly-now" aria-hidden="true" style={{ '--current-index': Math.max(0, points.findIndex((hour) => hour.time_epoch === currentHour)) }} data-visible={points.some((hour) => hour.time_epoch === currentHour)} />
      </div>
    </div>
    <table className="sr-only">
      <caption>Почасовой прогноз</caption>
      <thead><tr><th>Время</th><th>Температура, °{unit.toUpperCase()}</th><th>Погода</th><th>Вероятность осадков</th></tr></thead>
      <tbody>{points.map((hour) => {
        const chance = precipitationChance(hour);
        return <tr key={hour.time_epoch}>
          <th>{hour.timeLabel}</th><td>{hour.degrees}</td><td>{hour.condition.text}</td>
          <td>{chance === null ? 'Нет данных' : `${precipitationType(hour) === 'snow' ? 'Снег' : 'Дождь'}: ${chance}%`}</td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}
