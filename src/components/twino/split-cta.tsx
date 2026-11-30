import { useRef } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "ink" | "coral" | "white";

const TONE: Record<Tone, { part: string; fill: string; text: string; hoverText: string }> = {
  ink: { part: "bg-ink", fill: "bg-coral-strong", text: "text-white", hoverText: "text-white" },
  coral: { part: "bg-coral-strong", fill: "bg-ink", text: "text-white", hoverText: "text-white" },
  white: { part: "bg-white", fill: "bg-ink", text: "text-ink", hoverText: "text-white" },
};

const fine = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Shared hover physics: magnetic lean + fill that grows from the cursor's entry point. */
function useHoverFx<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const origin = (e: React.MouseEvent<T>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--fx", `${e.clientX - r.left}px`);
    el.style.setProperty("--fy", `${e.clientY - r.top}px`);
  };
  return {
    ref,
    onMouseEnter: origin,
    onMouseLeave: (e: React.MouseEvent<T>) => {
      origin(e);
      if (ref.current) ref.current.style.transform = "";
    },
    onMouseMove: (e: React.MouseEvent<T>) => {
      const el = ref.current;
      if (!el || !fine()) return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 12;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 10;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    },
  };
}

/** Each letter rolls up and a copy rolls in from below, in a quick wave. */
function Roll({ text }: { text: string }) {
  const chars = Array.from(text);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="tw-roll relative inline-flex overflow-hidden" aria-hidden>
        {chars.map((c, i) => (
          <span
            key={i}
            className="tw-roll-c relative inline-block"
            style={{ ["--i" as string]: i }}
          >
            <span className="block">{c === " " ? " " : c}</span>
            <span className="absolute left-0 top-full block">{c === " " ? " " : c}</span>
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * Primary CTA: icon block + label pill. On hover the halves close up, a fill
 * blooms from the cursor, the label rolls and the arrow fires.
 */
export function SplitCta({
  href,
  children,
  tone = "ink",
  size = "lg",
  onClick,
  className,
}: {
  href: string;
  children: string;
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  className?: string;
}) {
  const fx = useHoverFx<HTMLAnchorElement>();
  const t = TONE[tone];
  const h = size === "lg" ? "h-14" : size === "md" ? "h-12" : "h-11";
  const sq = size === "lg" ? "w-14" : size === "md" ? "w-12" : "w-11";
  const pad = size === "sm" ? "px-4 text-[15px] rounded-[12px]" : "px-6 text-[16px]";

  return (
    <a
      {...fx}
      href={href}
      onClick={onClick}
      className={cn(
        "tw-cta group relative inline-flex items-stretch gap-1 rounded-[16px] transition-[transform,gap] duration-300 ease-[cubic-bezier(.16,1,.3,1)] hover:gap-0 active:scale-x-[1.03] active:scale-y-[0.94] focus-visible:outline-offset-4",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden rounded-[16px] transition-[border-radius,background-color] duration-300 group-hover:rounded-r-[4px]",
          size === "sm" && "rounded-[12px]",
          h,
          sq,
          t.part,
          t.text,
        )}
      >
        <Plus className="h-5 w-5 transition-[transform,opacity] duration-300 group-hover:rotate-[135deg] group-hover:scale-50 group-hover:opacity-0" />
        <ArrowRight className="tw-fire absolute h-5 w-5" />
      </span>
      <span
        className={cn(
          "relative inline-flex items-center overflow-hidden rounded-[16px] font-semibold transition-[border-radius] duration-300 group-hover:rounded-l-[4px]",
          pad,
          h,
          t.part,
          t.text,
        )}
      >
        <span aria-hidden className={cn("tw-bloom", t.fill)} />
        <span
          className={cn(
            "relative whitespace-nowrap transition-colors duration-300",
            tone === "white" && "group-hover:text-white",
          )}
        >
          <Roll text={children} />
        </span>
      </span>
    </a>
  );
}

/** Secondary CTA: outlined, fill blooms from the cursor, label rolls, arrow fires. */
export function GhostCta({
  href,
  children,
  onDark = false,
  className,
}: {
  href: string;
  children: string;
  onDark?: boolean;
  className?: string;
}) {
  const fx = useHoverFx<HTMLAnchorElement>();
  return (
    <a
      {...fx}
      href={href}
      className={cn(
        "tw-cta group relative inline-flex h-14 items-center gap-2 overflow-hidden rounded-[16px] px-6 text-[16px] font-semibold transition-[transform,color] duration-300 ease-[cubic-bezier(.16,1,.3,1)] active:scale-[0.97]",
        onDark
          ? "bg-white text-ink hover:text-white"
          : "border border-mist bg-white text-ink hover:text-white",
        className,
      )}
    >
      <span aria-hidden className="tw-bloom bg-ink" />
      <span className="relative">
        <Roll text={children} />
      </span>
      <span className="relative grid h-5 w-5 place-items-center overflow-hidden" aria-hidden>
        <ArrowRight className="tw-fire tw-fire-rest h-4 w-4" />
      </span>
    </a>
  );
}
