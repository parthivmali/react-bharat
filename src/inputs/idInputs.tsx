"use client";

import { forwardRef, type ForwardRefExoticComponent, type InputHTMLAttributes, type RefAttributes } from "react";
import { formatAadhaar, validateAadhaar } from "../validators/aadhaar.js";
import { validateGSTIN } from "../validators/gstin.js";
import { validateIFSC } from "../validators/ifsc.js";
import { validatePAN } from "../validators/pan.js";
import { formatVehicleNumber, validateVehicleNumber } from "../validators/vehicle.js";
import { validateVPA } from "../validators/vpa.js";
import { FormattedInput, type BharatInputProps, type InputSpec } from "./FormattedInput.js";

export type BharatInputComponent = ForwardRefExoticComponent<BharatInputProps & RefAttributes<HTMLInputElement>>;

function createInput(
  displayName: string,
  spec: InputSpec,
  defaults: Pick<InputHTMLAttributes<HTMLInputElement>, "inputMode" | "autoCapitalize"> = {},
): BharatInputComponent {
  const Component = forwardRef<HTMLInputElement, BharatInputProps>((props, ref) => (
    <FormattedInput ref={ref} spec={spec} {...defaults} {...props} />
  ));
  Component.displayName = displayName;
  return Component;
}

const alnum = (max: number) => (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, max);
const identity = (v: string): string => v;
const upper = { autoCapitalize: "characters" } as const;

export const PANInput = createInput(
  "PANInput",
  { sanitize: alnum(10), format: identity, validate: validatePAN, completeLength: 10 },
  upper,
);

export const GSTINInput = createInput(
  "GSTINInput",
  { sanitize: alnum(15), format: identity, validate: validateGSTIN, completeLength: 15 },
  upper,
);

export const IFSCInput = createInput(
  "IFSCInput",
  { sanitize: alnum(11), format: identity, validate: validateIFSC, completeLength: 11 },
  upper,
);

export const AadhaarInput = createInput(
  "AadhaarInput",
  {
    sanitize: (raw) => raw.replace(/\D/g, "").slice(0, 12),
    format: formatAadhaar,
    validate: validateAadhaar,
    completeLength: 12,
  },
  { inputMode: "numeric" },
);

export const UPIInput = createInput(
  "UPIInput",
  {
    sanitize: (raw) => raw.toLowerCase().replace(/[^a-z0-9.@_-]/g, "").slice(0, 320),
    format: identity,
    validate: validateVPA,
    completeLength: Number.POSITIVE_INFINITY,
  },
  { inputMode: "email", autoCapitalize: "none" },
);

export const VehicleNumberInput = createInput(
  "VehicleNumberInput",
  { sanitize: alnum(11), format: formatVehicleNumber, validate: validateVehicleNumber, completeLength: 10 },
  upper,
);
