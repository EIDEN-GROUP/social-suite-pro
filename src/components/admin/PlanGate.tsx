import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { friendlyError, planError, useWorkspace, type Workspace } from "@/lib/workspace";

/** Shows an error toast; plan/limit errors get a "See plans" action. */
export function toastError(err: unknown) {
  const plan = planError(err);
  if (plan) {
    toast.error(plan.message, {
      action: {
        label: "See plans",
        onClick: () => {
          window.location.href = "/admin/billing";
        },
      },
    });
    return;
  }
  toast.error(friendlyError(err));
}

/** "3 of 10" usage bar. limit null = unlimited. */
export function UsageMeter({
  label,
  used,
  limit,
  className,
  hint,
}: {
  label: string;
  used: number;
  limit: number | null;
  className?: string;
  hint?: string;
}) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = limit != null && used >= limit;
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-ink-2">{label}</span>
        <span
          className={cn(
            "font-mono text-[13px] tabular-nums",
            full ? "text-coral-text" : "text-ink",
          )}
        >
          {used}
          {limit != null ? ` / ${limit}` : ""}
          {limit == null && <span className="ml-1 font-sans text-slate">unlimited</span>}
        </span>
      </div>
      {limit != null && (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-canvas">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500",
              full ? "bg-coral" : pct > 80 ? "bg-pending" : "bg-ink",
            )}
            style={{ width: `${Math.max(pct, used ? 4 : 0)}%` }}
          />
        </div>
      )}
      {hint && <p className="mt-1.5 text-[12px] text-slate">{hint}</p>}
    </div>
  );
}

/** Card shown in place of a feature the current plan doesn't include. */
export function UpgradeCard({
  title,
  body,
  plan,
  className,
}: {
  title: string;
  body: string;
  plan: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 rounded-[22px] border border-mist bg-white p-6 sm:flex-row sm:items-center",
        className,
      )}
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-coral-soft text-coral-text">
        <Lock className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">{title}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{body}</p>
      </div>
      <Link
        to="/admin/billing"
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-coral-strong"
      >
        See {plan}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export function hasFeature(
  ws: Workspace | null,
  f: "publishing" | "analytics" | "two_step" | "client_report" | "white_label",
) {
  if (!ws) return true; // unknown yet: let the server decide
  return ws.org.internal || Boolean(ws.plan[f]);
}

/** Banner across the studio: trial countdown, expired trial, locked, past due. */
export function WorkspaceBanner() {
  const ws = useWorkspace();
  if (!ws || ws.org.internal) return null;
  const { org, trialDaysLeft } = ws;
  let tone: "info" | "warn" | "bad" = "info";
  let text = "";
  if (org.status === "locked") {
    tone = "bad";
    text =
      "Your workspace is read-only until the account is settled. Your clients' review links are paused.";
  } else if (org.status === "past_due") {
    tone = "warn";
    text = "An invoice is past due. Settle it to keep your workspace and review links active.";
  } else if (org.status === "trialing" && trialDaysLeft === 0) {
    tone = "warn";
    text = "Your Studio trial has ended. You're on the Free plan until you pick a paid plan.";
  } else if (org.status === "trialing" && trialDaysLeft != null) {
    text = `Studio trial: ${trialDaysLeft} day${trialDaysLeft === 1 ? "" : "s"} left. Everything is unlocked while you try it.`;
  } else return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px] sm:px-6",
        tone === "info" && "bg-ink text-white",
        tone === "warn" && "bg-pending-soft text-pending-ink",
        tone === "bad" && "bg-coral-strong text-white",
      )}
      role="status"
    >
      <Sparkles className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1">{text}</span>
      <Link
        to="/admin/billing"
        className="inline-flex items-center gap-1 font-semibold underline decoration-2 underline-offset-4"
      >
        {org.status === "locked" || org.status === "past_due" ? "Billing" : "Choose a plan"}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
