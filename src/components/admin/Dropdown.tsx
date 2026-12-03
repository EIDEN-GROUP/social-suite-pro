import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useL } from "@/lib/i18n";

export type DropdownOption = {
  value: string;
  label: string;
  hint?: string;
  /** Small leading visual: a logo, platform icon or initials. */
  icon?: React.ReactNode;
};

/**
 * Twino dropdown: a pill/field trigger and a white card list with icons,
 * a check on the current value, and search when the list is long.
 * Keyboard: Enter/Space/ArrowDown opens, arrows move, Enter picks, Esc closes.
 */
export function Dropdown({
  label,
  value,
  onChange,
  options,
  placeholder,
  variant = "pill",
  align = "left",
  className,
  searchable,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  /** pill: toolbar filter (h-10, rounded-full). field: form input (h-12). */
  variant?: "pill" | "field";
  align?: "left" | "right";
  className?: string;
  searchable?: boolean;
}) {
  const L = useL();
  placeholder ??= L("Select…", "Choisir…");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const id = useId();
  const canSearch = searchable ?? options.length > 7;

  const current = options.find((o) => o.value === value);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t
      ? options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(t))
      : options;
  }, [options, q]);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    requestAnimationFrame(() => (canSearch ? search.current : listRef.current)?.focus());
    return () => document.removeEventListener("mousedown", close);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function pick(v: string) {
    onChange(v);
    setOpen(false);
    btn.current?.focus();
  }

  function onListKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = shown[active];
      if (o) pick(o.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      btn.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className={cn("relative", variant === "field" && "w-full", className)}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${current?.label ?? placeholder}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "group flex w-full items-center gap-2.5 border bg-white text-left text-ink transition-[border-color,box-shadow] duration-150",
          variant === "pill"
            ? "h-10 rounded-full border-[#E4E2DD] pl-3.5 pr-3 text-[14px] hover:border-ink/30"
            : "h-12 rounded-[14px] border-mist bg-[#FAFAF8] pl-3.5 pr-3.5 text-[15px] hover:border-ink/30",
          open && "border-ink shadow-[0_0_0_4px_rgba(34,34,34,0.06)]",
        )}
      >
        {current?.icon && <span className="grid shrink-0 place-items-center">{current.icon}</span>}
        <span className={cn("min-w-0 flex-1 truncate", !current && "text-slate")}>
          {current?.label ?? placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-ink-2 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          className={cn(
            "tw-menu absolute top-[calc(100%+6px)] z-50 min-w-full overflow-hidden rounded-[18px] border border-[#E4E2DC] bg-white shadow-[0_24px_48px_-20px_rgba(34,34,34,0.35)]",
            variant === "pill" ? "w-max max-w-[320px]" : "w-full",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {canSearch && (
            <div className="flex items-center gap-2 border-b border-[#F0EFEB] px-3.5">
              <Search className="h-4 w-4 shrink-0 text-slate" />
              <input
                ref={search}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onListKey}
                placeholder={L("Search", "Rechercher")}
                aria-label={L(`Search ${label}`, `Rechercher : ${label}`)}
                aria-controls={`${id}-list`}
                className="tw-bare h-11 min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-slate"
              />
            </div>
          )}
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            onKeyDown={onListKey}
            style={{ outline: "none" }}
            className="max-h-[300px] overflow-y-auto p-1.5"
          >
            {shown.length === 0 && (
              <li className="px-3 py-6 text-center text-[13px] text-slate">
                {L("No match", "Aucun résultat")}
              </li>
            )}
            {shown.map((o, i) => {
              const sel = o.value === value;
              return (
                <li
                  key={o.value || "__empty"}
                  role="option"
                  aria-selected={sel}
                  data-i={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => pick(o.value)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-[14px]",
                    i === active ? "bg-canvas" : "",
                  )}
                >
                  {o.icon && <span className="grid shrink-0 place-items-center">{o.icon}</span>}
                  <span className="min-w-0 flex-1 leading-tight">
                    <span
                      className={cn("block truncate", sel ? "font-semibold text-ink" : "text-ink")}
                    >
                      {o.label}
                    </span>
                    {o.hint && (
                      <span className="block truncate text-[12px] text-slate">{o.hint}</span>
                    )}
                  </span>
                  {sel && (
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-coral-strong text-white">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Round client avatar for dropdown rows. */
export function ClientDot({ name, pic }: { name: string; pic?: string | null }) {
  return (
    <span className="grid h-6 w-6 place-items-center overflow-hidden rounded-full bg-ink text-[9px] font-bold uppercase text-white">
      {pic ? <img src={pic} alt="" className="h-full w-full object-cover" /> : name.slice(0, 2)}
    </span>
  );
}
