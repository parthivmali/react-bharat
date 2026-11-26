import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AadhaarInput,
  GSTINInput,
  IFSCInput,
  MobileInput,
  OTPInput,
  PANInput,
  PINCodeInput,
  StateSelect,
  UPIInput,
  VehicleNumberInput,
  type IndianState,
  type ValidationResult,
} from "react-bharat";
import * as v from "react-bharat/validators";
import { formatINR, formatIndianDate, type WordsLang } from "react-bharat/format";
import { calculateGST, getAssessmentYear, getFinancialYear, getFYRange } from "react-bharat/tax";
import { buildUPIUrl } from "react-bharat/upi";
import { createPINLookup, useIFSCLookup, type PINLookupResult } from "react-bharat/lookup";
import { gstinSchema, mobileSchema, panSchema, pinSchema } from "react-bharat/zod";
import { z } from "zod";

const REPO = "https://github.com/parthivmali/react-bharat";
const NPM = "https://www.npmjs.com/package/react-bharat";

const SECTIONS = [
  ["validators", "Validators"],
  ["inputs", "ID inputs"],
  ["mobile", "Mobile & OTP"],
  ["address", "PIN, state & lookups"],
  ["money", "Money"],
  ["tax", "GST & financial year"],
  ["dates", "Dates"],
  ["upi", "UPI links"],
  ["zod", "Zod schemas"],
] as const;

/* ---------- Building blocks ---------- */

function Section({ id, title, intro, code, children }: { id: string; title: string; intro: string; code: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="card">
      <header className="card-head">
        <h2 id={`${id}-h`}>{title}</h2>
        <p>{intro}</p>
        <code className="import">{code}</code>
      </header>
      {children}
    </section>
  );
}

function Field({ label, children, footer }: { label: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="field">
      <label>
        <span className="field-label">{label}</span>
        {children}
      </label>
      {footer}
    </div>
  );
}

function Status({ result, empty }: { result: ValidationResult; empty: boolean }) {
  if (empty) return null;
  return (
    <p className={`pill ${result.valid ? "ok" : "bad"}`} role="status">
      <span aria-hidden="true">{result.valid ? "✓" : "✗"}</span>
      <span>{result.valid ? result.normalized : result.error}</span>
    </p>
  );
}

const ACRONYMS: Record<string, string> = { pan: "PAN", rto: "RTO", upi: "UPI", gst: "GST" };
const humanize = (key: string): string =>
  ACRONYMS[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object" && "name" in value) return String((value as { name: unknown }).name);
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

/** Shows helper output as text or as a label/value list (never one long JSON line). */
function Info({ value }: { value: unknown }) {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") return <p className="info-text">{String(value)}</p>;
  return (
    <dl className="info-list">
      {Object.entries(value).map(([k, val]) => (
        <Fragment key={k}>
          <dt>{humanize(k)}</dt>
          <dd>{show(val)}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function Json({ value }: { value: unknown }) {
  return <pre className="json">{JSON.stringify(value, null, 2)}</pre>;
}

/* ---------- Header ---------- */

function Hero() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <header className="hero">
      <p className="eyebrow">Playground · v0.1.0</p>
      <h1>react-bharat</h1>
      <p className="lede">
        Indian validators, formatters, GST &amp; tax helpers, lookups and headless React inputs. Zero runtime dependencies, SSR-safe, Next.js ready.
      </p>
      <div className="hero-actions">
        <div className="install">
          <code>npm install react-bharat</code>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText("npm install react-bharat").then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <a className="btn" href={REPO}>
          GitHub
        </a>
        <a className="btn" href={NPM}>
          npm
        </a>
      </div>
    </header>
  );
}

/* ---------- Validators ---------- */

const VALIDATORS: [string, (x: unknown) => ValidationResult, string, ((x: string) => unknown)?][] = [
  ["PAN", v.validatePAN, "ABCPE1234F", (x) => ({ holderType: v.getPANHolderType(x) })],
  ["GSTIN", v.validateGSTIN, "27AAPFU0939F1ZV", (x) => ({ state: v.getGSTINState(x), pan: v.getPANFromGSTIN(x) })],
  ["IFSC", v.validateIFSC, "SBIN0000300", (x) => ({ bankCode: v.getBankCode(x) })],
  ["Aadhaar", v.validateAadhaar, "4991 1866 5246", (x) => ({ masked: v.maskAadhaar(x) })],
  ["UPI ID (VPA)", v.validateVPA, "name@okhdfcbank"],
  ["Mobile", v.validateMobile, "+91 98765-43210", (x) => ({ formatted: v.formatMobile(x) })],
  ["PIN code", v.validatePIN, "380009", (x) => ({ region: v.getPINRegion(x) })],
  ["TAN", v.validateTAN, "DELA12345B"],
  ["Voter ID (EPIC)", v.validateVoterID, "ABC1234567"],
  ["Passport", v.validatePassport, "A1234567"],
  ["Vehicle number", v.validateVehicleNumber, "GJ01AB1234", (x) => ({ formatted: v.formatVehicleNumber(x), state: v.getVehicleState(x) })],
  ["Driving licence", v.validateDrivingLicence, "MH12 20110012345", v.parseDrivingLicence],
  ["CIN", v.validateCIN, "U72200KA2010PTC052345", v.parseCIN],
  ["UDYAM", v.validateUDYAM, "UDYAM-MH-01-0012345"],
];

function ValidatorField({ label, validate, example, extra }: { label: string; validate: (x: unknown) => ValidationResult; example: string; extra?: (x: string) => unknown }) {
  const [value, setValue] = useState(example);
  const result = validate(value);
  return (
    <Field
      label={label}
      footer={
        <>
          <Status result={result} empty={!value} />
          {extra && result.valid && <Info value={extra(value)} />}
        </>
      }
    >
      <input value={value} onChange={(e) => setValue(e.target.value)} spellCheck={false} />
    </Field>
  );
}

function Validators() {
  return (
    <Section
      id="validators"
      title="Validators"
      intro="Each comes as isValidX and validateX, returning { valid, error?, normalized? }. Pure functions with no React, safe in server code. Edit any value."
      code='import { validatePAN } from "react-bharat/validators"'
    >
      <div className="grid">
        {VALIDATORS.map(([label, validate, example, extra]) => (
          <ValidatorField key={label} label={label} validate={validate} example={example} extra={extra} />
        ))}
      </div>
    </Section>
  );
}

/* ---------- Inputs ---------- */

function useField(validate: (x: unknown) => ValidationResult) {
  const [value, setValue] = useState("");
  return { value, onChange: (next: string) => setValue(next), result: validate(value) };
}

function IdInputs() {
  const pan = useField(v.validatePAN);
  const gstin = useField(v.validateGSTIN);
  const ifsc = useField(v.validateIFSC);
  const aadhaar = useField(v.validateAadhaar);
  const upi = useField(v.validateVPA);
  const vehicle = useField(v.validateVehicleNumber);
  const bank = useIFSCLookup(ifsc.result.valid ? ifsc.value : null);
  return (
    <Section
      id="inputs"
      title="ID inputs"
      intro="Headless, unstyled forwardRef inputs. They clean up input as you type, and onChange gets the normalized value plus its validation result."
      code='import { PANInput, AadhaarInput } from "react-bharat"'
    >
      <div className="grid">
        <Field label="PANInput" footer={<Status result={pan.result} empty={!pan.value} />}>
          <PANInput value={pan.value} onChange={pan.onChange} placeholder="ABCPE1234F" />
        </Field>
        <Field label="GSTINInput" footer={<Status result={gstin.result} empty={!gstin.value} />}>
          <GSTINInput value={gstin.value} onChange={gstin.onChange} placeholder="27AAPFU0939F1ZV" />
        </Field>
        <Field
          label="IFSCInput + useIFSCLookup"
          footer={
            <>
              <Status result={ifsc.result} empty={!ifsc.value} />
              {bank.loading && <p className="muted">Looking up bank…</p>}
              {bank.data && <Info value={{ bank: bank.data.bank, branch: bank.data.branch, city: bank.data.city, upi: bank.data.upi ? "Yes" : "No" }} />}
              {bank.error && <p className="pill bad">{bank.error.message}</p>}
            </>
          }
        >
          <IFSCInput value={ifsc.value} onChange={ifsc.onChange} placeholder="SBIN0000300" />
        </Field>
        <Field label="AadhaarInput" footer={<Status result={aadhaar.result} empty={!aadhaar.value} />}>
          <AadhaarInput value={aadhaar.value} onChange={aadhaar.onChange} placeholder="1234 5678 9012" />
        </Field>
        <Field label="UPIInput" footer={<Status result={upi.result} empty={!upi.value} />}>
          <UPIInput value={upi.value} onChange={upi.onChange} placeholder="name@bank" />
        </Field>
        <Field label="VehicleNumberInput" footer={<Status result={vehicle.result} empty={!vehicle.value} />}>
          <VehicleNumberInput value={vehicle.value} onChange={vehicle.onChange} placeholder="GJ 01 AB 1234" />
        </Field>
      </div>
    </Section>
  );
}

function MobileAndOTP() {
  const [mobile, setMobile] = useState("");
  const [showPrefix, setShowPrefix] = useState(true);
  const [code, setCode] = useState("");
  const [completed, setCompleted] = useState<string | null>(null);
  return (
    <Section
      id="mobile"
      title="Mobile & OTP"
      intro="MobileInput shows +91 and formats as 98765 43210. OTPInput auto-advances, Backspace goes back, and pasting or SMS autofill fills every box."
      code='import { MobileInput, OTPInput } from "react-bharat"'
    >
      <div className="grid two">
        <Field
          label="MobileInput"
          footer={
            <>
              <Status result={v.validateMobile(mobile)} empty={!mobile} />
              <label className="check">
                <input type="checkbox" checked={showPrefix} onChange={(e) => setShowPrefix(e.target.checked)} /> Show +91 prefix
              </label>
            </>
          }
        >
          <span className="prefixed">
            <MobileInput value={mobile} onChange={setMobile} prefix={showPrefix ? "+91" : false} placeholder="98765 43210" />
          </span>
        </Field>
        <div className="field">
          <span className="field-label" id="otp-label">
            OTPInput <span className="muted">(try pasting 123456)</span>
          </span>
          <OTPInput className="otp" aria-labelledby="otp-label" value={code} onChange={setCode} onComplete={setCompleted} />
          <p className="muted">
            Value: <code>{code || "—"}</code>
            {completed && (
              <>
                {" "}· onComplete fired with <code>{completed}</code>
              </>
            )}
          </p>
        </div>
      </div>
    </Section>
  );
}

/* ---------- Address ---------- */

const pinLookup = createPINLookup();

function Address() {
  const [pin, setPin] = useState("");
  const [place, setPlace] = useState<PINLookupResult | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [valueType, setValueType] = useState<"name" | "code" | "gstCode">("name");
  const [state, setState] = useState("");
  const [picked, setPicked] = useState<IndianState | null>(null);
  return (
    <Section
      id="address"
      title="PIN, state & lookups"
      intro="PINCodeInput calls an optional lookup once the PIN is valid. This demo calls the public India Post API from your browser; in production, pass your own fetcher."
      code='import { createPINLookup } from "react-bharat/lookup"'
    >
      <div className="grid two">
        <Field
          label="PINCodeInput + createPINLookup()"
          footer={
            <>
              <Status result={v.validatePIN(pin)} empty={!pin} />
              {v.isValidPIN(pin) && (
                <Info
                  value={{
                    region: v.getPINRegion(pin),
                    ...(place ? { district: place.district, state: place.state, postOffices: place.offices.length } : {}),
                  }}
                />
              )}
              {lookupError && <p className="pill bad">{lookupError}</p>}
            </>
          }
        >
          <PINCodeInput
            value={pin}
            onChange={(next) => {
              setPin(next);
              setPlace(null);
              setLookupError(null);
            }}
            lookup={pinLookup}
            onLookup={setPlace}
            onLookupError={(e) => setLookupError(e instanceof Error ? e.message : String(e))}
            placeholder="380009"
          />
        </Field>
        <div className="field">
          <label>
            <span className="field-label">StateSelect</span>
            <StateSelect
              valueType={valueType}
              value={state}
              onChange={(value, s) => {
                setState(value);
                setPicked(s);
              }}
            />
          </label>
          <fieldset className="segmented">
            <legend className="sr-only">Value type</legend>
            {(["name", "code", "gstCode"] as const).map((t) => (
              <label key={t} className={valueType === t ? "active" : undefined}>
                <input
                  type="radio"
                  name="vt"
                  checked={valueType === t}
                  onChange={() => {
                    setValueType(t);
                    setState("");
                    setPicked(null);
                  }}
                />
                {t}
              </label>
            ))}
          </fieldset>
          <Info value={{ value: state ? JSON.stringify(state) : null, state: picked, type: picked?.type === "ut" ? "Union territory" : picked ? "State" : null }} />
        </div>
      </div>
    </Section>
  );
}

/* ---------- Money ---------- */

function Money() {
  const [amount, setAmount] = useState(1234567);
  const [lang, setLang] = useState<WordsLang>("hi");
  const ok = Number.isFinite(amount);
  return (
    <Section
      id="money"
      title="Money"
      intro="formatINR: Indian grouping (12,34,567), compact lakh/crore, and amounts in words in English or Hindi."
      code='import { formatINR } from "react-bharat/format"'
    >
      <div className="grid two">
        <Field label="Amount">
          <input type="number" value={amount} step="0.01" onChange={(e) => setAmount(Number(e.target.value))} />
        </Field>
        <Field label="Words language">
          <select value={lang} onChange={(e) => setLang(e.target.value as WordsLang)}>
            <option value="en">English (en)</option>
            <option value="hi">हिन्दी (hi)</option>
          </select>
        </Field>
      </div>
      <table className="results">
        <tbody>
          {(["symbol", "code", "plain", "compact"] as const).map((style) => (
            <tr key={style}>
              <th scope="row">
                <code>{`style: "${style}"`}</code>
              </th>
              <td>{ok ? formatINR(amount, { style }) : "—"}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">
              <code>{`style: "words", lang: "${lang}"`}</code>
            </th>
            <td lang={lang}>{ok ? formatINR(amount, { style: "words", lang }) : "—"}</td>
          </tr>
        </tbody>
      </table>
    </Section>
  );
}

/* ---------- Tax ---------- */

function Tax() {
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(18);
  const [inclusive, setInclusive] = useState(false);
  const [interState, setInterState] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const gst = useMemo(() => {
    try {
      return calculateGST({ amount, rate, inclusive, interState });
    } catch (e) {
      return (e as Error).message;
    }
  }, [amount, rate, inclusive, interState]);
  const fy = date ? getFinancialYear(date) : null;
  const range = fy ? getFYRange(fy) : null;
  return (
    <Section
      id="tax"
      title="GST & financial year"
      intro="calculateGST accepts any rate (no hardcoded slabs) and works in whole paise, so CGST + SGST always equals GST exactly."
      code='import { calculateGST, getFinancialYear } from "react-bharat/tax"'
    >
      <div className="grid four">
        <Field label="Amount (₹)">
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </Field>
        <Field label="GST rate (%)">
          <input type="number" value={rate} step="0.25" onChange={(e) => setRate(Number(e.target.value))} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={inclusive} onChange={(e) => setInclusive(e.target.checked)} /> Amount includes GST
        </label>
        <label className="check">
          <input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} /> Inter-state (IGST)
        </label>
      </div>
      {typeof gst === "string" ? (
        <p className="pill bad">{gst}</p>
      ) : (
        <div className="stats">
          {(["base", "cgst", "sgst", "igst", "gst", "total"] as const).map((k) => (
            <div key={k} className={k === "total" ? "stat strong" : "stat"}>
              <span>{k.toUpperCase()}</span>
              <strong>{formatINR(gst[k])}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="divider" />
      <div className="grid two">
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {fy && range && (
          <Info
            value={{
              financialYear: fy,
              assessmentYear: getAssessmentYear(date),
              starts: formatIndianDate(range.start, "D MMMM YYYY"),
              ends: formatIndianDate(range.end, "D MMMM YYYY"),
            }}
          />
        )}
      </div>
    </Section>
  );
}

/* ---------- Dates ---------- */

function Dates() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  return (
    <Section
      id="dates"
      title="Dates"
      intro="formatIndianDate supports DD/MM/YYYY (default), DD-MMM-YYYY and D MMMM YYYY, with no date library."
      code='import { formatIndianDate } from "react-bharat/format"'
    >
      <div className="grid two">
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      {date && (
        <table className="results">
          <tbody>
            {(["DD/MM/YYYY", "DD-MMM-YYYY", "D MMMM YYYY"] as const).map((p) => (
              <tr key={p}>
                <th scope="row">
                  <code>{p}</code>
                </th>
                <td>{formatIndianDate(date, p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

/* ---------- UPI ---------- */

function Upi() {
  const [pa, setPa] = useState("shop@okicici");
  const [pn, setPn] = useState("Chai Point");
  const [am, setAm] = useState("49");
  let url = "";
  let error = "";
  try {
    url = buildUPIUrl({ pa, pn, am, tn: "Order 42" });
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <Section
      id="upi"
      title="UPI links"
      intro="buildUPIUrl makes a upi://pay link that any UPI app can open. Turn it into a QR code with any QR library."
      code='import { buildUPIUrl } from "react-bharat/upi"'
    >
      <div className="grid three">
        <Field label="Payee UPI ID">
          <input value={pa} onChange={(e) => setPa(e.target.value)} />
        </Field>
        <Field label="Payee name">
          <input value={pn} onChange={(e) => setPn(e.target.value)} />
        </Field>
        <Field label="Amount (₹)">
          <input value={am} onChange={(e) => setAm(e.target.value)} inputMode="decimal" />
        </Field>
      </div>
      {error ? <p className="pill bad">{error}</p> : <pre className="json">{url}</pre>}
    </Section>
  );
}

/* ---------- Zod ---------- */

const formSchema = z.object({ pan: panSchema, gstin: gstinSchema, mobile: mobileSchema, pin: pinSchema });

function Zod() {
  const [values, setValues] = useState({ pan: "abcpe1234f", gstin: "27aapfu0939f1zv", mobile: "+91 98765 43210", pin: "38000" });
  const result = formSchema.safeParse(values);
  return (
    <Section
      id="zod"
      title="Zod schemas"
      intro="Zod is an optional peer dependency. The schemas normalize values when parsing and report clear messages. Fix the PIN to see success."
      code='import { panSchema } from "react-bharat/zod"'
    >
      <div className="grid four">
        {(Object.keys(values) as (keyof typeof values)[]).map((k) => (
          <Field key={k} label={k}>
            <input value={values[k]} onChange={(e) => setValues({ ...values, [k]: e.target.value })} spellCheck={false} />
          </Field>
        ))}
      </div>
      <p className={`pill ${result.success ? "ok" : "bad"}`}>
        <span aria-hidden="true">{result.success ? "✓" : "✗"}</span>
        <span>{result.success ? "Valid: parsed and normalized" : `${result.error.issues.length} issue(s)`}</span>
      </p>
      <Json
        value={
          result.success
            ? result.data
            : result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
        }
      />
    </Section>
  );
}

export function App() {
  return (
    <div className="layout">
      <nav aria-label="Sections" className="sidebar">
        <a href="#top" className="brand">
          react-bharat
        </a>
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
        <div className="sidebar-links">
          <a href={REPO}>GitHub ↗</a>
          <a href={NPM}>npm ↗</a>
        </div>
      </nav>
      <main id="top">
        <Hero />
        <Validators />
        <IdInputs />
        <MobileAndOTP />
        <Address />
        <Money />
        <Tax />
        <Dates />
        <Upi />
        <Zod />
        <footer className="foot">
          MIT · <a href={REPO}>Source on GitHub</a> · <a href={NPM}>react-bharat on npm</a>
        </footer>
      </main>
    </div>
  );
}
