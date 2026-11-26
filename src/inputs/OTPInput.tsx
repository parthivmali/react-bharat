"use client";

import {
  forwardRef,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from "react";
import { mergeRefs } from "./FormattedInput.js";

export interface OTPInputProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "onPaste"> {
  /** Number of boxes. Default 6. */
  length?: number;
  /** Controlled code. */
  value?: string;
  /** Initial code when uncontrolled. */
  defaultValue?: string;
  /** Called with the code whenever it changes. */
  onChange?: (code: string) => void;
  /** Called once all boxes are filled. */
  onComplete?: (code: string) => void;
  /** "numeric" (default) accepts digits; "alphanumeric" accepts A–Z and digits (uppercased). */
  type?: "numeric" | "alphanumeric";
  /** Render the boxes as password fields. */
  mask?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** When set, a hidden input with this name carries the code in native form submissions. */
  name?: string;
  /** Extra props for every box, or a function of the box index. */
  inputProps?: InputHTMLAttributes<HTMLInputElement> | ((index: number) => InputHTMLAttributes<HTMLInputElement>);
}

/**
 * One-time code input with one box per character. Auto-advances, Backspace moves back,
 * pasting (or SMS autofill of) the full code fills every box. Ref points to the first box.
 */
export const OTPInput = forwardRef<HTMLInputElement, OTPInputProps>(function OTPInput(
  {
    length = 6,
    value,
    defaultValue,
    onChange,
    onComplete,
    type = "numeric",
    mask = false,
    disabled,
    autoFocus,
    name,
    inputProps,
    ...groupProps
  },
  ref,
) {
  const filter = (raw: string): string =>
    type === "numeric" ? raw.replace(/\D/g, "") : raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const [inner, setInner] = useState(() => filter(defaultValue ?? "").slice(0, length));
  const code = value !== undefined ? filter(value).slice(0, length) : inner;
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  // Latest code, updated as soon as it changes, so focus handlers that run before
  // React re-renders (auto-advance) see the new value.
  const codeRef = useRef(code);
  codeRef.current = code;

  const focusBox = (index: number): void => {
    const box = boxes.current[Math.max(0, Math.min(index, length - 1))];
    box?.focus();
    box?.select();
  };

  const commit = (next: string): void => {
    const clipped = next.slice(0, length);
    if (clipped === code) return;
    codeRef.current = clipped;
    if (value === undefined) setInner(clipped);
    onChange?.(clipped);
    if (clipped.length === length) onComplete?.(clipped);
  };

  /** Writes `chars` starting at box `index` and moves focus after them. */
  const fill = (index: number, chars: string): void => {
    const start = Math.min(index, code.length);
    commit(code.slice(0, start) + chars + code.slice(start + chars.length));
    focusBox(start + chars.length);
  };

  const handleChange = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const chars = filter(event.target.value);
    const previous = code.charAt(index);
    if (!chars) {
      commit(code.slice(0, index) + code.slice(index + 1));
      return;
    }
    // Typing into a filled box yields "old+new" or "new+old": keep only what was added.
    let added = chars;
    if (chars.length === 2 && previous) {
      if (chars.startsWith(previous)) added = chars.slice(1);
      else if (chars.endsWith(previous)) added = chars.slice(0, 1);
    }
    // A full-length value (e.g. SMS autofill) always fills from the first box.
    fill(added.length >= length ? 0 : index, added);
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "Backspace":
        if (!code.charAt(index) && index > 0) {
          event.preventDefault();
          commit(code.slice(0, index - 1) + code.slice(index));
          focusBox(index - 1);
        }
        break;
      case "ArrowLeft":
        event.preventDefault();
        focusBox(index - 1);
        break;
      case "ArrowRight":
        event.preventDefault();
        focusBox(Math.min(index + 1, code.length));
        break;
      case "Home":
        event.preventDefault();
        focusBox(0);
        break;
      case "End":
        event.preventDefault();
        focusBox(code.length);
        break;
    }
  };

  const handlePaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const chars = filter(event.clipboardData.getData("text"));
    if (chars) fill(chars.length >= length ? 0 : index, chars);
  };

  const handleFocus = (index: number) => (event: FocusEvent<HTMLInputElement>) => {
    // Boxes fill in order: focusing past the first empty box jumps back to it.
    const filled = codeRef.current.length;
    if (index > filled) focusBox(filled);
    else event.target.select();
  };

  const label = type === "numeric" ? "Digit" : "Character";

  return (
    <div role="group" aria-label="One-time code" {...groupProps}>
      {Array.from({ length }, (_, i) => {
        const extra = typeof inputProps === "function" ? inputProps(i) : inputProps;
        return (
          <input
            key={i}
            type={mask ? "password" : "text"}
            inputMode={type === "numeric" ? "numeric" : "text"}
            pattern={type === "numeric" ? "[0-9]*" : undefined}
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`${label} ${i + 1} of ${length}`}
            disabled={disabled}
            autoFocus={autoFocus && i === 0}
            {...extra}
            ref={mergeRefs(i === 0 ? ref : undefined, (el: HTMLInputElement | null) => {
              boxes.current[i] = el;
            })}
            value={code.charAt(i)}
            onChange={handleChange(i)}
            onKeyDown={handleKeyDown(i)}
            onPaste={handlePaste(i)}
            onFocus={handleFocus(i)}
          />
        );
      })}
      {name !== undefined && <input type="hidden" name={name} value={code} />}
    </div>
  );
});
