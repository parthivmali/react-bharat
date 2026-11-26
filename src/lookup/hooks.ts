"use client";

import { useEffect, useState } from "react";
import type { Lookup } from "./core.js";
import { normalizeIFSCKey, normalizePINKey } from "./keys.js";
import { createIFSCLookup, type IFSCLookupResult } from "./ifsc.js";
import { createPINLookup, type PINLookupResult } from "./pin.js";

export interface LookupState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

export interface UseLookupOptions<T> {
  /** A lookup from createPINLookup/createIFSCLookup (e.g. with your own fetcher). */
  lookup?: Lookup<T>;
}

const IDLE = { data: null, loading: false, error: null } as const;

// Shared default lookups, created on first use (never at import time).
let defaultPIN: Lookup<PINLookupResult> | undefined;
let defaultIFSC: Lookup<IFSCLookupResult> | undefined;

function useLookup<T>(key: string | null | undefined, normalize: (k: string) => string | null, getLookup: () => Lookup<T>): LookupState<T> {
  const [state, setState] = useState<LookupState<T>>(IDLE);
  const normalized = key ? normalize(key) : null;

  useEffect(() => {
    if (!normalized) {
      setState(IDLE);
      return;
    }
    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });
    getLookup()(normalized, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: null });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState({ data: null, loading: false, error: error instanceof Error ? error : new Error(String(error)) });
        }
      },
    );
    return () => controller.abort();
    // getLookup is intentionally not a dependency: it is recreated on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized]);

  return state;
}

/**
 * Looks up a PIN code once it is valid. Does nothing (and makes no request) until then.
 * Safe during server rendering: requests only start in an effect.
 */
export function usePINLookup(pin: string | null | undefined, options: UseLookupOptions<PINLookupResult> = {}): LookupState<PINLookupResult> {
  return useLookup(pin, normalizePINKey, () => options.lookup ?? (defaultPIN ??= createPINLookup()));
}

/**
 * Looks up an IFSC once it is valid. Does nothing (and makes no request) until then.
 * Safe during server rendering: requests only start in an effect.
 */
export function useIFSCLookup(ifsc: string | null | undefined, options: UseLookupOptions<IFSCLookupResult> = {}): LookupState<IFSCLookupResult> {
  return useLookup(ifsc, normalizeIFSCKey, () => options.lookup ?? (defaultIFSC ??= createIFSCLookup()));
}
