import { FAQ_ITEMS } from "@/lib/faq";
import type { Locale } from "@/lib/i18n";

/**
 * JSON-LD for search engines and answer engines (GEO/AEO/AIO). All copy is
 * derived from what the pages already say; nothing here changes the visible UI.
 */

export const SITE = "https://twino.eiden-group.com";
export const OG_IMAGE = `${SITE}/og/twino.jpg`;

const ORG_ID = `${SITE}/#organization`;
const SITE_ID = `${SITE}/#website`;
const APP_ID = `${SITE}/#software`;

const DESCRIPTION = {
  en: "Present social campaigns exactly as they will appear and get them approved from one link. Twino is the social media review and approval studio for agencies and freelancers.",
  fr: "Montrez vos campagnes telles qu’elles seront publiées et faites-les valider depuis un seul lien. Twino est le studio de validation social media pour les agences et les freelances.",
};

const PLANS = [
  { name: "Free", price: "0", url: `${SITE}/pricing` },
  { name: "Solo", price: "24", url: `${SITE}/pricing` },
  { name: "Studio", price: "79", url: `${SITE}/pricing` },
  { name: "Agency", price: "169", url: `${SITE}/pricing` },
  { name: "Network", price: "299", url: `${SITE}/pricing` },
];

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Twino",
    legalName: "EIDEN GROUP",
    url: SITE,
    logo: `${SITE}/email/twino-icon.png`,
    email: "contact@eiden-group.com",
    telephone: "+212777777428",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Agadir Bay, Technopole 1, Bloc B101",
      addressLocality: "Agadir",
      postalCode: "80000",
      addressCountry: "MA",
    },
    areaServed: ["MA", "Worldwide"],
    sameAs: [
      "https://www.linkedin.com/company/eiden-group/",
      "https://www.instagram.com/eiden.group/",
      "https://www.facebook.com/eiden.group/",
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "contact@eiden-group.com",
        telephone: "+212777777428",
        availableLanguage: ["English", "French", "Arabic"],
      },
    ],
  };
}

export function webSiteSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE_ID,
    url: locale === "fr" ? `${SITE}/fr` : SITE,
    name: "Twino",
    description: DESCRIPTION[locale],
    inLanguage: locale === "fr" ? ["fr", "en"] : ["en", "fr"],
    publisher: { "@id": ORG_ID },
  };
}

export function softwareApplicationSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": APP_ID,
    name: "Twino",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Social media approval and review",
    operatingSystem: "Web",
    url: SITE,
    description: DESCRIPTION[locale],
    inLanguage: locale === "fr" ? ["fr", "en"] : ["en", "fr"],
    publisher: { "@id": ORG_ID },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "EUR",
      lowPrice: "0",
      highPrice: "299",
      offerCount: String(PLANS.length),
      url: `${SITE}/pricing`,
      offers: PLANS.map((plan) => ({
        "@type": "Offer",
        name: plan.name,
        price: plan.price,
        priceCurrency: "EUR",
        url: plan.url,
        availability: "https://schema.org/InStock",
      })),
    },
    featureList: [
      "Client review rooms",
      "Instagram, TikTok, Facebook, LinkedIn and X previews",
      "Comments and one-tap approvals",
      "Review links without client accounts",
      "Schedule and publish approved posts",
      "Analytics and monthly client reports",
    ],
  };
}

export function faqPageSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale === "fr" ? "fr" : "en",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: locale === "fr" ? item.qFr : item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: locale === "fr" ? item.aFr : item.a,
      },
    })),
  };
}

export function productSchema(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Twino",
    description: DESCRIPTION[locale],
    brand: { "@type": "Brand", name: "Twino" },
    category: "Social media approval software",
    url: `${SITE}/pricing`,
    image: OG_IMAGE,
    offers: PLANS.map((plan) => ({
      "@type": "Offer",
      name: plan.name,
      price: plan.price,
      priceCurrency: "EUR",
      url: plan.url,
      availability: "https://schema.org/InStock",
    })),
  };
}

export function webPageSchema(args: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
}) {
  const url = args.locale === "fr" ? `${SITE}/fr${args.path}` : `${SITE}${args.path}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: args.title,
    description: args.description,
    inLanguage: args.locale === "fr" ? "fr" : "en",
    isPartOf: { "@id": SITE_ID },
    about: { "@id": APP_ID },
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbSchema(locale: Locale, path: string, name: string) {
  const home = locale === "fr" ? `${SITE}/fr` : SITE;
  const url = locale === "fr" ? `${SITE}/fr${path}` : `${SITE}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: locale === "fr" ? "Accueil" : "Home", item: home },
      { "@type": "ListItem", position: 2, name, item: url },
    ],
  };
}

/** Head scripts helper: TanStack Router serialises each script into <head>. */
export function jsonLdScripts(...schemas: object[]) {
  return schemas.map((schema) => ({
    type: "application/ld+json",
    children: JSON.stringify(schema),
  }));
}
