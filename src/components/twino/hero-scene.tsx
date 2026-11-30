import { useEffect, useRef } from "react";
import { ArtSlot, Hills } from "./art";
import { useReducedMotion } from "./shared";

/* Clay feed tiles drifting in the sky. depth: how much they follow the cursor. */
const TILES = [
  { x: "8%", y: "16%", s: 46, c: "#FFFFFF", r: -10, depth: 26, dur: 9 },
  { x: "22%", y: "6%", s: 30, c: "#FF5A36", r: 12, depth: 40, dur: 11 },
  { x: "46%", y: "12%", s: 24, c: "#E5E3DD", r: -6, depth: 18, dur: 10 },
  { x: "62%", y: "4%", s: 36, c: "#FFFFFF", r: 8, depth: 34, dur: 12 },
  { x: "88%", y: "30%", s: 28, c: "#FF5A36", r: -14, depth: 44, dur: 9.5 },
  { x: "74%", y: "40%", s: 20, c: "#FFFFFF", r: 18, depth: 22, dur: 13 },
];

/**
 * Hero background: the clay scene with depth. The image and the floating
 * tiles drift toward the cursor at different depths; the tiles bob slowly.
 * Static under reduced motion and on touch screens.
 */
export function HeroScene() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = root.current;
    if (!el) return;
    let raf = 0;
    let tx = 0,
      ty = 0,
      cx = 0,
      cy = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    const tick = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      el.style.setProperty("--mx", cx.toFixed(4));
      el.style.setProperty("--my", cy.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <div ref={root} aria-hidden className="absolute inset-0 overflow-hidden">
      <div
        className="absolute -inset-[3%]"
        style={{ transform: "translate(calc(var(--mx, 0) * -18px), calc(var(--my, 0) * -12px))" }}
      >
        <ArtSlot
          name="hero-scene"
          eager
          alt=""
          className="object-[28%_30%] lg:object-[50%_35%]"
          fallback={<Hills />}
        />
      </div>

      {TILES.map((t, i) => (
        <span
          key={i}
          className="absolute hidden sm:block"
          style={{
            left: t.x,
            top: t.y,
            transform: `translate(calc(var(--mx, 0) * ${t.depth}px), calc(var(--my, 0) * ${t.depth * 0.7}px))`,
          }}
        >
          <span
            className="tw-bob block rounded-[26%] shadow-[inset_0_-5px_0_rgba(34,34,34,0.12),0_14px_24px_-12px_rgba(34,34,34,0.45)]"
            style={{
              width: t.s,
              height: t.s,
              background: t.c,
              rotate: `${t.r}deg`,
              animationDuration: `${t.dur}s`,
              animationDelay: `${-i * 1.7}s`,
            }}
          />
        </span>
      ))}

      <div className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-b from-transparent via-[#2f5644]/85 via-35% to-[#2a4f3e] lg:h-[55%] lg:via-[#2f5644]/60 lg:via-50%" />
    </div>
  );
}
