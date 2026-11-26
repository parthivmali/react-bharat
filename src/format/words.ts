export type WordsLang = "en" | "hi";

const EN_ONES = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const EN_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

// Hindi numbers 0–99 are irregular, so they are listed in full.
const HI_0_99 = (
  "शून्य एक दो तीन चार पाँच छह सात आठ नौ " +
  "दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस " +
  "बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस " +
  "तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस " +
  "चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास " +
  "पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ " +
  "साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर " +
  "सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी " +
  "अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी " +
  "नब्बे इक्यानबे बानबे तिरानबे चौरानबे पंचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे"
).split(" ");

interface Vocabulary {
  under100: (n: number) => string;
  hundred: string;
  thousand: string;
  lakh: string;
  crore: string;
}

const EN: Vocabulary = {
  under100: (n) => (n < 20 ? EN_ONES[n]! : EN_TENS[Math.floor(n / 10)]! + (n % 10 ? ` ${EN_ONES[n % 10]!}` : "")),
  hundred: "Hundred",
  thousand: "Thousand",
  lakh: "Lakh",
  crore: "Crore",
};

const HI: Vocabulary = {
  under100: (n) => HI_0_99[n]!,
  hundred: "सौ",
  thousand: "हज़ार",
  lakh: "लाख",
  crore: "करोड़",
};

function convert(n: number, v: Vocabulary): string {
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  const hundred = Math.floor((n % 1e3) / 100);
  const rest = n % 100;
  if (crore) parts.push(`${convert(crore, v)} ${v.crore}`);
  if (lakh) parts.push(`${v.under100(lakh)} ${v.lakh}`);
  if (thousand) parts.push(`${v.under100(thousand)} ${v.thousand}`);
  if (hundred) parts.push(`${v.under100(hundred)} ${v.hundred}`);
  if (rest) parts.push(v.under100(rest));
  return parts.join(" ");
}

/**
 * Converts a whole number to words using the Indian system (lakh, crore).
 * toWords(1234567) → "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven"
 * toWords(1234567, "hi") → "बारह लाख चौंतीस हज़ार पाँच सौ सड़सठ"
 */
export function toWords(value: number, lang: WordsLang = "en"): string {
  if (!Number.isSafeInteger(value)) throw new RangeError(`toWords expects a safe integer, got ${value}`);
  const v = lang === "hi" ? HI : EN;
  if (value === 0) return v.under100(0);
  const words = convert(Math.abs(value), v);
  return value < 0 ? `${lang === "hi" ? "ऋण" : "Minus"} ${words}` : words;
}

/**
 * Converts a rupee amount (with paise) to words.
 * en: "Twelve Lakh ... Sixty Seven Rupees and Fifty Paise"
 * hi: "बारह लाख ... सड़सठ रुपये और पचास पैसे"
 */
export function rupeesToWords(amount: number, lang: WordsLang = "en"): string {
  if (!Number.isFinite(amount)) throw new RangeError(`Cannot convert non-finite amount: ${amount}`);
  const totalPaise = Math.round(Number((Math.abs(amount) * 100).toPrecision(15)));
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const hi = lang === "hi";
  let out = `${toWords(rupees, lang)} ${
    hi ? (rupees === 1 ? "रुपया" : "रुपये") : rupees === 1 ? "Rupee" : "Rupees"
  }`;
  if (paise) {
    out += hi
      ? ` और ${toWords(paise, lang)} ${paise === 1 ? "पैसा" : "पैसे"}`
      : ` and ${toWords(paise, lang)} ${paise === 1 ? "Paisa" : "Paise"}`;
  }
  return amount < 0 && totalPaise > 0 ? `${hi ? "ऋण" : "Minus"} ${out}` : out;
}
