/**
 * Lightweight short-TTL in-memory read cache with promise deduplication
 * and prefix-based invalidation on writes. Eliminates redundant fetches
 * across rapid tab switches while keeping writes 100% consistent.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 25_000;

const cacheStore = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

export async function cachedRead<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const now = Date.now();
  const cached = cacheStore.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value as T;
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    return inflight as Promise<T>;
  }

  const promise = fetcher()
    .then((result) => {
      cacheStore.set(key, {
        value: result,
        expiresAt: Date.now() + ttlMs
      });
      return result;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
}

export function invalidateCacheKey(key: string): void {
  cacheStore.delete(key);
  inflightRequests.delete(key);
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
    }
  }
  for (const key of inflightRequests.keys()) {
    if (key.startsWith(prefix)) {
      inflightRequests.delete(key);
    }
  }
}

export function invalidateAllReadCaches(): void {
  cacheStore.clear();
  inflightRequests.clear();
}
