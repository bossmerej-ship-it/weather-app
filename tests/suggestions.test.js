import test, { after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Own test process with a synthetic DOM; the search function is a stub, so no network is used.
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://nebo.test/', pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { act, cleanup, renderHook } = await import('@testing-library/react');
const { useCitySuggestions } = await import('../src/hooks/useCitySuggestions.js');

afterEach(() => cleanup());
after(() => dom.window.close());

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stubSearch() {
  const calls = [];
  const search = (query, { signal }) => new Promise((resolve, reject) => {
    calls.push({ query, signal, resolve, reject });
  });
  return { calls, search };
}

test('suggestions wait for typing to pause and only search the latest query', async () => {
  const { calls, search } = stubSearch();
  const { result, rerender } = renderHook(({ query }) => useCitySuggestions(query, { apiKey: 'k', delay: 20, search }), { initialProps: { query: 'Al' } });
  assert.equal(result.current.loading, true);
  rerender({ query: 'Alm' });
  rerender({ query: 'Almaty' });
  await act(() => wait(40));
  assert.deepEqual(calls.map((call) => call.query), ['Almaty']);
  await act(async () => calls[0].resolve([{ id: 1, name: 'Almaty', country: 'Kazakhstan', region: '', query: 'id:1' }]));
  assert.equal(result.current.loading, false);
  assert.deepEqual(result.current.results.map((city) => city.name), ['Almaty']);
});

test('a newer query aborts the pending request and its late answer is ignored', async () => {
  const { calls, search } = stubSearch();
  const { result, rerender } = renderHook(({ query }) => useCitySuggestions(query, { apiKey: 'k', delay: 5, search }), { initialProps: { query: 'Lon' } });
  await act(() => wait(15));
  rerender({ query: 'Tok' });
  assert.equal(calls[0].signal.aborted, true);
  await act(async () => calls[0].resolve([{ id: 2, name: 'London', country: 'UK', region: '', query: 'id:2' }]));
  assert.equal(result.current.query, 'Tok');
  assert.deepEqual(result.current.results, []);
  await act(() => wait(15));
  await act(async () => calls[1].resolve([{ id: 3, name: 'Tokyo', country: 'Japan', region: '', query: 'id:3' }]));
  assert.deepEqual(result.current.results.map((city) => city.name), ['Tokyo']);
});

test('short, disabled or failed searches show no suggestions and do not throw', async () => {
  const { calls, search } = stubSearch();
  const { result, rerender } = renderHook(({ query, enabled }) => useCitySuggestions(query, { apiKey: 'k', delay: 5, search, enabled }),
    { initialProps: { query: 'A', enabled: true } });
  await act(() => wait(15));
  assert.deepEqual(result.current, { query: '', results: [], loading: false });
  rerender({ query: 'Astana', enabled: false });
  await act(() => wait(15));
  assert.equal(calls.length, 0);
  rerender({ query: 'Astana', enabled: true });
  await act(() => wait(15));
  await act(async () => calls[0].reject(new Error('offline')));
  assert.deepEqual(result.current, { query: 'Astana', results: [], loading: false });
});
