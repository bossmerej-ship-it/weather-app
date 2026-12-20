import { dailyData } from '../lib/forecast.js';

export class WeatherRequestError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'WeatherRequestError';
    this.code = code;
  }
}

export function mapWeatherError(code) {
  if (code === 1006) return new WeatherRequestError('not-found', 'Не нашли такой город. Проверьте название или введите его на английском.');
  if ([1002, 2006, 2008].includes(code)) return new WeatherRequestError('configuration', 'Сейчас погода недоступна. Попробуйте зайти немного позже.');
  if (code === 2007) return new WeatherRequestError('quota', 'Сервис погоды временно недоступен. Попробуйте позже.');
  if (code === 2009) return new WeatherRequestError('unavailable', 'Сервис погоды временно недоступен. Попробуйте позже.');
  return new WeatherRequestError('unavailable', 'Не удалось загрузить погоду. Проверьте подключение и попробуйте ещё раз.');
}

const hasText = (value) => typeof value === 'string' && value.trim().length > 0;

async function requestEndpoint(endpoint, query, { apiKey, signal, fetcher = fetch, parameters = {} } = {}) {
  const normalized = query.trim();
  if (!normalized) throw new WeatherRequestError('empty', 'Введите название города.');
  if (!apiKey || apiKey === 'your_weatherapi_key') throw mapWeatherError(1002);

  signal?.throwIfAborted();
  const params = new URLSearchParams({ key: apiKey, q: normalized, lang: 'ru', ...parameters });
  let response;
  let data;
  try {
    response = await fetcher(`https://api.weatherapi.com/v1/${endpoint}.json?${params}`, { signal });
    signal?.throwIfAborted();
    data = await response.json();
    signal?.throwIfAborted();
  } catch (error) {
    signal?.throwIfAborted();
    if (error?.name === 'AbortError') throw error;
    throw mapWeatherError();
  }
  if (!response.ok || data?.error) throw mapWeatherError(data?.error?.code);
  const { current, location } = data || {};
  if (!hasText(location?.name) || !hasText(location?.country) || !hasText(current?.condition?.text) ||
      ![current.temp_c, current.feelslike_c, current.humidity, current.wind_kph, current.pressure_mb, current.condition.code].every(Number.isFinite)) {
    throw mapWeatherError();
  }
  return data;
}

/** City suggestions for the search dialog. Each result loads by WeatherAPI's stable location id. */
export async function searchCities(query, { apiKey, signal, fetcher = fetch, limit = 6 } = {}) {
  const normalized = typeof query === 'string' ? query.trim() : '';
  if (normalized.length < 2) return [];
  if (!apiKey || apiKey === 'your_weatherapi_key') throw mapWeatherError(1002);

  signal?.throwIfAborted();
  const params = new URLSearchParams({ key: apiKey, q: normalized });
  let response;
  let data;
  try {
    response = await fetcher(`https://api.weatherapi.com/v1/search.json?${params}`, { signal });
    signal?.throwIfAborted();
    data = await response.json();
    signal?.throwIfAborted();
  } catch (error) {
    signal?.throwIfAborted();
    if (error?.name === 'AbortError') throw error;
    throw mapWeatherError();
  }
  if (!response.ok || !Array.isArray(data)) throw mapWeatherError(data?.error?.code);

  const seen = new Set();
  const results = [];
  for (const item of data) {
    if (!Number.isSafeInteger(item?.id) || item.id <= 0 || seen.has(item.id) || !hasText(item.name) || !hasText(item.country)) continue;
    seen.add(item.id);
    results.push({
      id: item.id,
      name: item.name.trim(),
      region: hasText(item.region) && item.region.trim() !== item.name.trim() ? item.region.trim() : '',
      country: item.country.trim(),
      query: `id:${item.id}`,
    });
    if (results.length >= limit) break;
  }
  return results;
}

/** Keep the original current-weather request available for recovery and existing consumers. */
export function requestWeather(query, options) {
  return requestEndpoint('current', query, options);
}

/** One forecast request supplies current conditions, hourly weather, daily ranges and astronomy. */
export async function requestDashboardWeather(query, options = {}) {
  try {
    const data = await requestEndpoint('forecast', query, {
      ...options, parameters: { days: '3', aqi: 'no', alerts: 'no' },
    });
    const days = dailyData(data);
    if (days.length) {
      return { weather: { ...data, forecast: { ...data.forecast, forecastday: days } }, forecastUnavailable: false };
    }
  } catch (error) {
    if (options.signal?.aborted || error.name === 'AbortError' || ['empty', 'configuration', 'not-found', 'quota'].includes(error.code)) throw error;
    // A plan restriction or failed forecast must not remove the existing current-weather capability.
  }
  options.signal?.throwIfAborted();
  const current = await requestWeather(query, options);
  const { forecast: _discardedForecast, ...weather } = current;
  return { weather, forecastUnavailable: true };
}
