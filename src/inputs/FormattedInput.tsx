"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type Ref,
} from "react";
import type { ValidationResult } from "../validators/common.js";

export interface InputSpec {
  /** Turns raw text into the value (uppercase, invalid characters removed, length capped). */
  sanitize: (raw: string) => string;
  /** Turns the value into what is displayed (e.g. adds spaces). Must only insert spaces. */
  format: (value: string) => string;
  validate: (value: string) => ValidationResult;
  /** Value length at which the input counts as complete (aria-invalid is only set from here). */
  completeLength: number;
}

export interface BharatInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "prefix"> {
  /** Controlled value (the normalized form, without display spaces). */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  /** Called with the normalized value, its validation result and the change event. */
  onChange?: (value: string, result: ValidationResult, event: ChangeEvent<HTMLInputElement>) => void;
}

// useLayoutEffect on the client, useEffect on the server (avoids the React 18 SSR warning).
// Only checks the type of `window`; it never reads it.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): (node: T | null) => void {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

/** Position in `formatted` just after the `count`-th non-space character. */
function caretFor(formatted: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (formatted.charAt(i) !== " " && ++seen === count) return i + 1;
  }
  return formatted.length;
}

export const FormattedInput = forwardRef<HTMLInputElement, BharatInputProps & { spec: InputSpec }>(
  function FormattedInput({ spec, value, defaultValue, onChange, ...rest }, ref) {
    const [inner, setInner] = useState(() => spec.sanitize(defaultValue ?? ""));
    const [, rerender] = useReducer((n: number) => n + 1, 0);
    const controlled = value !== undefined;
    const current = controlled ? spec.sanitize(value) : inner;
    const result = spec.validate(current);
    const nodeRef = useRef<HTMLInputElement | null>(null);
    const caret = useRef<number | null>(null);

    useIsomorphicLayoutEffect(() => {
      const node = nodeRef.current;
      if (caret.current !== null && node && node.ownerDocument.activeElement === node) {
        node.setSelectionRange(caret.current, caret.current);
      }
      caret.current = null;
    });

    const handleChange = useCallback(
      (event: ChangeEvent<HTMLInputElement>) => {
        const raw = event.target.value;
        const next = spec.sanitize(raw);
        const pos = event.target.selectionStart ?? raw.length;
        caret.current = caretFor(spec.format(next), spec.sanitize(raw.slice(0, pos)).length);
        if (!controlled) setInner(next);
        rerender();
        onChange?.(next, spec.validate(next), event);
      },
      [spec, controlled, onChange],
    );

    const showInvalid = current.length >= spec.completeLength && !result.valid;

    return (
      <input
        type="text"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={showInvalid || undefined}
        data-valid={result.valid ? "true" : "false"}
        {...rest}
        ref={mergeRefs(ref, nodeRef)}
        value={spec.format(current)}
        onChange={handleChange}
      />
    );
  },
);
