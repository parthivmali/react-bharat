import { useMemo, useState, type ReactNode } from "react";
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

const SECTIONS = [
  ["validators", "Validators"],
  ["inputs", "ID inputs"],
  ["mobile", "Mobile & OTP"],
  ["address", "PIN, state & lookups"],
  ["money", "Money (formatINR)"],
  ["tax", "GST & financial year"],
  ["dates", "Dates"],
  ["upi", "UPI links"],
  ["zod", "Zod schemas"],
] as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>{title}</h2>
      <p>{intro}</p>
      {children}
    </section>
  );
}

function Status({ result, empty }: { result: ValidationResult; empty: boolean }) {
  if (empty) return <span className="status" />;
  return (
    <span className={`status ${result.valid ? "ok" : "bad"}`} role="status">
      {result.valid ? `✓ ${result.normalized}` : result.error}
    </span>
  );
}

function Json({ value }: { value: unknown }) {
  return <pre>{JSON.stringify(value, null, 2)}</pre>;
}

/* ---------- Validators ---------- */

const VALIDATORS: [string, (x: unknown) => ValidationResult, string, ((x: string) => unknown)?][] = [
  ["PAN", v.validatePAN, "ABCPE1234F", v.getPANHolderType],
  ["GSTIN", v.validateGSTIN, "27AAPFU0939F1ZV", v.getGSTINState],
  ["IFSC", v.validateIFSC, "SBIN0000300", v.getBankCode],
  ["Aadhaar", v.validateAadhaar, "4991 1866 5246", v.maskAadhaar],
  ["UPI ID (VPA)", v.validateVPA, "name@okhdfcbank"],
  ["Mobile", v.validateMobile, "+91 98765-43210", v.formatMobile],
  ["PIN code", v.validatePIN, "380009", v.getPINRegion],
  ["TAN", v.validateTAN, "DELA12345B"],
  ["Voter ID (EPIC)", v.validateVoterID, "ABC1234567"],
  ["Passport", v.validatePassport, "A1234567"],
  ["Vehicle number", v.validateVehicleNumber, "GJ01AB1234", (x) => ({ formatted: v.formatVehicleNumber(x), state: v.getVehicleState(x)?.name ?? null })],
  ["Driving licence", v.validateDrivingLicence, "MH12 20110012345", v.parseDrivingLicence],
  ["CIN", v.validateCIN, "U72200KA2010PTC052345", v.parseCIN],
  ["UDYAM", v.validateUDYAM, "UDYAM-MH-01-0012345"],
];

function ValidatorRow({ label, validate, example, extra }: { label: string; validate: (x: unknown) => ValidationResult; example: string; extra?: (x: string) => unknown }) {
  const [value, setValue] = useState(example);
  const result = validate(value);
  return (
    <label>
      {label}
      <input value={value} onChange={(e) => setValue(e.target.value)} />
      <Status result={result} empty={!value} />
      {extra && result.valid && <code className="note">{JSON.stringify(extra(value))}</code>}
    </label>
  );
}

function Validators() {
  return (
    <Section id="validators" title="Validators" intro="Each has isValidX and validateX returning { valid, error?, normalized? }. Pure functions, no React, safe in server code.">
      <div className="grid">
        {VALIDATORS.map(([label, validate, example, extra]) => (
          <ValidatorRow key={label} label={label} validate={validate} example={example} extra={extra} />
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
    <Section id="inputs" title="ID inputs" intro="Headless, unstyled forwardRef inputs. They normalize while typing, and onChange gets the clean value plus its validation result.">
      <div className="grid">
        <label>
          PANInput
          <PANInput value={pan.value} onChange={pan.onChange} placeholder="ABCPE1234F" />
          <Status result={pan.result} empty={!pan.value} />
        </label>
        <label>
          GSTINInput
          <GSTINInput value={gstin.value} onChange={gstin.onChange} placeholder="27AAPFU0939F1ZV" />
          <Status result={gstin.result} empty={!gstin.value} />
        </label>
        <label>
          IFSCInput (with useIFSCLookup)
          <IFSCInput value={ifsc.value} onChange={ifsc.onChange} placeholder="SBIN0000300" />
          <Status result={ifsc.result} empty={!ifsc.value} />
          {bank.loading && <span className="note">Looking up…</span>}
          {bank.data && <span className="note">{bank.data.bank}, {bank.data.branch} ({bank.data.city})</span>}
          {bank.error && <span className="status bad">{bank.error.message}</span>}
        </label>
        <label>
          AadhaarInput
          <AadhaarInput value={aadhaar.value} onChange={aadhaar.onChange} placeholder="1234 5678 9012" />
          <Status result={aadhaar.result} empty={!aadhaar.value} />
        </label>
        <label>
          UPIInput
          <UPIInput value={upi.value} onChange={upi.onChange} placeholder="name@bank" />
          <Status result={upi.result} empty={!upi.value} />
        </label>
        <label>
          VehicleNumberInput
          <VehicleNumberInput value={vehicle.value} onChange={vehicle.onChange} placeholder="GJ 01 AB 1234 or 22 BH 1234 AA" />
          <Status result={vehicle.result} empty={!vehicle.value} />
        </label>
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
    <Section id="mobile" title="Mobile & OTP" intro="MobileInput shows +91 and formats as 98765 43210. OTPInput auto-advances, Backspace goes back, and pasting or SMS autofill fills every box.">
      <div className="grid">
        <label>
          MobileInput
          <span className="prefixed">
            <MobileInput value={mobile} onChange={setMobile} prefix={showPrefix ? "+91" : false} placeholder="98765 43210" />
          </span>
          <Status result={v.validateMobile(mobile)} empty={!mobile} />
          <span className="check">
            <input type="checkbox" checked={showPrefix} onChange={(e) => setShowPrefix(e.target.checked)} /> show prefix
          </span>
        </label>
        <div>
          <label id="otp-label">OTPInput (try pasting 123456)</label>
          <OTPInput className="otp" aria-labelledby="otp-label" value={code} onChange={setCode} onComplete={setCompleted} />
          <p className="note">
            Value: <code>{code || "—"}</code> {completed && <>· onComplete fired with <code>{completed}</code></>}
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
      intro="PINCodeInput calls an optional lookup once the PIN is valid. The demo lookup calls the public India Post API from your browser (pass your own fetcher in production)."
    >
      <div className="grid">
        <label>
          PINCodeInput + createPINLookup()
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
          <Status result={v.validatePIN(pin)} empty={!pin} />
          {v.isValidPIN(pin) && <span className="note">Region: {v.getPINRegion(pin)}</span>}
          {place && (
            <span className="note">
              {place.district}, {place.state} · {place.offices.length} post offices
            </span>
          )}
          {lookupError && <span className="status bad">{lookupError}</span>}
        </label>
        <label>
          StateSelect
          <StateSelect
            valueType={valueType}
            value={state}
            onChange={(value, s) => {
              setState(value);
              setPicked(s);
            }}
          />
          <span className="row">
            {(["name", "code", "gstCode"] as const).map((t) => (
              <span key={t} className="check">
                <input type="radio" name="vt" checked={valueType === t} onChange={() => (setValueType(t), setState(""), setPicked(null))} /> {t}
              </span>
            ))}
          </span>
          <code className="note">value: {JSON.stringify(state)} {picked && `· ${picked.name} (${picked.type})`}</code>
        </label>
      </div>
    </Section>
  );
}

/* ---------- Money ---------- */

function Money() {
  const [amount, setAmount] = useState(1234567);
  const [lang, setLang] = useState<WordsLang>("hi");
  return (
    <Section id="money" title="Money (formatINR)" intro="Indian grouping (12,34,567), compact lakh/crore, and amounts in words in English or Hindi.">
      <div className="row">
        <label>
          Amount
          <input type="number" value={amount} step="0.01" onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label>
          Words language
          <select value={lang} onChange={(e) => setLang(e.target.value as WordsLang)}>
            <option value="en">English (en)</option>
            <option value="hi">हिन्दी (hi)</option>
          </select>
        </label>
      </div>
      <table>
        <tbody>
          {(["symbol", "code", "plain", "compact"] as const).map((style) => (
            <tr key={style}>
              <td>{`style: "${style}"`}</td>
              <td>{Number.isFinite(amount) ? formatINR(amount, { style }) : "—"}</td>
            </tr>
          ))}
          <tr>
            <td>{`style: "words", lang: "${lang}"`}</td>
            <td lang={lang}>{Number.isFinite(amount) ? formatINR(amount, { style: "words", lang }) : "—"}</td>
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
      return { error: (e as Error).message };
    }
  }, [amount, rate, inclusive, interState]);
  const fy = date ? getFinancialYear(date) : null;
  return (
    <Section id="tax" title="GST & financial year" intro="calculateGST accepts any rate (no hardcoded slabs) and works in whole paise, so CGST + SGST always equals GST exactly.">
      <div className="row">
        <label>
          Amount
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label>
          Rate %
          <input type="number" value={rate} step="0.25" onChange={(e) => setRate(Number(e.target.value))} />
        </label>
        <span className="check">
          <input type="checkbox" checked={inclusive} onChange={(e) => setInclusive(e.target.checked)} /> inclusive
        </span>
        <span className="check">
          <input type="checkbox" checked={interState} onChange={(e) => setInterState(e.target.checked)} /> inter-state (IGST)
        </span>
      </div>
      <Json value={gst} />
      <div className="row" style={{ marginTop: 16 }}>
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {fy && (
        <Json
          value={{
            financialYear: fy,
            assessmentYear: getAssessmentYear(date),
            range: Object.fromEntries(Object.entries(getFYRange(fy)).map(([k, d]) => [k, formatIndianDate(d, "D MMMM YYYY")])),
          }}
        />
      )}
    </Section>
  );
}

/* ---------- Dates ---------- */

function Dates() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  return (
    <Section id="dates" title="Dates" intro="formatIndianDate supports DD/MM/YYYY (default), DD-MMM-YYYY and D MMMM YYYY, with no date library.">
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {date && (
        <table>
          <tbody>
            {(["DD/MM/YYYY", "DD-MMM-YYYY", "D MMMM YYYY"] as const).map((p) => (
              <tr key={p}>
                <td>{p}</td>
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
    <Section id="upi" title="UPI links" intro="buildUPIUrl makes a upi://pay link that any UPI app opens. Render it as a QR code with any QR library.">
      <div className="row">
        <label>
          Payee VPA
          <input value={pa} onChange={(e) => setPa(e.target.value)} />
        </label>
        <label>
          Payee name
          <input value={pn} onChange={(e) => setPn(e.target.value)} />
        </label>
        <label>
          Amount
          <input value={am} onChange={(e) => setAm(e.target.value)} />
        </label>
      </div>
      {error ? <p className="status bad">{error}</p> : <pre>{url}</pre>}
    </Section>
  );
}

/* ---------- Zod ---------- */

const formSchema = z.object({ pan: panSchema, gstin: gstinSchema, mobile: mobileSchema, pin: pinSchema });

function Zod() {
  const [values, setValues] = useState({ pan: "abcpe1234f", gstin: "27aapfu0939f1zv", mobile: "+91 98765 43210", pin: "38000" });
  const result = formSchema.safeParse(values);
  return (
    <Section id="zod" title="Zod schemas" intro='From "react-bharat/zod" (zod is an optional peer dependency). Schemas normalize on parse and report clear messages.'>
      <div className="grid">
        {(Object.keys(values) as (keyof typeof values)[]).map((k) => (
          <label key={k}>
            {k}
            <input value={values[k]} onChange={(e) => setValues({ ...values, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <Json value={result.success ? { success: true, data: result.data } : { success: false, issues: result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }} />
    </Section>
  );
}

export function App() {
  return (
    <div className="layout">
      <nav aria-label="Sections">
        <strong style={{ padding: "4px 8px", display: "block" }}>react-bharat</strong>
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <main>
        <h1>react-bharat</h1>
        <p>Indian validators, formatters, tax helpers, lookups and headless React inputs. Zero runtime dependencies.</p>
        <Validators />
        <IdInputs />
        <MobileAndOTP />
        <Address />
        <Money />
        <Tax />
        <Dates />
        <Upi />
        <Zod />
      </main>
    </div>
  );
}
