import api from './api';

/**
 * Lightweight in-memory cache for reference data (dropdown lookups / options).
 *
 * Why: master pages and every form modal repeatedly fetch the same rarely-
 * changing reference data (companies, roles, departments, ...). On a single
 * worker dev server these requests serialise and make the UI feel slow. This
 * cache serves repeats instantly and, crucially, de-duplicates identical
 * requests that are in flight at the same time (so three selects opening at
 * once trigger one network call, not three).
 *
 * Only GETs for reference data go through here — never paginated lists,
 * searches or code previews, which must always hit the network.
 */
const store = new Map(); // key -> { expires, data }
const inflight = new Map(); // key -> Promise

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

function keyFor(path, params) {
  const qs = new URLSearchParams(
    Object.entries(params || {})
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => [k, String(v)])
      .sort(([a], [b]) => a.localeCompare(b))
  ).toString();
  return qs ? `${path}?${qs}` : path;
}

/**
 * GET a reference endpoint, returning the unwrapped `data.data` payload.
 * Cached for `ttl` ms; concurrent identical calls share one request.
 */
export function cachedGet(path, params = {}, ttl = DEFAULT_TTL) {
  const key = keyFor(path, params);
  const now = Date.now();

  const hit = store.get(key);
  if (hit && hit.expires > now) {
    return Promise.resolve(hit.data);
  }

  if (inflight.has(key)) {
    return inflight.get(key);
  }

  const promise = api
    .get(path, { params })
    .then((r) => {
      const data = r.data.data;
      store.set(key, { expires: Date.now() + ttl, data });
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise);
  return promise;
}

/**
 * Drop cached reference data. Called after any mutation so dropdowns reflect
 * fresh data. With no argument the whole cache is cleared (safe default — the
 * data is small and re-fetched lazily on next read).
 */
export function invalidateCache(prefix) {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
