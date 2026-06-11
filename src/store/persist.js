import { get, set } from 'idb-keyval';

/**
 * Hydrate a Zustand store key from IndexedDB and persist on every write.
 * Writes are fire-and-forget: the in-memory store updates optimistically.
 */
export async function loadKey(key, fallback) {
  try {
    const val = await get(key);
    return val === undefined ? fallback : val;
  } catch {
    return fallback;
  }
}

export function saveKey(key, value) {
  set(key, value).catch((err) => {
    // eslint-disable-next-line no-console
    console.error(`PawSuite: failed to persist "${key}"`, err);
  });
}
