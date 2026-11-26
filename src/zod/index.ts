import { z } from "zod";
import type { ValidationResult } from "../validators/common.js";
import { validatePAN } from "../validators/pan.js";
import { validateGSTIN } from "../validators/gstin.js";
import { validateIFSC } from "../validators/ifsc.js";
import { validateAadhaar } from "../validators/aadhaar.js";
import { validateVPA } from "../validators/vpa.js";
import { validateMobile } from "../validators/mobile.js";
import { validatePIN } from "../validators/pin.js";
import { validatePassport, validateTAN, validateUDYAM, validateVoterID } from "../validators/ids.js";
import { validateVehicleNumber } from "../validators/vehicle.js";
import { validateDrivingLicence } from "../validators/dl.js";
import { validateCIN } from "../validators/cin.js";

/**
 * Turns any validateX function into a zod string schema that reports the
 * validator's error message and outputs the normalized value.
 */
export function createSchema(validate: (input: unknown) => ValidationResult) {
  return z
    .string()
    .superRefine((value, ctx) => {
      const r = validate(value);
      if (!r.valid) ctx.addIssue({ code: "custom", message: r.error ?? "Invalid value" });
    })
    .transform((value) => validate(value).normalized ?? value);
}

export const panSchema = createSchema(validatePAN);
export const gstinSchema = createSchema(validateGSTIN);
export const ifscSchema = createSchema(validateIFSC);
export const aadhaarSchema = createSchema(validateAadhaar);
export const vpaSchema = createSchema(validateVPA);
export const mobileSchema = createSchema(validateMobile);
export const pinSchema = createSchema(validatePIN);
export const tanSchema = createSchema(validateTAN);
export const voterIdSchema = createSchema(validateVoterID);
export const passportSchema = createSchema(validatePassport);
export const vehicleNumberSchema = createSchema(validateVehicleNumber);
export const drivingLicenceSchema = createSchema(validateDrivingLicence);
export const cinSchema = createSchema(validateCIN);
export const udyamSchema = createSchema(validateUDYAM);
