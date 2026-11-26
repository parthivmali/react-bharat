import { validateIFSC } from "../validators/ifsc.js";
import { validatePIN } from "../validators/pin.js";

export const normalizePINKey = (pin: string): string | null => validatePIN(pin).normalized ?? null;
export const normalizeIFSCKey = (ifsc: string): string | null => validateIFSC(ifsc).normalized ?? null;
