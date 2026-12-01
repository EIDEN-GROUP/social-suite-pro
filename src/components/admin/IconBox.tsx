type AnyIcon = React.ComponentType<{ className?: string; strokeWidth?: number }>;
import { cn } from "@/lib/utils";

export type IconTone = "mist" | "coral" | "success" | "warning" | "danger" | "info" | "ink";

const TONE: Record<IconTone, string> = {
  mist: "bg-[#F1F1EF] text-ink-2",
  coral: "bg-coral-soft text-coral-text",
  success: "bg-success-soft text-success-ink",
  warning: "bg-pending-soft text-pending-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-[#EAF0FC] text-[#2349A3]",
  ink: "bg-ink text-coral",
};

const SIZE = {
  sm: { box: "h-8 w-8 rounded-[8px]", icon: "h-4 w-4" },
  md: { box: "h-10 w-10 rounded-[12px]", icon: "h-5 w-5" },
  lg: { box: "h-14 w-14 rounded-[16px]", icon: "h-6 w-6" },
} as const;

/** Design-system icon box: Mist by default, the soft tint of a status otherwise. */
export function IconBox({
  icon: Icon,
  tone = "mist",
  size = "md",
  className,
}: {
  icon: AnyIcon;
  tone?: IconTone;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("grid shrink-0 place-items-center", SIZE[size].box, TONE[tone], className)}
    >
      <Icon className={SIZE[size].icon} strokeWidth={2} />
    </span>
  );
}

/** Empty state: icon box, title, one line of help, and the action that fills it. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon: AnyIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-[24px] border border-mist bg-white px-6 py-14 text-center",
        className,
      )}
    >
      <IconBox icon={icon} tone="coral" size="lg" />
      <p className="mt-5 font-display text-2xl">{title}</p>
      {children && <p className="mt-2 max-w-md text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
