"use client";

import { forwardRef, useMemo, type ChangeEvent, type SelectHTMLAttributes } from "react";
import { STATES, type IndianState } from "../data/states.js";

export type StateValueType = "name" | "code" | "gstCode";

export interface StateSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "defaultValue" | "onChange" | "multiple"> {
  value?: string;
  defaultValue?: string;
  /** What each option's value holds. Default "name". */
  valueType?: StateValueType;
  /** Text of the empty first option. Default "Select state". Pass false for no empty option. */
  placeholder?: string | false;
  /** Restrict the list to states or union territories. Default "all". */
  include?: "all" | "states" | "uts";
  onChange?: (value: string, state: IndianState | null, event: ChangeEvent<HTMLSelectElement>) => void;
}

/** A native <select> of all Indian states and union territories. */
export const StateSelect = forwardRef<HTMLSelectElement, StateSelectProps>(function StateSelect(
  { valueType = "name", placeholder = "Select state", include = "all", onChange, ...props },
  ref,
) {
  const options = useMemo(
    () => STATES.filter((s) => include === "all" || (include === "states" ? s.type === "state" : s.type === "ut")),
    [include],
  );
  return (
    <select
      autoComplete="address-level1"
      {...props}
      ref={ref}
      onChange={(event) => {
        const v = event.target.value;
        onChange?.(v, options.find((s) => s[valueType] === v) ?? null, event);
      }}
    >
      {placeholder !== false && <option value="">{placeholder}</option>}
      {options.map((s) => (
        <option key={s.code} value={s[valueType]}>
          {s.name}
        </option>
      ))}
    </select>
  );
});
