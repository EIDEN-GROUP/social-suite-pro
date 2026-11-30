import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useInView, useReducedMotion } from "./shared";

/* Generated Twino art (see the prompt list): drop files named hero-scene,
   card-preview, card-feedback, card-approval, card-share, footer-scene into
   src/assets/twino/art as .webp. Until a file exists its slot shows a fallback. */
const art = import.meta.glob<string>("/src/assets/twino/art/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export const artUrl = (name: string): string | undefined =>
  art[`/src/assets/twino/art/${name}.webp`];

export function ArtSlot({
  name,
  alt = "",
  className,
  fallback,
  eager = false,
}: {
  name: string;
  alt?: string;
  className?: string;
  fallback: React.ReactNode;
  eager?: boolean;
}) {
  const src = artUrl(name);
  if (!src) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}

/** Fallback hero scene: layered clay-like hills under a pale sky. */
export function Hills({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 800"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
      className={cn("h-full w-full", className)}
    >
      <defs>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0" />
          <feBlend in="SourceGraphic" mode="multiply" />
        </filter>
      </defs>
      <rect width="1440" height="800" fill="#DCEAF0" />
      <g filter="url(#grain)">
        <ellipse cx="260" cy="150" rx="120" ry="34" fill="#fff" opacity="0.8" />
        <ellipse cx="1120" cy="110" rx="160" ry="40" fill="#fff" opacity="0.7" />
        <path
          d="M0 430 C 240 330, 470 360, 700 410 S 1180 330, 1440 380 V 800 H 0Z"
          fill="#B9CFBC"
        />
        <path
          d="M0 520 C 300 430, 560 470, 820 520 S 1260 450, 1440 500 V 800 H 0Z"
          fill="#9DB8A0"
        />
        <path
          d="M0 610 C 360 540, 700 580, 980 620 S 1300 580, 1440 600 V 800 H 0Z"
          fill="#6F947C"
        />
        <path d="M0 690 C 420 640, 880 660, 1440 680 V 800 H 0Z" fill="#3E6B57" />
        {/* a few clay trees */}
        {[
          [120, 470, 1],
          [178, 482, 0.8],
          [1290, 430, 1.1],
          [1350, 445, 0.8],
        ].map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="-4" y="0" width="8" height="26" rx="3" fill="#5A4636" />
            <path d="M0 -70 C 26 -40, 30 -6, 0 4 C -30 -6, -26 -40, 0 -70Z" fill="#4F7F66" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/* Brand tiles for the footer field: mostly mist and white, a little charcoal,
   and coral as the "approved" signal. */
const TILE_COLORS = ["#E5E3DD", "#FFFFFF", "#F6F5F2", "#E0DFDC", "#222222", "#FFDCD1"];

/** Fallback footer scene: a field of logo grid tiles; every few seconds a tile turns coral. */
export function TileField({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const reduced = useReducedMotion();
  const cols = 36;
  const rows = 12;
  const base = useMemo(() => {
    // deterministic pseudo-random so server and client render the same field
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    return Array.from({ length: cols * rows }, () => {
      const r = rnd();
      return r < 0.06 ? "#FF5A36" : TILE_COLORS[Math.floor(rnd() * TILE_COLORS.length)]!;
    });
  }, []);
  const [lit, setLit] = useState<number[]>([]);

  useEffect(() => {
    if (!live || reduced) return;
    let k = 0;
    const id = window.setInterval(() => {
      k = (k * 31 + 17) % (cols * rows);
      setLit((l) => [...l.slice(-10), k]);
    }, 700);
    return () => clearInterval(id);
  }, [live, reduced]);

  return (
    <div ref={ref} aria-hidden className={cn("overflow-hidden [perspective:900px]", className)}>
      <div
        className="grid origin-top gap-[6px] p-2"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          transform: "rotateX(48deg) scale(1.35)",
        }}
      >
        {base.map((c, i) => (
          <span
            key={i}
            className="aspect-square rounded-[22%] shadow-[inset_0_-3px_0_rgba(34,34,34,0.12)] transition-colors duration-700"
            style={{ background: lit.includes(i) ? "#FF5A36" : c }}
          />
        ))}
      </div>
    </div>
  );
}
