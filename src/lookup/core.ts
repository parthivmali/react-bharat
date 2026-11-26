export type Fetcher<T> = (key: string, signal: AbortSignal) => Promise<T | null>;

export interface LookupOptions<T> {
  /** Replaces the default network fetcher. Return null for "not found". */
  fetcher?: Fetcher<T>;
  /** Milliseconds before the request is aborted. Default 8000. */
  timeout?: number;
  /** Maximum cached keys (oldest evicted first). 0 disables the cache. Default 200. */
  cacheSize?: number;
}

export interface LookupCallOptions {
  signal?: AbortSignal;
}

/** A lookup function. Resolves to null when the key is not found. */
export interface Lookup<T> {
  (key: string, options?: LookupCallOptions): Promise<T | null>;
  /** Empties the in-memory cache. */
  clear(): void;
}

export class LookupError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "LookupError";
    this.status = status;
  }
}

/** Fetches JSON with the global fetch. Returns null on HTTP 404. */
export async function fetchJSON(url: string, signal: AbortSignal): Promise<unknown> {
  if (typeof fetch !== "function") throw new LookupError("fetch is not available in this environment");
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new LookupError(`Lookup failed with HTTP ${res.status}`, res.status);
  return res.json();
}

/** Wraps a fetcher with key normalization, validation, an in-memory cache, abort and timeout. */
export function createLookup<T>(
  normalize: (key: string) => string | null,
  defaultFetcher: Fetcher<T>,
  { fetcher = defaultFetcher, timeout = 8000, cacheSize = 200 }: LookupOptions<T> = {},
): Lookup<T> {
  const cache = new Map<string, T | null>();

  const lookup = async (rawKey: string, { signal }: LookupCallOptions = {}): Promise<T | null> => {
    const key = normalize(rawKey);
    if (!key) throw new LookupError(`Invalid lookup key "${rawKey}"`);
    if (cache.has(key)) return cache.get(key)!;
    if (signal?.aborted) throw abortError(signal);

    const controller = new AbortController();
    const onAbort = (): void => controller.abort(signal?.reason);
    signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(new LookupError(`Lookup timed out after ${timeout} ms`)), timeout);

    try {
      const result = await fetcher(key, controller.signal);
      if (controller.signal.aborted) throw abortError(controller.signal);
      if (cacheSize > 0) {
        if (cache.size >= cacheSize) cache.delete(cache.keys().next().value!);
        cache.set(key, result);
      }
      return result;
    } catch (err) {
      if (controller.signal.aborted) throw abortError(controller.signal);
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
  };

  return Object.assign(lookup, { clear: () => cache.clear() });
}

function abortError(signal: AbortSignal): unknown {
  const reason: unknown = signal.reason;
  if (reason instanceof Error) return reason;
  const err = new Error("The lookup was aborted");
  err.name = "AbortError";
  return err;
}
