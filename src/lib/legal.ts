/**
 * The company behind Twino, as printed on the Terms and Privacy pages.
 * Every null shows a visible "to complete" marker on those pages: fill them all
 * before launch. Nothing here may be guessed.
 */
export const LEGAL = {
  /** Registered name, e.g. "EIDEN GROUP SARL". */
  legalName: null as string | null,
  /** Legal form and share capital, e.g. "SARL au capital de 100 000 MAD". */
  form: null as string | null,
  /** Registered office address. */
  address: null as string | null,
  /** City whose courts hear disputes (usually the registered office's city). */
  courtsCity: null as string | null,
  /** Registre du commerce number and city, e.g. "RC Casablanca 123456". */
  rc: null as string | null,
  /** Identifiant commun de l'entreprise. */
  ice: null as string | null,
  /** Identifiant fiscal. */
  taxId: null as string | null,
  /** Publication director (person legally responsible for the site). */
  director: null as string | null,
  /** CNDP declaration or authorization number (loi 09-08). */
  cndp: null as string | null,
  /** Address for legal and privacy requests. */
  email: null as string | null,
  /** Date shown as "Last updated" on both pages (ISO). */
  updated: "2026-12-03",
};

export type LegalField = Exclude<keyof typeof LEGAL, "updated">;

/** Hosting and service providers named on the pages (facts from the codebase). */
export const PROVIDERS = {
  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723, USA",
    url: "https://vercel.com",
  },
  database: { name: "Supabase Inc.", url: "https://supabase.com" },
  social: { name: "Composio", url: "https://composio.dev" },
  tags: { name: "Google LLC (Google Tag Manager)", url: "https://policies.google.com/privacy" },
};
