import { ArrowUp, Mail } from "lucide-react";
import { TwinoLogo } from "./logo";
import { CONTACT_EMAIL } from "./cta";
import { SplitCta } from "./split-cta";
import { PlatformIcon, type Platform } from "./shared";

type Link = {
  label: string;
  href: string;
  platform?: Platform | "x";
  format?: "carousel" | "reel" | "story";
};
type Column = { title: string; links: Link[] };

const TOP: Column[] = [
  {
    title: "Product",
    links: [
      { label: "Review workspace", href: "/#product" },
      { label: "Previews", href: "/#features" },
      { label: "Feedback", href: "/#features" },
      { label: "Approvals", href: "/#features" },
      { label: "Share links", href: "/#share" },
    ],
  },
  {
    title: "Platforms",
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
    links: [
      { label: "Carousels", href: "/#product", format: "carousel" },
      { label: "Reels", href: "/#product", format: "reel" },
      { label: "Stories", href: "/#product", format: "story" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "Pricing", href: "/pricing" },
      { label: "Log in", href: "/auth" },
      { label: "For agencies", href: "/#features" },
      { label: "Contact us", href: `mailto:${CONTACT_EMAIL}` },
    ],
  },
];

function pick(l: Link) {
  if (l.platform) window.dispatchEvent(new CustomEvent("tw-platform", { detail: l.platform }));
  if (l.format) window.dispatchEvent(new CustomEvent("tw-format", { detail: l.format }));
}

function Col({ col }: { col: Column }) {
  return (
    <nav aria-label={col.title}>
      <h3 className="text-[14px] font-semibold text-ink">{col.title}</h3>
      <ul className="mt-4 space-y-1">
        {col.links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              onClick={() => pick(l)}
              className="inline-flex min-h-[32px] items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-coral-text"
            >
              {l.platform && <PlatformIcon platform={l.platform} className="h-3.5 w-3.5" />}
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-mist bg-white">
      <div className="mx-auto w-full max-w-[1320px] px-4 pb-8 pt-14 sm:px-6 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 md:col-span-4 lg:col-span-1 lg:pr-10">
            <a
              href="#top"
              aria-label="Twino, back to top"
              className="inline-flex h-10 items-center text-[30px]"
            >
              <TwinoLogo />
            </a>
            <p className="mt-4 max-w-[300px] text-[15px] leading-relaxed text-ink-2">
              Social media approval for agencies. Campaigns approved, chaos avoided.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-ink transition-colors hover:text-coral-text"
            >
              <Mail className="h-4 w-4" aria-hidden /> {CONTACT_EMAIL}
            </a>
            <div className="mt-6">
              <SplitCta href="/auth?mode=signup" tone="ink" size="sm">
                Start free
              </SplitCta>
            </div>
          </div>
          {TOP.map((c) => (
            <Col key={c.title} col={c} />
          ))}
        </div>

        <div className="mt-14 flex flex-col-reverse items-start justify-between gap-4 border-t border-mist pt-6 sm:flex-row sm:items-center">
          <p className="text-[14px] text-slate">© {year} Twino. All rights reserved.</p>
          <a
            href="#top"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-canvas px-4 text-[14px] font-medium text-ink transition-colors hover:bg-mist"
          >
            <ArrowUp className="h-4 w-4" aria-hidden /> Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
