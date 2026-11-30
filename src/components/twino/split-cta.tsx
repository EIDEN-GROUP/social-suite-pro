import { useRef } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "ink" | "coral" | "white";

const TONE: Record<Tone, { part: string; sweep: string; text: string; hoverText: string }> = {
  ink: {
    part: "bg-ink",
    sweep: "bg-coral-strong",
    text: "text-white",
    hoverText: "group-hover:text-white",
  },
  coral: {
    part: "bg-coral-strong",
    sweep: "bg-ink",
    text: "text-white",
    hoverText: "group-hover:text-white",
  },
  white: {
    part: "bg-white",
    sweep: "bg-ink",
    text: "text-ink",
    hoverText: "group-hover:text-white",
  },
};

/**
 * Two-part CTA: an icon block and a label pill that close up into one shape
 * on hover while a fill sweeps across. Leans toward the cursor on fine pointers.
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
  children: React.ReactNode;
  tone?: Tone;
  size?: "md" | "lg";
  onClick?: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const t = TONE[tone];
  const h = size === "lg" ? "h-14" : "h-12";
  const sq = size === "lg" ? "w-14" : "w-12";

  const onMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 10;
    const y = ((e.clientY - r.top) / r.height - 0.5) * 8;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <a
      ref={ref}
      href={href}
      onClick={onClick}
      onMouseMove={onMove}
      onMouseLeave={reset}
      className={cn(
        "group relative inline-flex items-stretch gap-1 rounded-[16px] transition-[transform,gap] duration-300 ease-[cubic-bezier(.16,1,.3,1)] hover:gap-0 active:scale-[0.97] focus-visible:outline-offset-4",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden rounded-[16px] transition-[border-radius] duration-300 group-hover:rounded-r-[4px]",
          h,
          sq,
          t.part,
          t.text,
        )}
      >
        <Plus className="h-5 w-5 transition-[transform,opacity] duration-300 group-hover:rotate-90 group-hover:opacity-0" />
        <ArrowRight className="absolute h-5 w-5 -translate-x-3 opacity-0 transition-[transform,opacity] duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
      </span>
      <span
        className={cn(
          "relative inline-flex items-center overflow-hidden rounded-[16px] px-6 text-[16px] font-semibold transition-[border-radius,color] duration-300 group-hover:rounded-l-[4px]",
          h,
          t.part,
          t.text,
          t.hoverText,
        )}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 origin-left scale-x-0 transition-transform duration-[450ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100",
            t.sweep,
          )}
        />
        <span className="relative whitespace-nowrap">{children}</span>
      </span>
    </a>
  );
}
