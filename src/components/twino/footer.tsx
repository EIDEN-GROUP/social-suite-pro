import { ArrowUp, Mail } from "lucide-react";
import { TwinoLogo } from "./logo";
import { CONTACT_EMAIL } from "./cta";
import { SplitCta } from "./split-cta";
import { PlatformIcon, type Platform } from "./shared";
import { LangSwitch } from "./lang-switch";
import { sitePath, useL, useLocale } from "@/lib/i18n";

type Link = {
  label: string;
  fr?: string;
  href: string;
  platform?: Platform | "x";
  format?: "carousel" | "reel" | "story";
};
type Column = { title: string; titleFr: string; links: Link[] };

const TOP: Column[] = [
  {
    title: "Product",
    titleFr: "Produit",
    links: [
      { label: "Review workspace", fr: "Espace de validation", href: "/#product" },
      { label: "Previews", fr: "Aperçus", href: "/#features" },
      { label: "Feedback", fr: "Retours", href: "/#features" },
      { label: "Approvals", fr: "Validations", href: "/#features" },
      { label: "Share links", fr: "Liens de partage", href: "/#share" },
    ],
  },
  {
    title: "Platforms",
    titleFr: "Plateformes",
    links: [
      { label: "Instagram", href: "/#product", platform: "instagram" },
      { label: "TikTok", href: "/#product", platform: "tiktok" },
      { label: "Facebook", href: "/#product", platform: "facebook" },
      { label: "LinkedIn", href: "/#product", platform: "linkedin" },
      { label: "X", href: "/#product", platform: "x" },
    ],
  },
  {
    title: "Formats",
    titleFr: "Formats",
    links: [
      { label: "Carousels", fr: "Carrousels", href: "/#product", format: "carousel" },
      { label: "Reels", fr: "Reels", href: "/#product", format: "reel" },
      { label: "Stories", fr: "Stories", href: "/#product", format: "story" },
    ],
  },
  {
    title: "Company",
    titleFr: "Entreprise",
    links: [
      { label: "How it works", fr: "Comment ça marche", href: "/#how" },
      { label: "Pricing", fr: "Tarifs", href: "/pricing" },
      { label: "Log in", fr: "Se connecter", href: "/auth" },
      { label: "For agencies", fr: "Pour les agences", href: "/#features" },
      { label: "Contact us", fr: "Nous contacter", href: `mailto:${CONTACT_EMAIL}` },
    ],
  },
];

function pick(l: Link) {
  if (l.platform) window.dispatchEvent(new CustomEvent("tw-platform", { detail: l.platform }));
  if (l.format) window.dispatchEvent(new CustomEvent("tw-format", { detail: l.format }));
}

function Col({ col }: { col: Column }) {
  const L = useL();
  const locale = useLocale();
  const title = L(col.title, col.titleFr);
  return (
    <nav aria-label={title}>
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      <ul className="mt-4 space-y-1">
        {col.links.map((l) => (
          <li key={l.label}>
            <a
              href={sitePath(locale, l.href)}
              onClick={() => pick(l)}
              className="inline-flex min-h-[32px] items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-coral-text"
            >
              {l.platform && <PlatformIcon platform={l.platform} className="h-3.5 w-3.5" />}
              {L(l.label, l.fr ?? l.label)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  const L = useL();
  const locale = useLocale();
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-mist bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-14 sm:px-6 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 md:col-span-4 lg:col-span-1 lg:pr-10">
            <a
              href="#top"
              aria-label={L("Twino, back to top", "Twino, retour en haut")}
              className="inline-flex h-10 items-center text-[30px]"
            >
              <TwinoLogo />
            </a>
            <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed text-ink-2">
              {L(
                "Social media approval for agencies. Campaigns approved, chaos avoided.",
                "La validation social media pour les agences. Des campagnes validées, sans le chaos.",
              )}
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-ink transition-colors hover:text-coral-text"
            >
              <Mail className="h-4 w-4" aria-hidden /> {CONTACT_EMAIL}
            </a>
            <div className="mt-6">
              <SplitCta href="/auth?mode=signup" tone="ink" size="sm">
                {L("Start free", "Commencer gratuitement")}
              </SplitCta>
            </div>
          </div>
          {TOP.map((c) => (
            <Col key={c.title} col={c} />
          ))}
        </div>

        <div className="mt-14 flex flex-col-reverse items-start justify-between gap-4 border-t border-mist pt-6 sm:flex-row sm:items-center">
          <p className="text-[14px] text-slate">
            © {year} Twino. {L("All rights reserved.", "Tous droits réservés.")}
            <span className="mx-2 text-mist" aria-hidden>
              |
            </span>
            <a href={sitePath(locale, "/terms")} className="transition-colors hover:text-ink">
              {L("Terms", "CGU")}
            </a>
            <span className="mx-2 text-mist" aria-hidden>
              |
            </span>
            <a href={sitePath(locale, "/privacy")} className="transition-colors hover:text-ink">
              {L("Privacy", "Confidentialité")}
            </a>
          </p>
          <div className="flex items-center gap-2">
            <LangSwitch />
            <a
              href="#top"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-canvas px-4 text-[14px] font-medium text-ink transition-colors hover:bg-mist"
            >
              <ArrowUp className="h-4 w-4" aria-hidden /> {L("Back to top", "Haut de page")}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
