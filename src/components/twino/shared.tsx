import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Clock } from "lucide-react";
import { BrandIcon } from "./brand-icons";
import { cn } from "@/lib/utils";
import { useL } from "@/lib/i18n";

/* ------------------------------------------------------------------ images */

const files = import.meta.glob<string>("/src/assets/twino/img/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const url = (name: string) => files[`/src/assets/twino/img/${name}.webp`];
/** Public URL of a homepage photo crop, e.g. imgUrl("atlas-table-sq"). */
export const imgUrl = url;

export type Shot =
  | "atelier-portrait"
  | "atelier-rail"
  | "atelier-window"
  | "atlas-table"
  | "atlas-tea"
  | "atlas-barista"
  | "riad-pool"
  | "riad-arch"
  | "riad-tree"
  | "surf-rider"
  | "surf-town"
  | "surf-wave";

export const SHOT_ALT: Record<Shot, string> = {
  "atelier-portrait": "Silhouette of a woman against a sunset, in double exposure",
  "atelier-rail": "Model in sunglasses and a coral dress on a city street",
  "atelier-window": "Model in metal-frame sunglasses against a blue sky",
  "atlas-table": "Model with a red bob in tinted sunglasses",
  "atlas-tea": "Model in black sunglasses and a green blazer, hair in the wind",
  "atlas-barista": "Model with a side parting in grey wraparound sunglasses",
  "riad-pool": "Model in a cream shirt holding up oversized sunglasses",
  "riad-arch": "Model in black sunglasses with an orange scarf",
  "riad-tree": "Close-up of a model in black sunglasses, hair in the wind",
  "surf-rider": "Model in grey wraparound sunglasses against a red wall",
  "surf-town": "Close-up of a model with a red bob in tinted sunglasses",
  "surf-wave": "Close-up of a model in sunglasses on a city street",
};
export const SHOT_ALT_FR: Record<Shot, string> = {
  "atelier-portrait": "Silhouette de femme sur un coucher de soleil, en double exposition",
  "atelier-rail": "Mannequin en lunettes de soleil et robe corail dans une rue",
  "atelier-window": "Mannequin en lunettes de soleil à monture métal sur un ciel bleu",
  "atlas-table": "Mannequin au carré roux, lunettes de soleil teintées",
  "atlas-tea": "Mannequin en lunettes noires et blazer vert, cheveux au vent",
  "atlas-barista": "Mannequin à la raie sur le côté, lunettes enveloppantes grises",
  "riad-pool": "Mannequin en chemise crème tenant de grandes lunettes de soleil",
  "riad-arch": "Mannequin en lunettes noires avec un foulard orange",
  "riad-tree": "Gros plan d’un mannequin en lunettes noires, cheveux au vent",
  "surf-rider": "Mannequin en lunettes enveloppantes grises devant un mur rouge",
  "surf-town": "Gros plan d’un mannequin au carré roux, lunettes teintées",
  "surf-wave": "Gros plan d’un mannequin en lunettes de soleil dans une rue",
};

/** Landscape originals (960/640 px WebP) for wide frames. */
export function WidePhoto({
  name,
  alt,
  className,
  sizes = "(min-width: 1024px) 700px, 100vw",
}: {
  name: "atelier-nacre" | "maison-atlas" | "riad-zitoun" | "surf-taghazout";
  alt: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <img
      src={url(`${name}-wide`)}
      srcSet={`${url(`${name}-wide-sm`)} 640w, ${url(`${name}-wide`)} 960w`}
      sizes={sizes}
      width={960}
      height={742}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}

/**
 * Optimized, lazy-loaded photo. `sq` ships 240/480 px WebP, `45` a 480×600 WebP.
 * Pass `eager` only for the first screen.
 */
export function Photo({
  shot,
  ratio = "sq",
  sizes = "(min-width: 1024px) 160px, 33vw",
  eager = false,
  className,
  alt,
}: {
  shot: Shot;
  ratio?: "sq" | "45";
  sizes?: string;
  eager?: boolean;
  className?: string;
  alt?: string;
}) {
  const L = useL();
  const common = {
    alt: alt ?? L(SHOT_ALT[shot], SHOT_ALT_FR[shot]),
    loading: eager ? ("eager" as const) : ("lazy" as const),
    decoding: "async" as const,
    draggable: false,
    className: cn("h-full w-full object-cover", className),
  };
  if (ratio === "45") {
    return <img src={url(`${shot}-45`)} width={480} height={600} {...common} />;
  }
  return (
    <img
      src={url(`${shot}-sq`)}
      srcSet={`${url(`${shot}-sq-sm`)} 240w, ${url(`${shot}-sq`)} 480w`}
      sizes={sizes}
      width={480}
      height={480}
      {...common}
    />
  );
}

/* ------------------------------------------------------------------ status */

export type Status = "draft" | "review" | "changes" | "approved" | "scheduled";

export const STATUS_LABEL: Record<Status, string> = {
  draft: "Draft",
  review: "In review",
  changes: "Changes requested",
  approved: "Approved",
  scheduled: "Scheduled",
};
export const STATUS_LABEL_FR: Record<Status, string> = {
  draft: "Brouillon",
  review: "En validation",
  changes: "Modifications demandées",
  approved: "Validé",
  scheduled: "Programmé",
};

const STATUS_STYLE: Record<Status, string> = {
  draft: "bg-canvas text-ink-2",
  review: "bg-pending-soft text-pending-ink",
  changes: "bg-danger-soft text-danger-ink",
  approved: "bg-success-soft text-success-ink",
  scheduled: "bg-canvas text-ink",
};

/** Status is always written; colour only helps (design system principle 05). */
export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const L = useL();
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors duration-200",
        STATUS_STYLE[status],
        className,
      )}
    >
      {status === "approved" ? (
        <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden />
      ) : status === "scheduled" ? (
        <Clock className="h-3 w-3" aria-hidden />
      ) : (
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {L(STATUS_LABEL[status], STATUS_LABEL_FR[status])}
    </span>
  );
}

/* --------------------------------------------------------------- platforms */

export type Platform = "instagram" | "tiktok" | "linkedin" | "facebook";

export const PLATFORM: Record<Platform, { label: string; color: string }> = {
  instagram: { label: "Instagram", color: "#E1306C" },
  tiktok: { label: "TikTok", color: "#111111" },
  linkedin: { label: "LinkedIn", color: "#0A66C2" },
  facebook: { label: "Facebook", color: "#1877F2" },
};

/** Platform colour only as an 8 px square beside its name (design system rule). */
export function PlatformMark({ platform, className }: { platform: Platform; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-slate", className)}>
      <span
        aria-hidden
        className="h-2 w-2 rounded-[2px]"
        style={{ background: PLATFORM[platform].color }}
      />
      {PLATFORM[platform].label}
    </span>
  );
}

/* -------------------------------------------------------------------- hooks */

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** True while the element is on screen and the tab is visible. Used to pause loops. */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = "0px") {
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin });
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref, rootMargin]);
  return inView && visible;
}

/** Becomes true once, the first time the element scrolls into view. */
export function useSeenOnce<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen] as const;
}

/* ------------------------------------------------------------------ layout */

export function Container({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-6", className)}>
      {children}
    </div>
  );
}

export const btn = {
  coral:
    "inline-flex h-11 items-center justify-center gap-2 rounded-btn bg-coral-strong px-5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(212,61,26,0.55)] transition-[background-color,transform] duration-150 hover:bg-coral-hover active:scale-[0.98]",
  primary:
    "inline-flex h-11 items-center justify-center gap-2 rounded-btn bg-ink px-5 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#3a3a38] active:scale-[0.98] disabled:pointer-events-none disabled:bg-[#eeeeec] disabled:text-[#a3a29e]",
  outline:
    "inline-flex h-11 items-center justify-center gap-2 rounded-btn border border-mist bg-white px-5 text-sm font-semibold text-ink transition-[background-color,border-color,transform] duration-150 hover:border-[#d9d8d3] hover:bg-canvas active:scale-[0.98]",
  approve:
    "inline-flex h-11 items-center justify-center gap-2 rounded-btn bg-coral-strong px-5 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-coral-hover active:scale-[0.98]",
  ghost:
    "inline-flex h-10 items-center justify-center gap-2 rounded-btn px-3 text-sm font-medium text-ink-2 transition-colors duration-150 hover:bg-canvas hover:text-ink",
};

/** Section heading block: one size, left-aligned, used by every section. */
export function SectionHead({
  id,
  kicker,
  title,
  lede,
  className,
}: {
  id: string;
  kicker?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      {kicker && (
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-slate">{kicker}</p>
      )}
      <h2
        id={id}
        className="mt-3 text-[2rem] font-semibold leading-[1.05] text-ink sm:text-[2.5rem] lg:text-[3rem]"
      >
        {title}
      </h2>
      {lede && (
        <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">{lede}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------- mockup details */

/** Three short coral strokes, the "spark" accent used beside cards in the mockup. */
export function Sparks({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={cn("h-10 w-10 text-coral", className)}>
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M8 4l3 11" />
        <path d="M22 9l-7 9" />
        <path d="M33 22l-12 1" />
      </g>
    </svg>
  );
}

/** Official platform mark in its brand colours (see brand-icons.tsx). */
export function PlatformIcon({
  platform,
  className,
}: {
  platform: Platform | "x";
  className?: string;
}) {
  return <BrandIcon id={platform} className={cn("h-4 w-4", className)} />;
}

/** Scale a fixed-size composition down to its container width (never up). */
export function useFitScale<T extends HTMLElement>(designWidth: number) {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setScale(Math.min(1, e.contentRect.width / designWidth));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [designWidth]);
  return [ref, scale] as const;
}

/**
 * Scroll reveals for [data-reveal] elements. Only elements below the fold at
 * load get hidden (.rv), then shown once (.in). Put data-reveal on wrappers
 * whose className React never changes.
 */
export function useReveals() {
  useEffect(() => {
    const vh = window.innerHeight;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    for (const el of els) {
      if (el.getBoundingClientRect().top > vh * 0.92) {
        el.classList.add("rv");
        io.observe(el);
      } else el.classList.add("in");
    }
    return () => io.disconnect();
  }, []);
}

/** 0..1 progress of an element through the viewport (0 = top enters bottom, 1 = bottom leaves top). */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const total = r.height + window.innerHeight;
        setP(Math.min(1, Math.max(0, (window.innerHeight - r.top) / total)));
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return [ref, p] as const;
}
