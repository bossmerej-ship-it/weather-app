import test from 'node:test';
import assert from 'node:assert/strict';
import {
  durationLabel, feelsLikeNote, formatNumber, metersPerSecond, moonPhase, precipitationSummary, pressureLevel,
  signed, sunCountdown, temperatureColor, uvLevel, visibilityLevel, windStrength,
} from '../src/lib/details.js';
import { curveLevels, monotonePath } from '../src/lib/curve.js';
import { addRecentCity, validRecentCities } from '../src/hooks/usePreferences.js';
import { weatherIconKind } from '../src/lib/weather.js';

test('displayed temperatures use a typographic minus and never show negative zero', () => {
  assert.equal(signed(-13), '\u221213');
  assert.equal(signed(7), '7');
  assert.equal(signed(-0), '0');
  assert.equal(signed(NaN), '—');
  assert.equal(formatNumber(2.5), '2,5');
  assert.equal(formatNumber(10), '10');
  assert.equal(formatNumber(undefined), null);
});

test('wind uses m/s and the Beaufort description of the unrounded speed', () => {
  assert.equal(metersPerSecond(18), 5);
  assert.equal(metersPerSecond(-1), null);
  assert.equal(windStrength(0), 'Штиль');
  assert.equal(windStrength(5.4 * 3.6), 'Слабый ветер');
  assert.equal(windStrength(5.5 * 3.6), 'Умеренный ветер');
  assert.equal(windStrength(40 * 3.6), 'Ураган');
  assert.equal(windStrength(NaN), null);
});

test('UV, visibility and pressure levels follow the published bands', () => {
  assert.deepEqual([0, 2.4, 3, 6, 8, 11].map((uv) => uvLevel(uv).label), ['Низкий', 'Низкий', 'Умеренный', 'Высокий', 'Очень высокий', 'Экстремальный']);
  assert.equal(uvLevel(-1), null);
  assert.equal(visibilityLevel(10), 'Отличная видимость.');
  assert.equal(visibilityLevel(0.4), 'Туман, видимость очень плохая.');
  assert.equal(visibilityLevel(undefined), null);
  assert.equal(pressureLevel(745), 'Ниже нормы');
  assert.equal(pressureLevel(760), 'Около нормы');
  assert.equal(pressureLevel(775), 'Выше нормы');
});

test('feels-like notes explain wind chill and humid heat only when the difference matters', () => {
  assert.equal(feelsLikeNote({ temp_c: -13, feelslike_c: -21, wind_kph: 18 }), 'Из-за ветра кажется холоднее.');
  assert.equal(feelsLikeNote({ temp_c: 5, feelslike_c: 2, wind_kph: 3 }), 'Кажется холоднее, чем на термометре.');
  assert.equal(feelsLikeNote({ temp_c: 30, feelslike_c: 35, humidity: 80 }), 'Из-за влажности кажется теплее.');
  assert.equal(feelsLikeNote({ temp_c: 10, feelslike_c: 10.5 }), 'Почти как на термометре.');
  assert.equal(feelsLikeNote({ temp_c: 10 }), null);
});

test('moon phases are translated, illumination is validated and unknown phases are ignored', () => {
  assert.deepEqual(moonPhase({ moon_phase: 'Waxing Gibbous', moon_illumination: '92' }), { label: 'Растущая луна', illumination: 92, fraction: .92, waxing: true });
  assert.deepEqual(moonPhase({ moon_phase: 'Waning Crescent', moon_illumination: 140 }), { label: 'Убывающий серп', illumination: null, fraction: .25, waxing: false });
  assert.equal(moonPhase({ moon_phase: 'Last Quarter', moon_illumination: '' }).illumination, null);
  assert.equal(moonPhase({ moon_phase: 'constructor' }), null);
  assert.equal(moonPhase(undefined), null);
});

test('temperature colours run from icy blue to hot red and clamp outside the scale', () => {
  assert.equal(temperatureColor(-40), temperatureColor(-30));
  assert.equal(temperatureColor(60), 'rgb(255 96 96)');
  assert.equal(temperatureColor(0), 'rgb(120 222 240)');
  assert.match(temperatureColor(5), /^rgb\(\d+ \d+ \d+\)$/);
  assert.equal(temperatureColor(undefined), 'rgb(220 232 245)');
});

test('durations and sun countdowns read naturally and keep units with their numbers', () => {
  assert.equal(durationLabel(473), '7\u00a0ч 53\u00a0мин');
  assert.equal(durationLabel(60), '1\u00a0ч');
  assert.equal(durationLabel(15), '15\u00a0мин');
  assert.equal(durationLabel(-5), null);
  const sun = { sunriseMinutes: 8 * 60, sunsetMinutes: 16 * 60 };
  assert.equal(sunCountdown({ ...sun, localMinutes: 7 * 60 }), 'Восход через 1\u00a0ч');
  assert.equal(sunCountdown({ ...sun, localMinutes: 15 * 60 + 44 }), 'Закат через 16\u00a0мин');
  assert.equal(sunCountdown({ ...sun, localMinutes: 17 * 60 }), 'Солнце уже зашло');
  assert.equal(sunCountdown({ sunrise: '08:00' }), null);
});

test('precipitation summary keeps the larger reported channel and valid totals', () => {
  const day = { day: { daily_chance_of_rain: 10, daily_chance_of_snow: 78, totalprecip_mm: 1, totalsnow_cm: .7 } };
  assert.deepEqual(precipitationSummary(day), { chance: 78, kind: 'snow', totalMm: 1, snowCm: .7 });
  assert.deepEqual(precipitationSummary({ day: { totalprecip_mm: 0, totalsnow_cm: 0 } }), { chance: null, kind: null, totalMm: 0, snowCm: null });
  assert.equal(precipitationSummary({ day: {} }), null);
  assert.equal(precipitationSummary(null), null);
});

test('icons distinguish overcast skies and night variants', () => {
  assert.equal(weatherIconKind(1000, 1), 'clear');
  assert.equal(weatherIconKind(1000, 0), 'night');
  assert.equal(weatherIconKind(1003, 0), 'night-clouds');
  assert.equal(weatherIconKind(1009, 0), 'overcast');
  assert.equal(weatherIconKind(1219, 0), 'snow');
});

test('the temperature curve stays flat for equal values and never overshoots between hours', () => {
  assert.deepEqual(curveLevels([-13, -13, -13]), [59, 59, 59]);
  assert.deepEqual(curveLevels([0, 10]), [84, 34]);
  assert.deepEqual(curveLevels([1, NaN]), [59, null]);
  const points = [{ x: 0, y: 80 }, { x: 100, y: 20 }, { x: 200, y: 20 }, { x: 300, y: 60 }];
  const path = monotonePath(points);
  assert.match(path, /^M0 80 C/);
  const controlYs = [...path.matchAll(/C[\d.-]+ ([\d.-]+) [\d.-]+ ([\d.-]+)/g)].flatMap((match) => [Number(match[1]), Number(match[2])]);
  assert.ok(controlYs.every((y) => y >= 20 && y <= 80), 'Control points stay within the data range');
  assert.equal(monotonePath([{ x: 50, y: 40 }]), 'M50 40');
  assert.equal(monotonePath([]), '');
});

test('recent cities put the latest first, replace duplicates and ignore malformed storage', () => {
  const astana = { name: 'Astana', country: 'Kazakhstan', lat: 51.17, lon: 71.43 };
  const tokyo = { name: 'Tokyo', country: 'Japan', lat: 35.69, lon: 139.69 };
  let list = addRecentCity([], astana);
  list = addRecentCity(list, tokyo);
  list = addRecentCity(list, astana);
  assert.deepEqual(list.map((item) => item.name), ['Astana', 'Tokyo']);
  assert.equal(list[0].query, '51.17,71.43');
  assert.equal(addRecentCity(list, { name: 'Nowhere' }), list);
  assert.deepEqual(addRecentCity('broken', tokyo).map((item) => item.name), ['Tokyo']);
  for (let index = 0; index < 8; index += 1) list = addRecentCity(list, { ...tokyo, name: `City ${index}` });
  assert.equal(list.length, 5);
  assert.equal(validRecentCities(list), true);
  assert.equal(validRecentCities([{ name: 'A', country: 'B' }]), false);
  assert.equal(validRecentCities(null), false);
});
