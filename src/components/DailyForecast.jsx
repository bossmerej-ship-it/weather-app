import { CalendarDays, Droplets, Snowflake } from 'lucide-react';
import { signed, temperatureColor } from '../lib/details';
import { dailyData, forecastDayLabel, precipitationChance, precipitationType } from '../lib/forecast';
import { temperature, weatherIconKind } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';
import './DailyForecast.css';

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function DailyForecast({ weather, unit }) {
  const days = dailyData(weather);
  if (!days.length) return null;
  const low = Math.min(...days.map((day) => day.day.mintemp_c));
  const high = Math.max(...days.map((day) => day.day.maxtemp_c));
  const range = high - low;
  const position = (value) => range ? (value - low) / range * 100 : 50;
  const today = weather.location?.localtime?.slice(0, 10);
  const now = weather.current?.temp_c;

  return <section className="card daily-card" aria-labelledby="daily-title">
    <div className="card-header">
      <h2 id="daily-title" className="card-title"><CalendarDays size={15} aria-hidden="true" />Прогноз на {days.length === 1 ? 'день' : `${days.length} ${days.length < 5 ? 'дня' : 'дней'}`}</h2>
    </div>
    <ol className="daily-list">{days.map((day) => {
      const { mintemp_c, maxtemp_c, condition } = day.day;
      const chance = precipitationChance(day.day, true);
      const snow = precipitationType(day.day, true) === 'snow';
      const Icon = snow ? Snowflake : Droplets;
      const label = forecastDayLabel(day, weather);
      const start = position(mintemp_c);
      const end = position(maxtemp_c);
      const showNow = day.date === today && Number.isFinite(now) && now >= mintemp_c && now <= maxtemp_c;
      return <li className="daily-row" key={day.date}>
        <div className="daily-day">
          <strong>{label.charAt(0).toUpperCase() + label.slice(1)}</strong>
          <span><span className="daily-date">{shortDate.format(new Date(`${day.date}T12:00:00Z`)).replace('.', '')} · </span>{condition.text}</span>
        </div>
        <div className="daily-sky">
          <WeatherIcon kind={weatherIconKind(condition.code, 1)} size={30} />
          <span className="daily-chance" data-level={chance === null ? 'none' : chance >= 50 ? 'high' : chance >= 20 ? 'some' : 'low'}>
            {chance === null
              ? <><span aria-hidden="true">—</span><span className="sr-only">Нет данных об осадках</span></>
              : <><Icon size={12} aria-hidden="true" /><span className="sr-only">{snow ? 'Снег: ' : 'Дождь: '}</span>{chance}%</>}
          </span>
        </div>
        <span className="daily-low"><span className="sr-only">Минимум </span>{signed(temperature(mintemp_c, unit))}°</span>
        <div className="daily-bar" aria-hidden="true">
          <span style={{
            '--start': `${start}%`, '--end': `${100 - end}%`,
            '--from': temperatureColor(mintemp_c), '--to': temperatureColor(maxtemp_c),
          }} data-single={mintemp_c === maxtemp_c || undefined} />
          {showNow && <i style={{ '--now': `${position(now)}%` }} />}
        </div>
        <span className="daily-high"><span className="sr-only">Максимум </span>{signed(temperature(maxtemp_c, unit))}°</span>
      </li>;
    })}</ol>
  </section>;
}
