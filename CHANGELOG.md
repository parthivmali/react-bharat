# react-bharat

## 0.1.0

First release, built as one release with the original package spec.

### Validators (`react-bharat/validators`)

- `isValidX` / `validateX` (returning `{ valid, error?, normalized? }`) for PAN, GSTIN (with checksum and state-code check), IFSC, Aadhaar (Verhoeff), UPI ID/VPA, mobile, PIN code, TAN, Voter ID (EPIC), passport, vehicle registration (standard and BH series), driving licence, CIN and UDYAM.
- Helpers: `normalizeMobile`, `formatMobile`, `getPINRegion`, `formatVehicleNumber`, `getVehicleState`, `getVehicleNumberType`, `parseCIN`, `parseDrivingLicence`, `getGSTINState`, `getPANFromGSTIN`, `getPANHolderType`, `getBankCode`, `formatAadhaar`, `maskAadhaar`.

### State data (`react-bharat/data`)

- One shared table of all states and UTs (name, 2-letter code, GST code, older codes), used by GSTIN, vehicle, driving licence, CIN, PIN regions and `StateSelect`.

### Inputs (`react-bharat`, `react-bharat/inputs`)

- Headless `forwardRef` inputs: `PANInput`, `GSTINInput`, `IFSCInput`, `AadhaarInput`, `UPIInput`, `MobileInput` (configurable "+91" prefix), `PINCodeInput` (optional lookup), `OTPInput` (auto-advance, paste and SMS autofill, accessible labels), `VehicleNumberInput`, `StateSelect` (`valueType: "name" | "code" | "gstCode"`).

### Money, dates and tax (`react-bharat/format`, `react-bharat/tax`)

- `formatINR` with symbol/code/plain/compact styles and amounts in words in English (default) or Hindi (`lang: "hi"`).
- `formatIndianDate` (DD/MM/YYYY, DD-MMM-YYYY, D MMMM YYYY) with no date library.
- `calculateGST` for any rate, computed in whole paise so CGST + SGST always equals GST.
- `getFinancialYear`, `getAssessmentYear`, `getFYRange`.

### UPI (`react-bharat/upi`)

- `buildUPIUrl`, `parseUPIUrl`.

### Lookups (`react-bharat/lookup`)

- `createPINLookup` (India Post API) and `createIFSCLookup` (Razorpay IFSC API) with a replaceable fetcher, an in-memory cache, AbortController support and a timeout.
- `usePINLookup` and `useIFSCLookup` hooks returning `{ data, loading, error }`. SSR-safe.

### Zod (`react-bharat/zod`)

- Normalizing schemas for every validator, plus `createSchema`. `zod` is an optional peer dependency.

### Tooling

- `"use client"` kept on component and hook files only (Rollup `preserveModules`), checked by `npm run verify:dist`.
- Server-rendering tests for every component, size-limit budgets, Changesets, CI, a release workflow with npm provenance, and the GitHub Pages docs site.
