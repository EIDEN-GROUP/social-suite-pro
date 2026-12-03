import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconBox, type IconTone } from "./IconBox";
import { useL } from "@/lib/i18n";

/** Shared Twino modal: centered card on desktop, bottom sheet on phones. */
export function Modal({
  onClose,
  title,
  eyebrow,
  icon,
  tone = "coral",
  size = "md",
  footer,
  children,
  locked = false,
  className,
}: {
  onClose: () => void;
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: IconTone;
  size?: "sm" | "md" | "lg";
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** Ignore backdrop clicks and Escape (e.g. while saving). */
  locked?: boolean;
  className?: string;
}) {
  const L = useL();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [locked, onClose]);

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-ink/45 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !locked && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        style={{ outline: "none" }}
        className={cn(
          "tw-modal flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(34,34,34,0.45)] outline-none sm:max-h-[88vh] sm:rounded-[28px]",
          size === "sm" ? "sm:max-w-md" : size === "md" ? "sm:max-w-lg" : "sm:max-w-3xl",
          className,
        )}
      >
        <div className="flex items-center gap-3 px-6 pb-4 pt-6">
          {icon && <IconBox icon={icon} tone={tone} />}
          <div className="min-w-0 flex-1 leading-tight">
            {eyebrow && <div className="mb-0.5 text-[13px] text-slate">{eyebrow}</div>}
            <h2 id={id} className="truncate font-display text-[1.45rem] leading-tight text-ink">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label={L("Close", "Fermer")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:bg-mist hover:text-ink disabled:opacity-50"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EFEB] bg-[#FCFCFB] px-6 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export const M_LABEL = "mb-1.5 block text-[12px] font-medium text-ink-2";
export const M_FIELD =
  "w-full rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 text-[14px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)] read-only:bg-canvas read-only:text-ink-2";
export const M_SOFT =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#F0EEEA] px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50";
export const M_DANGER =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold text-danger-ink transition-colors hover:bg-danger-soft disabled:opacity-50";

/** Pill chips for picking one option (post type, etc.). */
export function ChoiceChips<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-9 rounded-full px-4 text-[13px] font-medium transition-colors duration-150",
            value === o.id ? "bg-ink text-white" : "bg-canvas text-ink-2 hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
