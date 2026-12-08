import { createContext, useCallback, useContext, type ReactNode } from "react";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

/**
 * Twino speaks English and French. Copy lives next to the component that shows
 * it: L("Send the link", "Envoyez le lien"). The French is written for Moroccan
 * agencies (vouvoiement, plain and warm), never translated word by word; see
 * src/lib/i18n-voice.md before adding text.
 *
 * Which language: a /fr address always wins (the French website); otherwise the
 * saved choice (cookie, set from Profile settings or the site switch); else English.
 */
export type Locale = "en" | "fr";
export const LOCALES: Locale[] = ["en", "fr"];
export const LANG_COOKIE = "tw_lang";

const isLocale = (v: unknown): v is Locale => v === "en" || v === "fr";

/** The cookie, read on the server for the first render and in the browser after. */
export const readLangCookie = createIsomorphicFn()
  .server((): Locale | null => {
    const v = getCookie(LANG_COOKIE);
    return isLocale(v) ? v : null;
  })
  .client((): Locale | null => {
    const m = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=(en|fr)`));
    return m ? (m[1] as Locale) : null;
  });

/** Marketing pages whose language is set by the address alone. */
export const SITE_PAGES = ["/", "/pricing", "/terms", "/privacy", "/refund"];

export function localeFor(pathname: string): Locale {
  if (pathname === "/fr" || pathname.startsWith("/fr/")) return "fr";
  if (SITE_PAGES.includes(pathname)) return "en";
  return readLangCookie() ?? "en";
}

/** Remember the choice for a year, then reload so every page (and the server) agrees. */
export function saveLocale(l: Locale, opts: { reload?: boolean } = {}) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  if (opts.reload) window.location.reload();
}

/** The browser asks for French first (used to offer the French site, never to force it). */
export function browserPrefersFrench() {
  if (typeof navigator === "undefined") return false;
  const first = (navigator.languages?.[0] ?? navigator.language ?? "").toLowerCase();
  return first.startsWith("fr");
}

/* ------------------------------------------------------------------ context */

const Ctx = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}

export function useLocale(): Locale {
  return useContext(Ctx);
}

/** Pick the copy for the current language: L("English", "Français"). */
export function useL() {
  const locale = useLocale();
  return useCallback(<T,>(en: T, fr: T): T => (locale === "fr" ? fr : en), [locale]);
}

/** BCP 47 tag for dates and numbers. */
export const intlTag = (l: Locale) => (l === "fr" ? "fr-FR" : "en-GB");

/** Marketing links: /pricing on the English site, /fr/pricing on the French one. */
export function sitePath(locale: Locale, path: string) {
  if (locale !== "fr") return path;
  if (path === "/") return "/fr";
  if (path.startsWith("/#")) return `/fr${path.slice(1)}`;
  if (
    path === "/pricing" ||
    path.startsWith("/pricing") ||
    path === "/terms" ||
    path === "/privacy" ||
    path === "/refund"
  )
    return `/fr${path}`;
  return path;
}
