export type { ValidationResult } from "./common.js";
export { validatePAN, isValidPAN, getPANHolderType } from "./pan.js";
export {
  validateGSTIN,
  isValidGSTIN,
  getGSTINState,
  getPANFromGSTIN,
  computeGSTINChecksum,
} from "./gstin.js";
export { validateIFSC, isValidIFSC, getBankCode } from "./ifsc.js";
export {
  validateAadhaar,
  isValidAadhaar,
  formatAadhaar,
  maskAadhaar,
  verhoeffCheck,
  verhoeffGenerate,
} from "./aadhaar.js";
export { validateVPA, isValidVPA } from "./vpa.js";
export { validateMobile, isValidMobile, normalizeMobile, formatMobile } from "./mobile.js";
export { validatePIN, isValidPIN, getPINRegion } from "./pin.js";
export {
  validateTAN,
  isValidTAN,
  validateVoterID,
  isValidVoterID,
  validatePassport,
  isValidPassport,
  validateUDYAM,
  isValidUDYAM,
} from "./ids.js";
export {
  validateVehicleNumber,
  isValidVehicleNumber,
  formatVehicleNumber,
  getVehicleState,
  getVehicleNumberType,
} from "./vehicle.js";
export type { VehicleNumberType } from "./vehicle.js";
export { validateDrivingLicence, isValidDrivingLicence, parseDrivingLicence } from "./dl.js";
export type { ParsedDrivingLicence } from "./dl.js";
export { validateCIN, isValidCIN, parseCIN } from "./cin.js";
export type { ParsedCIN } from "./cin.js";
