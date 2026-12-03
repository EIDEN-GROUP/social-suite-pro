import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import {
  browserPrefersFrench,
  readLangCookie,
  saveLocale,
  sitePath,
  useLocale,
  type Locale,
} from "@/lib/i18n";

/** Where this page lives in the other language (/pricing <-> /fr/pricing). */
function counterpart(pathname: string, to: Locale) {
  const path = pathname.replace(/^\/fr(?=\/|$)/, "") || "/";
  return sitePath(to, path);
}

/** EN / FR pill for the marketing navbar and footer. */
export function LangSwitch({ className, dark }: { className?: string; dark?: boolean }) {
  const locale = useLocale();
  const { pathname } = useLocation();
  return (
    <div
      role="group"
      aria-label={locale === "fr" ? "Langue" : "Language"}
      className={cn(
        "inline-flex h-10 items-center gap-0.5 rounded-full p-1 text-[13px] font-semibold",
        dark ? "bg-white/10" : "bg-canvas",
        className,
      )}
    >
      <Globe
        className={cn("ml-1.5 mr-1 h-4 w-4", dark ? "text-white/60" : "text-slate")}
        aria-hidden
      />
      {(["en", "fr"] as const).map((l) => (
        <a
          key={l}
          href={counterpart(pathname, l)}
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={(e) => {
            e.preventDefault();
            if (l === locale) return;
            saveLocale(l);
            window.location.assign(counterpart(pathname, l) + window.location.hash);
          }}
          className={cn(
            "grid h-8 min-w-9 cursor-pointer place-items-center rounded-full px-2 uppercase transition-colors",
            l === locale
              ? dark
                ? "bg-white text-ink"
                : "bg-white text-ink shadow-[0_1px_2px_rgba(34,34,34,0.08)]"
              : dark
                ? "text-white/70 hover:text-white"
                : "text-ink-2 hover:text-ink",
          )}
        >
          {l}
        </a>
      ))}
    </div>
  );
}

/**
 * On the French site, remember French so the sign-up and the app follow.
 * On the English site, a French browser with no saved choice is offered /fr once.
 */
export function useSiteLanguage() {
  const locale = useLocale();
  const [offer, setOffer] = useState(false);
  useEffect(() => {
    const saved = readLangCookie();
    if (locale === "fr" && saved !== "fr") saveLocale("fr");
    if (locale === "en" && !saved && browserPrefersFrench()) setOffer(true);
  }, [locale]);
  return { offer, dismiss: () => (saveLocale("en"), setOffer(false)) };
}

/** Small bottom card: "Ce site existe en français." Shown once to French browsers. */
export function FrenchOffer() {
  const { offer, dismiss } = useSiteLanguage();
  if (!offer) return null;
  return (
    <div
      lang="fr"
      role="dialog"
      aria-label="Version française"
      className="tw-arrive fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-[460px] items-center gap-3 rounded-[20px] bg-ink p-3 pl-5 text-white shadow-[var(--shadow-floating)] sm:bottom-6"
    >
      <p className="flex-1 text-[14px] leading-snug">Twino existe aussi en français.</p>
      <button
        type="button"
        onClick={dismiss}
        className="h-10 rounded-full px-3 text-[13px] font-semibold text-white/70 hover:text-white"
      >
        Rester en anglais
      </button>
      <a
        href={sitePath("fr", window.location.pathname) + window.location.hash}
        onClick={() => saveLocale("fr")}
        className="inline-flex h-10 items-center rounded-full bg-coral-strong px-4 text-[13px] font-semibold text-white hover:bg-coral"
      >
        Voir en français
      </a>
    </div>
  );
}
