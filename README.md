# react-bharat

Indian validators, formatters, tax helpers, lookups and headless React inputs: PAN, GSTIN, IFSC, Aadhaar, UPI, mobile, PIN code, OTP, vehicle numbers and more.

- **Zero runtime dependencies.** `react` is a peer dependency; `zod` is an optional one.
- **Pure modules never import React**, so validators, formatters and tax helpers are safe in Node, edge runtimes and React Server Components.
- **Headless inputs**: unstyled `forwardRef` components that normalize as you type.
- **Next.js App Router ready**: every component and hook file ships with `"use client"`, and nothing else does.
- **Typed** (TypeScript strict), **ESM + CJS**, tree-shakeable (`sideEffects: false`).

## Features

| Area | What you get | Import from |
| --- | --- | --- |
| Validators | PAN, GSTIN (checksum), IFSC, Aadhaar (Verhoeff), UPI ID/VPA, mobile, PIN code, TAN, Voter ID (EPIC), passport, vehicle registration (incl. BH series), driving licence, CIN, UDYAM | `react-bharat/validators` |
| Info helpers | `getPINRegion`, `getGSTINState`, `getVehicleState`, `parseCIN`, `parseDrivingLicence`, `getPANHolderType`, `formatMobile`, `formatVehicleNumber`, `maskAadhaar` | `react-bharat/validators` |
| Inputs | `PANInput`, `GSTINInput`, `IFSCInput`, `AadhaarInput`, `UPIInput`, `MobileInput`, `PINCodeInput`, `OTPInput`, `VehicleNumberInput`, `StateSelect` | `react-bharat` or `react-bharat/inputs` |
| Money | `formatINR` (₹12,34,567.00, compact lakh/crore, words in English **and Hindi**), `formatIndianNumber`, `parseINR` | `react-bharat/format` |
| Dates | `formatIndianDate` (DD/MM/YYYY, DD-MMM-YYYY, D MMMM YYYY), no date library | `react-bharat/format` |
| Tax | `calculateGST` (any rate, CGST/SGST/IGST exact to the paisa), `getFinancialYear`, `getAssessmentYear`, `getFYRange` | `react-bharat/tax` |
| UPI | `buildUPIUrl`, `parseUPIUrl` (upi://pay deep links) | `react-bharat/upi` |
| State data | One shared table of all 36 states/UTs (name, 2-letter code, GST code) | `react-bharat/data` |
| Lookups | PIN → district/state/post offices; IFSC → bank/branch/address. Cached, abortable, with a timeout. Hooks included. | `react-bharat/lookup` |
| Zod | Ready-made schemas that normalize and give clear messages | `react-bharat/zod` |

**Playground:** every feature has a live demo at **https://parthivmali.github.io/react-bharat/** (deployed to GitHub Pages from `main`).

## Install

```sh
npm install react-bharat
# optional, only for react-bharat/zod
npm install zod
```

Requires React 18 or later. Node 18 or later for server use.

## Subpaths

```ts
import { isValidPAN } from "react-bharat/validators"; // pure, no React
import { formatINR, formatIndianDate } from "react-bharat/format"; // pure
import { calculateGST, getFinancialYear } from "react-bharat/tax"; // pure
import { buildUPIUrl } from "react-bharat/upi"; // pure
import { STATES } from "react-bharat/data"; // pure
import { createPINLookup, usePINLookup } from "react-bharat/lookup"; // network (opt-in)
import { panSchema } from "react-bharat/zod"; // needs zod
import { PANInput, isValidPAN } from "react-bharat"; // everything except lookup and zod
```

## Validators

Every validator comes as a pair: `isValidX(input): boolean` and `validateX(input): { valid, error?, normalized? }`. Inputs are trimmed, uppercased where it makes sense, and spaces/hyphens are ignored. `normalized` is the canonical form.

```ts
import * as v from "react-bharat/validators";

v.validatePAN("abcpe 1234f"); // { valid: true, normalized: "ABCPE1234F" }
v.validateGSTIN("27AAPFU0939F1ZA"); // { valid: false, error: "Invalid GSTIN checksum" }

v.normalizeMobile("+91 98765-43210"); // "9876543210"
v.formatMobile("09876543210"); // "+91 98765 43210"

v.getPINRegion("380001"); // "Rajasthan, Gujarat, Dadra and Nagar Haveli and Daman and Diu"

v.isValidVehicleNumber("GJ-01-AB-1234"); // true
v.isValidVehicleNumber("22BH1234AA"); // true (Bharat series)
v.formatVehicleNumber("gj01ab1234"); // "GJ 01 AB 1234"
v.getVehicleState("GJ01AB1234")?.name; // "Gujarat"

v.parseCIN("U72200KA2010PTC052345");
// { listed: false, industryCode: "72200", state: "Karnataka", stateCode: "KA", year: 2010,
//   companyType: "PTC", companyTypeName: "Private Limited Company", registrationNumber: "052345" }
```

| Validator | Format | Notes |
| --- | --- | --- |
| PAN | `AAAPA9999A` | 4th letter must be a valid holder type |
| GSTIN | `99AAAAA9999A9Z9` | state code checked against the state table, mod-36 checksum |
| IFSC | `AAAA0XXXXXX` | `getBankCode` |
| Aadhaar | 12 digits, not starting 0/1 | Verhoeff checksum, `formatAadhaar`, `maskAadhaar` |
| UPI ID | `name@handle` | normalized to lowercase |
| Mobile | `^[6-9]\d{9}$` | after stripping +91, 91, 0091, a leading 0, spaces, hyphens, brackets |
| PIN code | `^[1-9][0-9]{5}$` | `getPINRegion` from the first digit (9 = Army Postal Service) |
| TAN | `^[A-Z]{4}[0-9]{5}[A-Z]$` | |
| Voter ID (EPIC) | `^[A-Z]{3}[0-9]{7}$` | |
| Passport | `^[A-Z][0-9]{7}$` | |
| Vehicle | `GJ01AB1234` or `22BH1234AA` | state code + 2-digit RTO + 1–3 letters + 4 digits; BH series |
| Driving licence | `MH12 20110012345` | state code checked, year 1900 to the current year |
| CIN | `^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$` | `parseCIN` |
| UDYAM | `UDYAM-MH-01-0012345` | |

These validators check **format** (and checksum where one exists). They cannot tell you whether a number was actually issued.

## Inputs

All inputs are headless: no styles, no wrappers (`MobileInput` adds only a prefix `<span>`). They forward refs to the native element and accept every native prop.

- `value` / `defaultValue`: the normalized value (no display spaces).
- `onChange(value, result, event)`: the normalized value, its `ValidationResult`, and the native event.
- `data-valid="true|false"` is set for styling. `aria-invalid` is set only once the value is complete and invalid, so users aren't shouted at mid-typing.
- The caret stays in place while spaces are inserted.

```tsx
import { AadhaarInput, MobileInput, OTPInput, PINCodeInput, StateSelect, VehicleNumberInput } from "react-bharat";
import { createPINLookup } from "react-bharat/lookup";

const lookupPIN = createPINLookup();

function Example() {
  const [mobile, setMobile] = useState("");
  return (
    <>
      {/* shows "+91", displays "98765 43210", onChange gets "9876543210" */}
      <MobileInput value={mobile} onChange={setMobile} />
      <MobileInput prefix={false} /> {/* hide the prefix */}
      <MobileInput prefix="IN +91" prefixProps={{ className: "prefix" }} />

      <AadhaarInput onChange={(value, { valid }) => console.log(value, valid)} />

      <PINCodeInput lookup={lookupPIN} onLookup={(place) => console.log(place?.district, place?.state)} />

      <OTPInput length={6} onComplete={(code) => verify(code)} />

      <VehicleNumberInput /> {/* "GJ 01 AB 1234" or "22 BH 1234 AA" */}

      <StateSelect valueType="gstCode" onChange={(value, state) => console.log(value, state?.name)} />
    </>
  );
}
```

| Input | Notes |
| --- | --- |
| `MobileInput` | `type="tel"`, `inputMode="tel"`, `autoComplete="tel-national"`. Pasting "+91 98765-43210" works. Props `prefix` (default `"+91"`, `false` hides it) and `prefixProps`. The prefix is linked with `aria-describedby`. |
| `PINCodeInput` | 6 digits, `inputMode="numeric"`, `autoComplete="postal-code"`. Optional `lookup(pin, { signal })`, `onLookup(result)`, `onLookupError(error)`. The lookup runs only for a valid PIN, and stale requests are aborted. |
| `OTPInput` | One box per character, `length` (default 6). Auto-advance, Backspace to previous, arrow keys / Home / End, paste or SMS autofill of the full code fills every box. The first box has `autoComplete="one-time-code"`. Each box is labelled "Digit 1 of 6" inside `role="group"`. Props: `onChange(code)`, `onComplete(code)`, `type: "numeric" \| "alphanumeric"`, `mask`, `name` (adds a hidden input), `inputProps`. The ref points to the first box. |
| `VehicleNumberInput` | Formats as you type, for both standard and BH series. |
| `StateSelect` | Native `<select>` of all states/UTs. `valueType: "name" \| "code" \| "gstCode"`, `include: "all" \| "states" \| "uts"`, `placeholder` (or `false`). `onChange(value, state, event)`. |
| `PANInput`, `GSTINInput`, `IFSCInput`, `UPIInput`, `AadhaarInput` | Uppercase/lowercase and character filtering as appropriate. Aadhaar displays as "1234 5678 9012". |

## Money

```ts
import { formatINR, formatIndianNumber } from "react-bharat/format";

formatINR(1234567); // "₹12,34,567.00"
formatINR(1234567, { decimals: 0 }); // "₹12,34,567"
formatINR(1234567, { style: "code" }); // "INR 12,34,567.00"
formatINR(1234567, { style: "compact" }); // "₹12.35 L"
formatINR(123456789, { style: "compact" }); // "₹12.35 Cr"
formatINR(1234567, { style: "words" }); // "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees"
formatINR(1234567, { style: "words", lang: "hi" }); // "बारह लाख चौंतीस हज़ार पाँच सौ सड़सठ रुपये"
formatINR(10.5, { style: "words", lang: "hi" }); // "दस रुपये और पचास पैसे"
formatIndianNumber(1234567.891, 2); // "12,34,567.89"
```

`lang` defaults to `"en"`.

## Dates

```ts
import { formatIndianDate } from "react-bharat/format";

formatIndianDate(new Date(2026, 10, 5)); // "05/11/2026"
formatIndianDate("2026-11-05", "DD-MMM-YYYY"); // "05-Nov-2026"
formatIndianDate("2026-11-05", "D MMMM YYYY"); // "5 November 2026"
```

Date-only strings like `"2026-11-05"` are read as local dates, so they never shift by a day. Tokens: `YYYY YY MMMM MMM MM M DD D`.

## Tax

```ts
import { calculateGST, getFinancialYear, getAssessmentYear, getFYRange } from "react-bharat/tax";

calculateGST({ amount: 1000, rate: 18 });
// { base: 1000, gst: 180, cgst: 90, sgst: 90, igst: 0, total: 1180 }

calculateGST({ amount: 1180, rate: 18, inclusive: true, interState: true });
// { base: 1000, gst: 180, cgst: 0, sgst: 0, igst: 180, total: 1180 }

getFinancialYear(new Date(2026, 10, 26)); // "2026-27"   (April–March; defaults to today)
getAssessmentYear(new Date(2026, 10, 26)); // "2027-28"
getFYRange("2026-27"); // { start: 1 Apr 2026 00:00, end: 31 Mar 2027 23:59:59.999 } (local time)
```

`calculateGST` accepts **any** non-negative rate. It does not hardcode GST slabs, because they change. All arithmetic is done in whole paise and rounded to 2 decimals, so `cgst + sgst === gst` and `base + gst === total` always hold exactly. When GST has an odd paisa, CGST gets it.

## UPI

```ts
import { buildUPIUrl, parseUPIUrl } from "react-bharat/upi";

buildUPIUrl({ pa: "shop@okicici", pn: "Chai Point", am: 49, tn: "Order 42" });
// "upi://pay?pa=shop%40okicici&pn=Chai%20Point&am=49.00&cu=INR&tn=Order%2042"
```

To show a QR code, pass the link to any QR library (for example `qrcode`). react-bharat doesn't bundle one.

## Lookups (`react-bharat/lookup`)

> **These call third-party APIs.** By default, PIN lookups call the public India Post API (`https://api.postalpincode.in/pincode/{pin}`) and IFSC lookups call the public Razorpay IFSC API (`https://ifsc.razorpay.com/{ifsc}`). They are free services with no SLA, run by those organisations, and the user's browser sends the PIN/IFSC to them. For production, consider passing your own `fetcher` that calls your backend.

```ts
import { createPINLookup, createIFSCLookup } from "react-bharat/lookup";

const lookupPIN = createPINLookup();
await lookupPIN("380009");
// { pin: "380009", district: "Ahmedabad", state: "Gujarat", offices: ["Navrangpura", ...] }  or null if not found

const lookupIFSC = createIFSCLookup({ timeout: 5000 });
await lookupIFSC("SBIN0000300");
// { ifsc, bank, branch, address, city, state, upi, neft, rtgs, imps }  or null

// Replace the network call (e.g. with your own API):
const lookupPINViaBackend = createPINLookup({
  fetcher: async (pin, signal) => {
    const res = await fetch(`/api/pincode/${pin}`, { signal });
    return res.ok ? res.json() : null; // must resolve to { pin, district, state, offices } or null
  },
});
```

- **Cache:** results (including "not found") are cached in memory per lookup instance. The default is 200 keys, and `cacheSize: 0` turns it off. Call `lookup.clear()` to empty it.
- **Abort and timeout:** pass `{ signal }` per call. Every request is aborted after `timeout` ms (default 8000).
- **Validation:** invalid keys reject with a `LookupError` without making a request.

### Hooks

```tsx
"use client";
import { usePINLookup, useIFSCLookup } from "react-bharat/lookup";

function BankName({ ifsc }: { ifsc: string }) {
  const { data, loading, error } = useIFSCLookup(ifsc);
  if (loading) return <span>Looking up…</span>;
  if (error) return <span>Lookup failed</span>;
  return <span>{data ? `${data.bank}, ${data.branch}` : ""}</span>;
}

// With your own fetcher:
const lookup = createPINLookup({ fetcher: myFetcher });
const { data } = usePINLookup(pin, { lookup });
```

The hooks return `{ data, loading, error }`. They do nothing (and make no request) until the input is valid, and they abort the previous request when the input changes. They are SSR-safe, because requests only start in an effect.

## Zod (`react-bharat/zod`)

`zod` is an optional peer dependency (v3.23+ or v4). Each schema accepts a string, reports the validator's message, and **outputs the normalized value**.

```ts
import { panSchema, mobileSchema, createSchema } from "react-bharat/zod";

panSchema.parse(" abcpe1234f "); // "ABCPE1234F"
mobileSchema.parse("+91 98765 43210"); // "9876543210"
panSchema.safeParse("ABC").error?.issues[0].message; // "PAN must be 10 characters (e.g. ABCPE1234F)"
```

Available: `panSchema`, `gstinSchema`, `ifscSchema`, `aadhaarSchema`, `vpaSchema`, `mobileSchema`, `pinSchema`, `tanSchema`, `voterIdSchema`, `passportSchema`, `vehicleNumberSchema`, `drivingLicenceSchema`, `cinSchema`, `udyamSchema`, plus `createSchema(validateFn)` for your own.

### Full example: react-hook-form + zodResolver

```tsx
"use client";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GSTINInput, MobileInput, OTPInput, PANInput, PINCodeInput, StateSelect } from "react-bharat";
import { gstinSchema, mobileSchema, panSchema, pinSchema } from "react-bharat/zod";
import { createPINLookup } from "react-bharat/lookup";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  pan: panSchema,
  gstin: gstinSchema.optional().or(z.literal("")),
  mobile: mobileSchema,
  pin: pinSchema,
  state: z.string().min(1, "Select a state"),
  otp: z.string().length(6, "Enter the 6-digit code"),
});

type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>; // normalized values

const lookupPIN = createPINLookup();

export function KycForm() {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", pan: "", gstin: "", mobile: "", pin: "", state: "", otp: "" },
  });

  const onSubmit = async (data: FormOutput) => {
    // data.pan === "ABCPE1234F", data.mobile === "9876543210", ...
    await fetch("/api/kyc", { method: "POST", body: JSON.stringify(data) });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label>
        Name
        <input {...register("name")} autoComplete="name" />
      </label>
      {errors.name && <p role="alert">{errors.name.message}</p>}

      <label>
        PAN
        <Controller
          name="pan"
          control={control}
          render={({ field }) => (
            <PANInput
              ref={field.ref}
              name={field.name}
              value={field.value}
              onChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              aria-invalid={!!errors.pan}
            />
          )}
        />
      </label>
      {errors.pan && <p role="alert">{errors.pan.message}</p>}

      <label>
        GSTIN (optional)
        <Controller
          name="gstin"
          control={control}
          render={({ field }) => (
            <GSTINInput ref={field.ref} value={field.value ?? ""} onChange={(v) => field.onChange(v)} onBlur={field.onBlur} />
          )}
        />
      </label>
      {errors.gstin && <p role="alert">{errors.gstin.message}</p>}

      <label>
        Mobile
        <Controller
          name="mobile"
          control={control}
          render={({ field }) => (
            <MobileInput ref={field.ref} value={field.value} onChange={(v) => field.onChange(v)} onBlur={field.onBlur} />
          )}
        />
      </label>
      {errors.mobile && <p role="alert">{errors.mobile.message}</p>}

      <label>
        PIN code
        <Controller
          name="pin"
          control={control}
          render={({ field }) => (
            <PINCodeInput
              ref={field.ref}
              value={field.value}
              onChange={(v) => field.onChange(v)}
              onBlur={field.onBlur}
              lookup={lookupPIN}
              onLookup={(place) => place && setValue("state", place.state, { shouldValidate: true })}
            />
          )}
        />
      </label>
      {errors.pin && <p role="alert">{errors.pin.message}</p>}

      <label>
        State
        <Controller
          name="state"
          control={control}
          render={({ field }) => (
            <StateSelect ref={field.ref} value={field.value} onChange={(v) => field.onChange(v)} onBlur={field.onBlur} />
          )}
        />
      </label>
      {errors.state && <p role="alert">{errors.state.message}</p>}

      <span id="otp-label">Verification code</span>
      <Controller
        name="otp"
        control={control}
        render={({ field }) => (
          <OTPInput ref={field.ref} aria-labelledby="otp-label" value={field.value} onChange={field.onChange} />
        )}
      />
      {errors.otp && <p role="alert">{errors.otp.message}</p>}

      <button type="submit" disabled={isSubmitting}>
        Submit
      </button>
    </form>
  );
}
```

`StateSelect` uses state names by default, which matches what India Post returns for `place.state`.

## Next.js and server rendering

- Component and hook files start with `"use client"`, and the build keeps the directive on each one (Rollup `preserveModules` output). So `import { PANInput } from "react-bharat"` works directly inside a Server Component tree.
- Pure subpaths (`validators`, `format`, `tax`, `upi`, `data`, `zod`) contain no directive and no React import. Use them in Server Components, route handlers, server actions and middleware:

  ```ts
  // app/api/kyc/route.ts
  import { validatePAN, validateGSTIN } from "react-bharat/validators";
  ```

- Nothing touches `window` or `document` at import time or during render. Every component is tested with `react-dom/server`'s `renderToString`.

## Bundle size

Measured with size-limit (minified + gzip). Budgets are enforced in CI.

| Entry | Size | Budget |
| --- | --- | --- |
| `react-bharat/validators` (everything) | 3.85 kB | 4 kB |
| `{ isValidPAN }` only (tree-shaken) | 271 B | 1 kB |
| `{ isValidGSTIN }` only (includes the state table) | 1.2 kB | 2 kB |
| `react-bharat/format` | 2.33 kB | 3 kB |
| `react-bharat/tax` | 818 B | 1.5 kB |
| `react-bharat/lookup` (excl. React) | 1.66 kB | 2.5 kB |
| `react-bharat/zod` (excl. zod) | 2.76 kB | 4 kB |
| `react-bharat` (everything, excl. React) | 9.38 kB | 15 kB |

## Development

```sh
npm install
npm run playground   # docs/demo site on localhost
npm run check        # typecheck, lint, tests with coverage (≥90% on pure modules), build, dist checks, size
```

| Script | What it does |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` for the library, tests and playground |
| `npm run lint` | ESLint (blocks React imports and browser globals in pure modules) |
| `npm test` / `npm run coverage` | Vitest, with coverage thresholds |
| `npm run build` | Rollup (ESM `.mjs` + CJS `.cjs`, `preserveModules`) + `.d.ts`/`.d.mts`/`.d.cts` |
| `npm run verify:dist` | Checks that `"use client"` is only on component/hook files and that pure subpaths are React-free |
| `npm run size` | size-limit budgets |
| `npm run playground:build` | Builds the docs site to `playground/dist` |

### Releasing

Versioning uses [Changesets](https://github.com/changesets/changesets):

1. In your PR, run `npx changeset` and describe the change.
2. On merge to `main`, the Release workflow opens a "Version Packages" PR, which bumps `package.json` and writes `CHANGELOG.md`.
3. Merging that PR publishes to npm with `--provenance`.

Publishing is inert until a repository secret named `NPM_TOKEN` (an npm automation token) is added. Provenance also requires `repository.url` in `package.json` to match the GitHub repository.

The docs site is deployed to GitHub Pages by `.github/workflows/pages.yml`. Enable Pages with source "GitHub Actions" in the repository settings.

## License

MIT
