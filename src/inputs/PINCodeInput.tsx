"use client";

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ForwardedRef,
  type ReactElement,
  type RefAttributes,
} from "react";
import type { ValidationResult } from "../validators/common.js";
import { validatePIN } from "../validators/pin.js";
import { FormattedInput, type BharatInputProps, type InputSpec } from "./FormattedInput.js";

export interface PINCodeInputProps<R = unknown> extends BharatInputProps {
  /**
   * Called with a valid 6-digit PIN. For example `createPINLookup()` from "react-bharat/lookup".
   * The signal aborts when the PIN changes or the component unmounts.
   */
  lookup?: (pin: string, options: { signal: AbortSignal }) => Promise<R>;
  /** Fires with the lookup result once a valid PIN has been looked up. */
  onLookup?: (result: R) => void;
  /** Fires when the lookup fails (not when it is aborted). */
  onLookupError?: (error: unknown) => void;
}

const PIN_SPEC: InputSpec = {
  sanitize: (raw) => raw.replace(/\D/g, "").slice(0, 6),
  format: (v) => v,
  validate: validatePIN,
  completeLength: 6,
};

function PINCodeInputImpl<R>(
  { lookup, onLookup, onLookupError, value, defaultValue, onChange, ...props }: PINCodeInputProps<R>,
  ref: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const [local, setLocal] = useState(() => PIN_SPEC.sanitize(defaultValue ?? ""));
  const current = value !== undefined ? PIN_SPEC.sanitize(value) : local;
  const validPin = validatePIN(current).normalized;

  // Keep the latest callbacks without re-running the lookup when they change identity.
  const callbacks = useRef({ lookup, onLookup, onLookupError });
  callbacks.current = { lookup, onLookup, onLookupError };

  useEffect(() => {
    const run = callbacks.current.lookup;
    if (!validPin || !run) return;
    const controller = new AbortController();
    run(validPin, { signal: controller.signal }).then(
      (result) => {
        if (!controller.signal.aborted) callbacks.current.onLookup?.(result);
      },
      (error: unknown) => {
        if (!controller.signal.aborted) callbacks.current.onLookupError?.(error);
      },
    );
    return () => controller.abort();
  }, [validPin]);

  const handleChange = (next: string, result: ValidationResult, event: ChangeEvent<HTMLInputElement>): void => {
    if (value === undefined) setLocal(next);
    onChange?.(next, result, event);
  };

  return (
    <FormattedInput
      ref={ref}
      spec={PIN_SPEC}
      inputMode="numeric"
      autoComplete="postal-code"
      {...props}
      value={current}
      onChange={handleChange}
    />
  );
}

/** 6-digit PIN code input with an optional lookup (e.g. district and state). */
export const PINCodeInput = forwardRef(PINCodeInputImpl) as <R = unknown>(
  props: PINCodeInputProps<R> & RefAttributes<HTMLInputElement>,
) => ReactElement | null;
(PINCodeInput as { displayName?: string }).displayName = "PINCodeInput";
