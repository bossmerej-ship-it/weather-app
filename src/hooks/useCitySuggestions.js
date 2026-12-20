import { useEffect, useState } from 'react';
import { searchCities } from '../services/weather.js';

const idle = { query: '', results: [], loading: false };

/** Debounced WeatherAPI suggestions. A newer query aborts the previous request. */
export function useCitySuggestions(query, { apiKey, enabled = true, delay = 250, search = searchCities } = {}) {
  const [state, setState] = useState(idle);
  const normalized = typeof query === 'string' ? query.trim() : '';
  const active = enabled && normalized.length >= 2;

  useEffect(() => {
    if (!active) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((previous) => ({ ...previous, loading: true }));
      try {
        const results = await search(normalized, { apiKey, signal: controller.signal });
        if (!controller.signal.aborted) setState({ query: normalized, results, loading: false });
      } catch {
        // Suggestions are optional: the search form still submits the typed name.
        if (!controller.signal.aborted) setState({ query: normalized, results: [], loading: false });
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, normalized, apiKey, delay, search]);

  if (!active) return idle;
  // Keep the previous list on screen while the next query is pending, so it does not flicker.
  return state.query === normalized ? state : { query: normalized, results: state.results, loading: true };
}
