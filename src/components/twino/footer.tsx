import { ArrowUp, Mail } from "lucide-react";
import { TwinoLogo } from "./logo";
import { CONTACT_EMAIL } from "./cta";
import { ArtSlot, TileField } from "./art";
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
      { label: "Review workspace", href: "#product" },
      { label: "Previews", href: "#features" },
      { label: "Feedback", href: "#features" },
      { label: "Approvals", href: "#features" },
      { label: "Share links", href: "#share" },
    ],
  },
  {
    title: "Platforms",
    links: [
      { label: "Instagram", href: "#product", platform: "instagram" },
      { label: "TikTok", href: "#product", platform: "tiktok" },
      { label: "Facebook", href: "#product", platform: "facebook" },
      { label: "LinkedIn", href: "#product", platform: "linkedin" },
      { label: "X", href: "#product", platform: "x" },
    ],
  },
  {
    title: "Formats",
    links: [
      { label: "Carousels", href: "#product", format: "carousel" },
      { label: "Reels", href: "#product", format: "reel" },
      { label: "Stories", href: "#product", format: "story" },
    ],
  },
  {
    title: "How it works",
    links: [
      { label: "Drop it", href: "#how" },
      { label: "Show it", href: "#how" },
      { label: "Ship it", href: "#how" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "For agencies", href: "#audience" },
      { label: "Contact us", href: `mailto:${CONTACT_EMAIL}` },
      { label: "Try the simulator", href: "#product" },
    ],
  },
];

const MADE_FOR: Column = {
  title: "Made for",
  links: [
    { label: "Creative agencies", href: "#audience" },
    { label: "Social teams", href: "#audience" },
    { label: "Freelancers", href: "#audience" },
    { label: "Clients", href: "#audience" },
  ],
};

function pick(l: Link) {
  if (l.platform) window.dispatchEvent(new CustomEvent("tw-platform", { detail: l.platform }));
  if (l.format) window.dispatchEvent(new CustomEvent("tw-format", { detail: l.format }));
}

function Col({ col }: { col: Column }) {
  return (
    <nav aria-label={col.title}>
      <h3 className="font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-ink">
        {col.title}
      </h3>
      <ul className="mt-4">
        {col.links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              onClick={() => pick(l)}
              className="inline-flex min-h-[34px] items-center gap-2 text-[15px] text-ink-2 transition-colors hover:text-ink"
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

const square =
  "grid h-11 w-11 place-items-center rounded-[10px] bg-[#e9e8e3] text-ink transition-colors duration-150 hover:bg-[#dedcd6]";

/** Clay-style footer card resting on the clay tile-pit scene. */
export function Footer() {
  return (
    <footer className="relative overflow-hidden pt-[180px] sm:pt-[260px]">
      <div className="absolute inset-0 bg-[#DCEAF0]">
        <ArtSlot
          name="footer-scene"
          className="origin-bottom scale-[1.75] object-[50%_100%] sm:scale-[1.55]"
          fallback={<TileField className="absolute inset-x-0 bottom-0 top-[10%]" />}
        />
      </div>
      <div className="relative mx-auto w-[calc(100%-24px)] max-w-[1272px] rounded-t-[28px] bg-canvas px-6 pb-8 pt-10 sm:px-10 lg:px-14 lg:pt-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-5">
          {TOP.map((c) => (
            <Col key={c.title} col={c} />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-6 md:grid-cols-3 lg:mt-14 lg:grid-cols-5">
          <Col col={MADE_FOR} />
        </div>

        <div className="mt-12 grid grid-cols-1 items-center gap-6 border-t border-[#dedcd6] pt-8 md:grid-cols-[1fr_auto_1fr]">
          <a
            href="#top"
            className="inline-flex h-10 items-center text-[30px]"
            aria-label="Twino, back to top"
          >
            <TwinoLogo />
          </a>
          <p className="text-[15px] leading-relaxed text-ink md:text-center">
            © {new Date().getFullYear()} Twino
            <br />
            Campaigns approved. Chaos avoided.
          </p>
          <div className="flex gap-2 md:justify-end">
            <a href={`mailto:${CONTACT_EMAIL}`} aria-label="Email Twino" className={square}>
              <Mail className="h-5 w-5" aria-hidden />
            </a>
            <a href="#top" aria-label="Back to top" className={square}>
              <ArrowUp className="h-5 w-5" aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
