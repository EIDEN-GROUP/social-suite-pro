import { useEffect, useRef, useState } from "react";

/** Counts from 0 (or the previous value) to `value` once visible. Real numbers only. */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      from.current = value;
      return;
    }
    let raf = 0;
    // Start from the first frame's own timestamp: rAF time and performance.now()
    // can disagree (iframes, background tabs), which made progress hugely negative.
    let start: number | null = null;
    const a = from.current;
    const dur = 1100;
    const tick = (t: number) => {
      if (start === null) start = t;
      const p = Math.max(0, Math.min(1, (t - start) / dur));
      const e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(a + (value - a) * e));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown}
      {suffix}
    </span>
  );
}
