/**
 * French amount in words, as Moroccan invoices print it:
 * « Arrêtée la présente facture à la somme de mille vingt-huit dirhams et quarante centimes ».
 * Traditional spelling (hyphens below one hundred, "et" for 21 to 71).
 */
const UNITS = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
  "treize",
  "quatorze",
  "quinze",
  "seize",
];
const TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function below100(n: number): string {
  if (n < 17) return UNITS[n]!;
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    if (u === 0) return TENS[t]!;
    return u === 1 ? `${TENS[t]} et un` : `${TENS[t]}-${UNITS[u]}`;
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${below100(n - 60)}`;
  if (n === 80) return "quatre-vingts";
  return `quatre-vingt-${below100(n - 80)}`;
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return below100(r);
  const head = h === 1 ? "cent" : `${UNITS[h]} cent${r === 0 ? "s" : ""}`;
  return r === 0 ? head : `${head} ${below100(r)}`;
}

/** Whole number in French words (0 to 999 999 999). */
export function frWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "zéro";
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (millions) parts.push(`${below1000(millions)} million${millions > 1 ? "s" : ""}`);
  if (thousands) {
    // "mille" never takes an s, and "cents"/"vingts" lose theirs before it ("deux cent mille", "quatre-vingt mille").
    const t = thousands === 1 ? "" : below1000(thousands).replace(/(cent|vingt)s$/, "$1") + " ";
    parts.push(`${t}mille`);
  }
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

/** "mille vingt-huit dirhams et quarante centimes" */
export function amountInWordsFr(amount: number, currency: string): string {
  const cents = Math.round(Math.abs(amount) * 100);
  const whole = Math.floor(cents / 100);
  const c = cents % 100;
  const unit = currency === "EUR" ? "euro" : "dirham";
  // "un million de dirhams": de before the unit after a round million.
  const de = whole >= 1_000_000 && whole % 1_000_000 === 0 ? "de " : "";
  const main = `${frWords(whole)} ${de}${unit}${whole > 1 ? "s" : ""}`;
  return c ? `${main} et ${frWords(c)} centime${c > 1 ? "s" : ""}` : main;
}
