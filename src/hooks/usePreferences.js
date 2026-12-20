import { useState } from 'react';

export function usePreference(key, fallback, validate) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`nebo:${key}`));
      return validate(saved) ? saved : fallback;
    } catch {
      return fallback;
    }
  });
  function update(next) {
    setValue(next);
    try {
      localStorage.setItem(`nebo:${key}`, JSON.stringify(next));
    } catch {
      // Private browsing and full storage must not interrupt weather controls.
    }
  }
  return [value, update];
}

export const validUnit = (value) => value === 'c' || value === 'f';
export const validBoolean = (value) => typeof value === 'boolean';

const shortText = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120;
export const RECENT_LIMIT = 5;
export const validRecentCities = (value) => Array.isArray(value) && value.length <= RECENT_LIMIT &&
  value.every((item) => shortText(item?.name) && shortText(item?.country) && shortText(item?.query));

/** Put the city first, drop an older entry for the same place and keep the list short. */
export function addRecentCity(list, location) {
  const { name, country, lat, lon } = location ?? {};
  if (!shortText(name) || !shortText(country) || !Number.isFinite(lat) || !Number.isFinite(lon)) return list;
  const entry = { name, country, query: `${lat},${lon}` };
  const others = (validRecentCities(list) ? list : []).filter((item) => !(item.name === name && item.country === country));
  return [entry, ...others].slice(0, RECENT_LIMIT);
}

export function useRecentCities() {
  const [recent, setRecent] = usePreference('recent', [], validRecentCities);
  return {
    recent,
    remember: (location) => setRecent(addRecentCity(recent, location)),
    clear: () => setRecent([]),
  };
}
