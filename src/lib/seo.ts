import type { Locale } from "./i18n";
import {
  OG_IMAGE,
  breadcrumbSchema,
  faqPageSchema,
  jsonLdScripts,
  productSchema,
  softwareApplicationSchema,
  webPageSchema,
} from "./schema";

const SITE = "https://twino.eiden-group.com";

const COPY: Record<string, Record<Locale, { title: string; desc: string }>> = {
  "/": {
    en: {
      title: "Twino - The work is ready. Get it approved.",
      desc: "Stage your client's feed, preview it as it will appear, and get approval from one link. No client account.",
    },
    fr: {
      title: "Twino - Le contenu est prêt. Faites-le valider.",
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
      desc: "The terms that govern Twino accounts, plans and payments.",
    },
    fr: {
      title: "Conditions d’utilisation - Twino",
      desc: "Les conditions qui encadrent les comptes, formules et paiements Twino.",
    },
  },
  "/privacy": {
    en: {
      title: "Privacy policy - Twino",
      desc: "How EIDEN GROUP handles personal data for Twino.",
    },
    fr: {
      title: "Politique de confidentialité - Twino",
      desc: "Comment EIDEN GROUP traite les données personnelles de Twino.",
    },
  },
  "/refund": {
    en: {
      title: "Refund policy - Twino",
      desc: "Refund and cancellation rules for Twino plans paid by card.",
    },
    fr: {
      title: "Politique de remboursement - Twino",
      desc: "Les règles de remboursement et d’annulation des formules Twino payées par carte.",
    },
  },
};

/** Title, description and hreflang links for a marketing page in one language. */
export function marketingHead(
  locale: Locale,
  path: "/" | "/pricing" | "/terms" | "/privacy" | "/refund",
) {
  const { title, desc } = COPY[path]![locale];
  const en = `${SITE}${path}`;
  const fr = `${SITE}/fr${path === "/" ? "" : path}`;
  const url = locale === "fr" ? fr : en;
  const isLegal = path === "/terms" || path === "/privacy" || path === "/refund";
  const schemas = isLegal
    ? [
        webPageSchema({ locale, path, title, description: desc }),
        breadcrumbSchema(locale, path, title.replace(" - Twino", "")),
      ]
    : [
        softwareApplicationSchema(locale),
        faqPageSchema(locale),
        ...(path === "/pricing" ? [productSchema(locale)] : []),
      ];

  return {
    meta: [
      { title },
      { name: "description", content: desc },
      {
        name: "robots",
        content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      },
      { name: "author", content: "EIDEN GROUP" },
      { name: "application-name", content: "Twino" },
      { name: "theme-color", content: "#FBFAF8" },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: isLegal ? "article" : "website" },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "Twino" },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:alt", content: "Twino, the social media approval studio" },
      { property: "og:locale", content: locale === "fr" ? "fr_FR" : "en_GB" },
      { property: "og:locale:alternate", content: locale === "fr" ? "en_GB" : "fr_FR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: desc },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [
      { rel: "canonical", href: url },
      { rel: "alternate", hrefLang: "en", href: en },
      { rel: "alternate", hrefLang: "fr", href: fr },
      { rel: "alternate", hrefLang: "x-default", href: en },
    ],
    scripts: jsonLdScripts(...schemas),
  };
}
