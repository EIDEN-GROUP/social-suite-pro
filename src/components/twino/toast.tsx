import { useEffect, useRef, useState } from "react";
import { Check, Undo2, X } from "lucide-react";
import { useL } from "@/lib/i18n";

export type ToastData = { id: number; text: string; undo?: () => void };

/** Inverse toast (design system p-toast): 5 s, paused while hovered or focused, optional Undo. */
export function Toast({
  toast,
  onClose,
  inline = false,
}: {
  toast: ToastData;
  onClose: () => void;
  /** Sit inside the nearest positioned parent instead of the window. */
  inline?: boolean;
}) {
  const L = useL();
  const [hold, setHold] = useState(false);
  const left = useRef(5000);
  const [pct, setPct] = useState(100);

  // Only one toast on screen: a new one closes any other that is open.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("tw-toast", { detail: toast.id }));
    const other = (e: Event) => {
      if ((e as CustomEvent<number>).detail !== toast.id) onClose();
    };
    window.addEventListener("tw-toast", other);
    return () => window.removeEventListener("tw-toast", other);
  }, [toast.id, onClose]);

  useEffect(() => {
    if (hold) return;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      left.current -= t - last;
      last = t;
      setPct(Math.max(0, (left.current / 5000) * 100));
      if (left.current <= 0) onClose();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hold, onClose]);

  return (
    <div
      role="status"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className={`tw-toast ${inline ? "tw-toast-inline absolute inset-x-0 bottom-5 mx-auto" : "fixed bottom-4 left-1/2 -translate-x-1/2"} z-50 w-[calc(100%-32px)] max-w-[420px] overflow-hidden rounded-[12px] bg-ink text-white shadow-[var(--shadow-floating)]`}
    >
      <div className="flex items-center gap-3 py-2 pl-4 pr-2">
        <Check className="h-4 w-4 shrink-0 text-coral" strokeWidth={2.5} aria-hidden />
        <p className="flex-1 text-sm">{toast.text}</p>
        {toast.undo && (
          <button
            type="button"
            onClick={() => {
              toast.undo?.();
              onClose();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            <Undo2 className="h-4 w-4" aria-hidden /> {L("Undo", "Annuler")}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={L("Dismiss", "Fermer")}
          className="grid h-10 w-10 place-items-center rounded-[10px] text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="h-0.5 bg-white/15">
        <div className="h-full bg-coral" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
