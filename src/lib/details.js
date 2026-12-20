import { precipitationChance, precipitationType } from './forecast.js';

const finite = Number.isFinite;
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });

/** Russian decimal comma, one decimal place at most: 2.5 -> "2,5". */
export function formatNumber(value) {
  return finite(value) ? numberFormat.format(value) : null;
}

/** A typographic minus for displayed temperatures: -13 -> "−13". */
export function signed(value) {
  if (!finite(value)) return '—';
  return value < 0 ? `\u2212${Math.abs(value)}` : String(value === 0 ? 0 : value);
}

const BEAUFORT = [
  [0.3, 'Штиль'], [1.6, 'Тихий ветер'], [3.4, 'Лёгкий ветер'], [5.5, 'Слабый ветер'],
  [8, 'Умеренный ветер'], [10.8, 'Свежий ветер'], [13.9, 'Сильный ветер'], [17.2, 'Крепкий ветер'],
  [20.8, 'Очень крепкий ветер'], [24.5, 'Шторм'], [28.5, 'Сильный шторм'], [32.7, 'Жестокий шторм'],
  [Infinity, 'Ураган'],
];

export function metersPerSecond(kph) {
  return finite(kph) && kph >= 0 ? Math.round(kph / 3.6) : null;
}

/** Beaufort description from the unrounded speed, so 5.4 m/s is still "слабый". */
export function windStrength(kph) {
  if (!finite(kph) || kph < 0) return null;
  const speed = kph / 3.6;
  return BEAUFORT.find(([limit]) => speed < limit)[1];
}

export function uvLevel(uv) {
  if (!finite(uv) || uv < 0) return null;
  const value = Math.round(uv);
  if (value <= 2) return { value, label: 'Низкий', advice: 'Защита от солнца не нужна.' };
  if (value <= 5) return { value, label: 'Умеренный', advice: 'Днём пригодятся очки и крем SPF 30.' };
  if (value <= 7) return { value, label: 'Высокий', advice: 'Нужен крем SPF 30+, в полдень лучше в тень.' };
  if (value <= 10) return { value, label: 'Очень высокий', advice: 'Избегайте солнца с 11 до 16 часов.' };
  return { value, label: 'Экстремальный', advice: 'Оставайтесь в тени и закрывайте кожу.' };
}

export function visibilityLevel(km) {
  if (!finite(km) || km < 0) return null;
  if (km >= 10) return 'Отличная видимость.';
  if (km >= 5) return 'Хорошая видимость.';
  if (km >= 2) return 'Лёгкая дымка или осадки.';
  if (km >= 1) return 'Плохая видимость.';
  return 'Туман, видимость очень плохая.';
}

export function pressureLevel(mmHg) {
  if (!finite(mmHg)) return null;
  if (mmHg < 750) return 'Ниже нормы';
  if (mmHg > 770) return 'Выше нормы';
  return 'Около нормы';
}

export function feelsLikeNote(current) {
  const actual = current?.temp_c;
  const feels = current?.feelslike_c;
  if (!finite(actual) || !finite(feels)) return null;
  const difference = feels - actual;
  if (Math.abs(difference) < 1.5) return 'Почти как на термометре.';
  if (difference < 0) {
    return metersPerSecond(current.wind_kph) >= 2 ? 'Из-за ветра кажется холоднее.' : 'Кажется холоднее, чем на термометре.';
  }
  return current.humidity >= 60 ? 'Из-за влажности кажется теплее.' : 'Кажется теплее, чем на термометре.';
}

const MOON_PHASES = {
  'New Moon': ['Новолуние', 0],
  'Waxing Crescent': ['Растущий серп', 0.25],
  'First Quarter': ['Первая четверть', 0.5],
  'Waxing Gibbous': ['Растущая луна', 0.75],
  'Full Moon': ['Полнолуние', 1],
  'Waning Gibbous': ['Убывающая луна', 0.75],
  'Last Quarter': ['Последняя четверть', 0.5],
  'Third Quarter': ['Последняя четверть', 0.5],
  'Waning Crescent': ['Убывающий серп', 0.25],
};

export function moonPhase(astro) {
  const phase = typeof astro?.moon_phase === 'string' ? astro.moon_phase.trim() : '';
  if (!Object.hasOwn(MOON_PHASES, phase)) return null;
  const [label, typical] = MOON_PHASES[phase];
  const reported = astro.moon_illumination === '' || astro.moon_illumination === null ? NaN : Number(astro.moon_illumination);
  const illumination = finite(reported) && reported >= 0 && reported <= 100 ? Math.round(reported) : null;
  return {
    label,
    illumination,
    fraction: illumination === null ? typical : illumination / 100,
    waxing: phase.startsWith('Waxing') || phase === 'First Quarter',
  };
}

const TEMPERATURE_STOPS = [
  [-30, [138, 140, 255]],
  [-15, [118, 182, 255]],
  [0, [120, 222, 240]],
  [10, [150, 230, 170]],
  [20, [255, 216, 110]],
  [30, [255, 150, 84]],
  [40, [255, 96, 96]],
];

/** A colour for a Celsius value, interpolated along a cold-to-hot scale. */
export function temperatureColor(celsius) {
  if (!finite(celsius)) return 'rgb(220 232 245)';
  const first = TEMPERATURE_STOPS[0];
  const last = TEMPERATURE_STOPS.at(-1);
  if (celsius <= first[0]) return `rgb(${first[1].join(' ')})`;
  if (celsius >= last[0]) return `rgb(${last[1].join(' ')})`;
  const upper = TEMPERATURE_STOPS.findIndex(([value]) => value >= celsius);
  const [fromValue, fromColor] = TEMPERATURE_STOPS[upper - 1];
  const [toValue, toColor] = TEMPERATURE_STOPS[upper];
  const ratio = (celsius - fromValue) / (toValue - fromValue);
  return `rgb(${fromColor.map((channel, index) => Math.round(channel + (toColor[index] - channel) * ratio)).join(' ')})`;
}

export function durationLabel(totalMinutes) {
  if (!finite(totalMinutes) || totalMinutes < 0) return null;
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (!hours) return `${minutes}\u00a0мин`;
  return minutes ? `${hours}\u00a0ч ${minutes}\u00a0мин` : `${hours}\u00a0ч`;
}

/** What happens next with the sun, using local minutes from todaySun(). */
export function sunCountdown(sun) {
  if (!sun || !finite(sun.localMinutes) || !finite(sun.sunriseMinutes) || !finite(sun.sunsetMinutes)) return null;
  if (sun.localMinutes < sun.sunriseMinutes) return `Восход через ${durationLabel(sun.sunriseMinutes - sun.localMinutes)}`;
  if (sun.localMinutes < sun.sunsetMinutes) return `Закат через ${durationLabel(sun.sunsetMinutes - sun.localMinutes)}`;
  return 'Солнце уже зашло';
}

/** Today's precipitation: the larger reported chance plus expected totals. */
export function precipitationSummary(day) {
  const record = day?.day;
  if (!record) return null;
  const chance = precipitationChance(record, true);
  const kind = precipitationType(record, true);
  const totalMm = finite(record.totalprecip_mm) && record.totalprecip_mm >= 0 ? record.totalprecip_mm : null;
  const snowCm = finite(record.totalsnow_cm) && record.totalsnow_cm > 0 ? record.totalsnow_cm : null;
  if (chance === null && totalMm === null) return null;
  return { chance, kind, totalMm, snowCm };
}
