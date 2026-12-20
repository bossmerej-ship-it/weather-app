import { ChevronDown, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dailyData } from '../lib/forecast';
import { signed } from '../lib/details';
import { cityName, countryName, locationClock, temperature, weatherIconKind } from '../lib/weather';
import { WeatherIcon } from './WeatherIcon';

function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    function updateClock() {
      clearTimeout(timer);
      const time = new Date();
      setNow(time);
      timer = setTimeout(updateClock, 60_000 - time.getTime() % 60_000);
    }
    updateClock();
    document.addEventListener('visibilitychange', updateClock);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', updateClock);
    };
  }, []);
  return now;
}

export function CurrentWeather({ weather, unit, onChooseCity, loading, observation }) {
  const { current, location } = weather;
  const now = useMinuteClock();
  const clock = location.tz_id ? locationClock(location.tz_id, now) : null;
  const reading = temperature(current.temp_c, unit);
  const today = dailyData(weather).find((day) => day.date === location.localtime?.slice(0, 10));
  const scale = unit === 'c' ? 'Цельсия' : 'Фаренгейта';

  return <section className={'current-weather' + (loading ? ' current-updating' : '')} aria-labelledby="city-title" aria-busy={loading}>
    <p className="current-kicker">
      <span>{countryName(location.country)}</span>
      {clock && <><span aria-hidden="true">·</span><span>{clock.date}</span><span aria-hidden="true">·</span><time>{clock.time}</time></>}
    </p>
    <h1 id="city-title">
      <button className="city-trigger" type="button" onClick={onChooseCity} aria-haspopup="dialog" aria-label={cityName(location.name) + ' — выбрать другой город'}>
        <span>{cityName(location.name)}</span><ChevronDown size={26} strokeWidth={2.2} aria-hidden="true" />
      </button>
    </h1>
    <div className="current-data" key={location.name + ':' + location.lat + ':' + location.lon}>
      <div className="current-reading">
        <p className="current-temperature" aria-label={`Температура ${reading} по шкале ${scale}`}>
          {signed(reading)}<span aria-hidden="true">°</span>
        </p>
        <WeatherIcon kind={weatherIconKind(current.condition.code, current.is_day)} size={76} strokeWidth={1.6} className="current-icon" />
      </div>
      <p className="current-condition">{current.condition.text}</p>
      <p className="current-meta">
        <span>Ощущается как {signed(temperature(current.feelslike_c, unit))}°</span>
        {today && <>
          <span className="current-range"><span className="sr-only">Максимум сегодня </span><span aria-hidden="true">Макс. </span>{signed(temperature(today.day.maxtemp_c, unit))}°</span>
          <span className="current-range"><span className="sr-only">Минимум сегодня </span><span aria-hidden="true">Мин. </span>{signed(temperature(today.day.mintemp_c, unit))}°</span>
        </>}
      </p>
      {observation && <p className="current-observation"><Sparkles size={15} aria-hidden="true" />{observation}</p>}
    </div>
  </section>;
}
