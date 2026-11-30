import { cn } from "@/lib/utils";

type Kind = "sparks" | "arrow" | "arrow-down" | "loop" | "squiggle" | "burst" | "circle";

const PATHS: Record<Kind, { vb: string; d: string[] }> = {
  sparks: { vb: "0 0 60 60", d: ["M14 6l5 16", "M34 12l-10 13", "M50 32l-17 2"] },
  arrow: { vb: "0 0 120 70", d: ["M8 60 C 30 14, 84 8, 108 36", "M92 38 L110 38 L106 20"] },
  "arrow-down": { vb: "0 0 70 120", d: ["M50 8 C 10 30, 14 76, 36 108", "M22 96 L36 110 L46 92"] },
  loop: {
    vb: "0 0 140 60",
    d: [
      "M6 40 C 30 40, 40 10, 60 14 C 80 18, 66 46, 52 40 C 40 34, 70 10, 96 22 C 112 30, 120 34, 134 30",
    ],
  },
  squiggle: { vb: "0 0 120 30", d: ["M4 18 C 16 6, 26 28, 38 16 S 60 6, 72 18 S 96 28, 116 12"] },
  burst: {
    vb: "0 0 60 60",
    d: [
      "M30 4v12",
      "M30 44v12",
      "M4 30h12",
      "M44 30h12",
      "M11 11l8 8",
      "M41 41l8 8",
      "M49 11l-8 8",
      "M19 41l-8 8",
    ],
  },
  circle: {
    vb: "0 0 160 70",
    d: ["M150 30 C 148 8, 30 2, 12 26 C -2 46, 60 66, 120 58 C 150 52, 156 38, 140 22"],
  },
};

/**
 * Hand-drawn coral marks that draw themselves in when their section reveals.
 * Purely decorative: aria-hidden, no pointer events.
 */
export function Doodle({
  kind,
  className,
  delay = 300,
  tone = "coral",
}: {
  kind: Kind;
  className?: string;
  delay?: number;
  tone?: "coral" | "ink" | "white";
}) {
  const p = PATHS[kind];
  return (
    <span
      data-reveal="draw"
      aria-hidden
      className={cn(
        "pointer-events-none absolute block",
        tone === "coral" ? "text-coral" : tone === "ink" ? "text-ink" : "text-white",
        className,
      )}
    >
      <svg viewBox={p.vb} className="h-full w-full overflow-visible" fill="none">
        {p.d.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke="currentColor"
            strokeWidth={kind === "sparks" || kind === "burst" ? 5 : 5}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className="tw-draw"
            style={{ ["--len" as string]: 100, ["--d" as string]: `${delay + i * 120}ms` }}
          />
        ))}
      </svg>
    </span>
  );
}
