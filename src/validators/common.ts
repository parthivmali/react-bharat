export interface ValidationResult {
  /** True when the input is valid. */
  valid: boolean;
  /** A readable message when invalid. */
  error?: string;
  /** The canonical form of the input, present only when valid. */
  normalized?: string;
}

/** Uppercases and removes spaces, hyphens, dots and slashes. */
export function compact(input: unknown): string {
  return typeof input === "string" ? input.replace(/[\s\-./]/g, "").toUpperCase() : "";
}

/** Uppercases and removes whitespace only. */
export function stripSpaces(input: unknown): string {
  return typeof input === "string" ? input.replace(/\s/g, "").toUpperCase() : "";
}

export function ok(normalized: string): ValidationResult {
  return { valid: true, normalized };
}

export function fail(error: string): ValidationResult {
  return { valid: false, error };
}

interface SimpleRule {
  label: string;
  length: number;
  pattern: RegExp;
  clean: (input: unknown) => string;
  example: string;
}

/** Builds a validateX function for ID formats that are a fixed-length regex. */
export function simpleValidator(rule: SimpleRule): (input: unknown) => ValidationResult {
  return (input) => {
    const value = rule.clean(input);
    if (!value) return fail(`${rule.label} is required`);
    if (value.length !== rule.length) {
      return fail(`${rule.label} must be ${rule.length} characters (e.g. ${rule.example})`);
    }
    if (!rule.pattern.test(value)) return fail(`Invalid ${rule.label} format (e.g. ${rule.example})`);
    return ok(value);
  };
}
