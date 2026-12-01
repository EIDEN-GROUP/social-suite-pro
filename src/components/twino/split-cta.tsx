import { useRef } from "react";
import { ArrowRight, Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Twino pill CTA: a fully rounded pill with a round "knob" at the end that
 * holds an icon. On hover the knob turns and the icon
 * becomes a check, like an approval toggle switching on.
 */

export type PillTone = "coral" | "ink" | "peach" | "blush" | "white";

const TONE: Record<
  PillTone,
  { pill: string; hover: string; text: string; knob: string; icon: string; dot: string }
> = {
  coral: {
    pill: "bg-coral-strong",
    hover: "hover:bg-coral-hover",
    text: "text-white",
    knob: "bg-[#FFF4F0]",
    icon: "text-coral-strong",
    dot: "bg-coral-strong",
  },
  ink: {
    pill: "bg-ink",
    hover: "hover:bg-black",
    text: "text-white",
    knob: "bg-[#F6F2F0]",
    icon: "text-ink",
    dot: "bg-coral",
  },
  peach: {
    pill: "bg-[#FDA788]",
    hover: "hover:bg-[#FB9572]",
    text: "text-ink",
    knob: "bg-[#FFF4F0]",
    icon: "text-coral-text",
    dot: "bg-coral-strong",
  },
  blush: {
    pill: "bg-[#F0DCDB]",
    hover: "hover:bg-[#E6CBCA]",
    text: "text-ink",
    knob: "bg-white",
    icon: "text-ink",
    dot: "bg-coral",
  },
  white: {
    pill: "bg-white",
    hover: "hover:bg-[#FFF4F0]",
    text: "text-ink",
    knob: "bg-ink",
    icon: "text-white",
    dot: "bg-coral",
  },
};

const SIZE = {
  sm: {
    h: "h-11",
    knob: "h-9 w-9",
    icon: "h-4 w-4",
    pad: "pl-5 pr-1",
    text: "text-[15px]",
    dot: "h-1.5 w-1.5",
  },
  md: {
    h: "h-12",
    knob: "h-10 w-10",
    icon: "h-[18px] w-[18px]",
    pad: "pl-6 pr-1",
    text: "text-[15px]",
    dot: "h-1.5 w-1.5",
  },
  lg: {
    h: "h-14",
    knob: "h-12 w-12",
    icon: "h-5 w-5",
    pad: "pl-7 pr-1",
    text: "text-[16px]",
    dot: "h-2 w-2",
  },
} as const;

export type PillSize = keyof typeof SIZE;

/** Class string for the pill shell, so <button>s and <Link>s can share the look. */
/** Only two CTA colours exist: coral and black. Older tones map onto them. */
const only = (tone: PillTone): "coral" | "ink" =>
  tone === "coral" ? "coral" : tone === "white" ? "coral" : "ink";

export function pillClass(tone: PillTone = "ink", size: PillSize = "md", className?: string) {
  const t = TONE[only(tone)];
  const s = SIZE[size];
  return cn(
    "tw-pill group relative inline-flex items-center justify-between gap-4 rounded-full font-semibold transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(.16,1,.3,1)] hover:shadow-[0_14px_30px_-14px_rgba(34,34,34,0.45)] active:scale-[0.97] focus-visible:outline-offset-4 disabled:pointer-events-none disabled:opacity-55",
    s.h,
    s.pad,
    s.text,
    t.pill,
    t.hover,
    t.text,
    className,
  );
}

/** The knob: icon (arrow by default) that turns into a check on hover. */
export function PillKnob({
  tone = "ink",
  size = "md",
  icon: Icon = ArrowRight,
  busy = false,
}: {
  tone?: PillTone;
  size?: PillSize;
  icon?: LucideIcon;
  busy?: boolean;
}) {
  const t = TONE[only(tone)];
  const s = SIZE[size];
  return (
    <span
      aria-hidden
      className={cn(
        "tw-knob relative grid shrink-0 place-items-center rounded-full shadow-[inset_0_-2px_0_rgba(34,34,34,0.08)]",
        s.knob,
        t.knob,
        busy && "animate-spin",
      )}
    >
      <Icon className={cn("tw-knob-a absolute", s.icon, t.icon)} strokeWidth={2.25} />
      <Check className={cn("tw-knob-c absolute", s.icon, t.icon)} strokeWidth={3} />
    </span>
  );
}

function usePull<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  return {
    ref,
    onMouseMove: (e: React.MouseEvent<T>) => {
      const el = ref.current;
      if (
        !el ||
        !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 8;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 6;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    },
    onMouseLeave: () => {
      if (ref.current) ref.current.style.transform = "";
    },
  };
}

/** Primary CTA link (kept name for existing call sites). */
export function SplitCta({
  href,
  children,
  tone = "ink",
  size = "lg",
  icon,
  onClick,
  className,
}: {
  href: string;
  children: string;
  tone?: PillTone;
  size?: PillSize;
  icon?: LucideIcon | undefined;
  onClick?: (() => void) | undefined;
  className?: string | undefined;
}) {
  const pull = usePull<HTMLAnchorElement>();
  return (
    <a {...pull} href={href} onClick={onClick} className={pillClass(tone, size, className)}>
      <span className="tw-pill-label relative whitespace-nowrap">{children}</span>
      <PillKnob tone={tone} size={size} {...(icon ? { icon } : {})} />
    </a>
  );
}

/** Secondary CTA link: the same pill in a soft tone. */
export function GhostCta({
  href,
  children,
  onDark = false,
  size = "lg",
  className,
}: {
  href: string;
  children: string;
  onDark?: boolean;
  size?: PillSize;
  className?: string;
}) {
  return (
    <SplitCta href={href} tone={onDark ? "white" : "blush"} size={size} className={className}>
      {children}
    </SplitCta>
  );
}

/** Pill as a <button> for forms and actions in the app. */
export function PillButton({
  children,
  tone = "ink",
  size = "md",
  icon,
  busy = false,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: PillTone;
  size?: PillSize;
  icon?: LucideIcon;
  busy?: boolean;
}) {
  return (
    <button {...rest} className={pillClass(tone, size, className)}>
      <span className="tw-pill-label relative whitespace-nowrap">{children}</span>
      <PillKnob tone={tone} size={size} busy={busy} {...(icon ? { icon } : {})} />
    </button>
  );
}
