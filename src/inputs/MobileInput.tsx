"use client";

import { forwardRef, useId, type HTMLAttributes, type ReactNode } from "react";
import { validateMobile } from "../validators/mobile.js";
import { FormattedInput, type BharatInputProps, type InputSpec } from "./FormattedInput.js";

export interface MobileInputProps extends BharatInputProps {
  /** Text shown before the input. Defaults to "+91". Pass false to hide it. */
  prefix?: ReactNode | false;
  /** Props for the prefix <span> (className, style, ...). */
  prefixProps?: HTMLAttributes<HTMLSpanElement>;
}

/** Keeps digits only, drops a pasted +91/91/0 prefix and caps at 10 digits. */
export function sanitizeMobileInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if ((raw.trimStart().startsWith("+") || digits.length > 10) && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

const MOBILE_SPEC: InputSpec = {
  sanitize: sanitizeMobileInput,
  format: (v) => (v.length > 5 ? `${v.slice(0, 5)} ${v.slice(5)}` : v),
  validate: validateMobile,
  completeLength: 10,
};

/** Indian mobile number input. Displays "98765 43210"; onChange receives "9876543210". */
export const MobileInput = forwardRef<HTMLInputElement, MobileInputProps>(function MobileInput(
  { prefix = "+91", prefixProps, ...props },
  ref,
) {
  const prefixId = `${useId()}prefix`;
  const showPrefix = prefix !== false && prefix !== null && prefix !== undefined;
  const describedBy = [showPrefix ? prefixId : undefined, props["aria-describedby"]].filter(Boolean).join(" ");
  return (
    <>
      {showPrefix && (
        <span id={prefixId} data-bharat-prefix="" {...prefixProps}>
          {prefix}
        </span>
      )}
      <FormattedInput
        ref={ref}
        spec={MOBILE_SPEC}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        {...props}
        aria-describedby={describedBy || undefined}
      />
    </>
  );
});
