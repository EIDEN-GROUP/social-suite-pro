import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Official Twino monogram (Design System v2.1, "tw-mark"): the coral twin
 * offset behind, the charcoal viewfinder, five published tiles and one coral
 * staged slot. Geometry copied from the design system, do not redraw.
 */
export function TwinoMark({
  className,
  title,
  dark = false,
}: {
  className?: string;
  title?: string;
  dark?: boolean;
}) {
  // Inverted colours from the design system (.lg-dark) for charcoal surfaces.
  const frame = dark ? "#222222" : "#FFFFFF";
  const stroke = dark ? "#FFFFFF" : "#222222";
  const tile = dark ? "#4A4A48" : "#E0DFDC";
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="6 6 106 106"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <rect width="120" height="120" fill="#fff" />
          <rect x="6.5" y="20.5" width="89" height="89" rx="26.5" fill="#000" />
        </mask>
      </defs>
      <rect x="30" y="10" width="78" height="78" rx="22" fill="#FF5A36" mask={`url(#m${id})`} />
      <rect
        x="12"
        y="26"
        width="78"
        height="78"
        rx="22"
        strokeWidth="8"
        fill={frame}
        stroke={stroke}
      />
      <circle cx="70" cy="44.5" r="5.2" fill={stroke} />
      <g fill={tile}>
        <rect x="24.5" y="54.5" width="15" height="15" rx="3.8" />
        <rect x="43.5" y="54.5" width="15" height="15" rx="3.8" />
        <rect x="24.5" y="73.5" width="15" height="15" rx="3.8" />
        <rect x="43.5" y="73.5" width="15" height="15" rx="3.8" />
        <rect x="62.5" y="73.5" width="15" height="15" rx="3.8" />
      </g>
      <rect x="62.5" y="54.5" width="15" height="15" rx="3.8" fill="#FF5A36" />
    </svg>
  );
}

/** Lockup: monogram + lowercase "twino" in Twino Display, gap 0.3em (design system). */
export function TwinoLogo({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-[0.3em] leading-none", className)}>
      <TwinoMark className="h-[1.15em] w-[1.15em] shrink-0" dark={dark} />
      <span
        className={cn(
          "relative -top-[0.04em] font-logo font-bold lowercase tracking-[-0.045em]",
          dark ? "text-white" : "text-ink",
        )}
        style={{ fontFamily: "var(--font-logo)" }}
      >
        twino
      </span>
    </span>
  );
}
