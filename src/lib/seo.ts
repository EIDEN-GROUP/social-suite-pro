import type { Locale } from "./i18n";

export type MarketingPath = "/" | "/pricing" | "/terms" | "/privacy";

const SITE = "https://simulator.eiden-group.com";

const COPY: Record<string, Record<Locale, { title: string; desc: string }>> = {
  "/": {
    en: {
      title: "Twino — The work is ready. Get it approved.",
      desc: "Stage your client's feed, preview it as it will appear, and get approval from one link. No client account.",
    },
    fr: {
      title: "Twino — Le contenu est prêt. Faites-le valider.",
      desc: "Montrez à vos clients leur feed tel qu’il sera publié et obtenez leur validation depuis un seul lien. Sans compte client.",
    },
  },
  "/pricing": {
    en: {
      title: "Pricing - Twino",
      desc: "Plans per client room for agencies and freelancers. Start free, try Studio for 14 days, prices in MAD or EUR excluding VAT.",
    },
    fr: {
      title: "Tarifs - Twino",
      desc: "Des formules par espace client pour les agences et les freelances. Commencez gratuitement, essayez Studio 14 jours. Prix en MAD ou en euros, HT.",
    },
  },
  "/terms": {
    en: {
      title: "Terms of service - Twino",
      desc: "The terms that apply to the Twino website, app and client rooms.",
    },
    fr: {
      title: "Conditions générales d’utilisation - Twino",
      desc: "Les conditions qui s’appliquent au site Twino, à l’application et aux espaces client.",
    },
  },
  "/privacy": {
    en: {
      title: "Privacy policy - Twino",
      desc: "What personal data Twino handles, why, who sees it and how to use your rights under Moroccan law 09-08.",
    },
    fr: {
      title: "Politique de confidentialité - Twino",
      desc: "Les données personnelles traitées par Twino, pourquoi, qui y a accès et comment exercer vos droits (loi 09-08).",
    },
  },
};

/** Title, description and hreflang links for a marketing page in one language. */
export function marketingHead(locale: Locale, path: MarketingPath) {
  const { title, desc } = COPY[path]![locale];
  const en = `${SITE}${path}`;
  const fr = `${SITE}/fr${path === "/" ? "" : path}`;
  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: locale === "fr" ? "fr_FR" : "en_GB" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: locale === "fr" ? fr : en },
      { rel: "alternate", hrefLang: "en", href: en },
      { rel: "alternate", hrefLang: "fr", href: fr },
      { rel: "alternate", hrefLang: "x-default", href: en },
    ],
  };
}
