import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, FileText, Minus, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { toastError } from "@/components/admin/PlanGate";
import { PLAN_META } from "@/components/twino/pricing";
import artPlans from "@/assets/twino/art/billing-plans.webp";
import artRooms from "@/assets/twino/art/billing-rooms.webp";
import artInvoices from "@/assets/twino/art/billing-invoices.webp";
import artTransfer from "@/assets/twino/art/billing-transfer.webp";
import { formatBytes, mad, type Plan, useWorkspace } from "@/lib/workspace";
import { planFeatures } from "@/lib/plans";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/_authenticated/admin/billing")({
  head: () => ({ meta: [{ title: "Plan and billing - Twino" }] }),
  component: BillingPage,
});

type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
type Payment = Database["public"]["Tables"]["payments"]["Row"];
type PlanRequest = Database["public"]["Tables"]["plan_requests"]["Row"];

const STATUS: Record<string, { label: string; cls: string }> = {
  trialing: { label: "Trial", cls: "bg-ink text-white" },
  active: { label: "Active", cls: "bg-success-soft text-success-ink" },
  past_due: { label: "Past due", cls: "bg-pending-soft text-pending-ink" },
  locked: { label: "Locked", cls: "bg-danger-soft text-danger-ink" },
  canceled: { label: "Canceled", cls: "bg-canvas text-ink-2" },
};

function BillingPage() {
  const ws = useWorkspace();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [requests, setRequests] = useState<PlanRequest[]>([]);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [ask, setAsk] = useState<{ plan?: Plan; rooms?: number } | null>(null);

  const load = useCallback(async () => {
    const [{ data: inv }, { data: pay }, { data: req }] = await Promise.all([
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("received_at", { ascending: false }),
      supabase.from("plan_requests").select("*").order("created_at", { ascending: false }).limit(5),
    ]);
    setInvoices(inv ?? []);
    setPayments(pay ?? []);
    setRequests(req ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!ws) return null;
  const { org, plan, usage, plans, billing } = ws;
  const st = STATUS[org.status] ?? STATUS.active;
  const open = requests.find((r) => r.status === "open");
  const balance = invoices
    .filter((i) => i.status === "issued")
    .reduce((s, i) => s + Number(i.total) - Number(i.paid), 0);
  const roomPrice = billing?.extra_room_mad ?? 79;
  const storageLimit =
    plan.rooms != null
      ? (usage.room_limit ?? plan.rooms) * plan.storage_gb_per_room * 1024 ** 3
      : null;

  const publicPlans = plans.filter((p) => p.public && p.code !== "network");
  const network = plans.find((p) => p.code === "network");
  const vat = Number(billing?.vat_rate ?? 20);
  const planLine =
    org.status === "trialing" && ws.trialDaysLeft
      ? `Studio trial ends ${new Date(org.trial_ends_at!).toLocaleDateString()} (${ws.trialDaysLeft} day${ws.trialDaysLeft === 1 ? "" : "s"}). Then Free, unless you pick a plan.`
      : org.status === "trialing"
        ? "Your trial ended. You're on Free until a paid plan is active."
        : org.internal
          ? "Every feature is on and nothing is billed."
          : plan.price_mad
            ? `${mad(plan.price_mad)} a month${org.billing_cycle === "yearly" ? ", billed yearly" : ""}${org.extra_rooms ? ` + ${org.extra_rooms} extra room${org.extra_rooms === 1 ? "" : "s"}` : ""}${org.current_period_end ? ` · renews ${new Date(org.current_period_end).toLocaleDateString()}` : ""}`
            : "Free forever. Upgrade any time.";

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[1180px] space-y-5 pt-7">
        {/* plan hero */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#FFF0EB] p-6 sm:p-8">
          <img
            src={artPlans}
            alt=""
            aria-hidden
            className="pointer-events-none absolute -bottom-6 right-2 hidden w-[300px] md:block lg:right-8 lg:w-[360px]"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <div className="relative max-w-[560px]">
            <p className="text-[13px] text-ink-2">Plan and billing</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {!org.internal && (
                <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold", st.cls)}>
                  {st.label}
                </span>
              )}
              {org.founding && (
                <span className="rounded-full bg-coral-strong px-2.5 py-1 text-[12px] font-semibold text-white">
                  Founding agency · {billing?.founding_discount_pct ?? 40}% off
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-[3rem] leading-none tracking-[-0.045em] text-ink sm:text-[3.6rem]">
              {org.internal ? org.name : plan.name}
            </h1>
            <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-ink-2">{planLine}</p>
            {balance > 0 && (
              <p className="mt-5 inline-flex items-center gap-3 rounded-full bg-white px-5 py-2.5 text-[14px] text-ink shadow-[0_1px_3px_rgba(34,34,34,0.08)]">
                <span className="h-2 w-2 rounded-full bg-pending" />
                Balance due <span className="font-semibold tabular-nums">{mad(balance)}</span>
              </p>
            )}
            {!org.internal && (
              <p className="mt-4 text-[12px] text-slate">Prices in MAD, excluding VAT ({vat}%).</p>
            )}
          </div>
        </section>

        {/* usage */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Meter
            tone="#E4EEFB"
            bar="#2F64B8"
            label="Client rooms"
            used={usage.rooms_used}
            limit={usage.room_limit}
          />
          <Meter
            tone="#FFF0C4"
            bar="var(--color-pending-ink)"
            label="Team seats"
            used={usage.members}
            limit={plan.members}
          />
          <Meter
            tone="#D8F1E2"
            bar="var(--color-success-ink)"
            label="Posts in review this month"
            used={usage.posts_this_month}
            limit={plan.review_posts_month}
          />
          <Meter
            tone="#F1F0EC"
            bar="var(--color-ink)"
            label="Media storage"
            used={usage.storage_bytes}
            limit={storageLimit}
            format={formatBytes}
            note={`Fair use: ${plan.storage_gb_per_room} GB per client room.`}
          />
        </section>

        {!org.internal && plan.extra_rooms_allowed && ws.isAdmin && (
          <section className="flex flex-col items-start gap-4 rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-6">
            <img
              src={artRooms}
              alt=""
              aria-hidden
              className="h-14 w-auto shrink-0"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
            <p className="min-w-0 flex-1 text-[15px] text-ink-2">
              Need more client rooms?{" "}
              <span className="font-semibold text-ink">{mad(roomPrice)}</span> per extra room a
              month, without changing plan.
            </p>
            <button
              type="button"
              onClick={() => setAsk({ rooms: 1 })}
              className="tw-plan-cta tw-cta-solid tw-cta-auto"
              style={{ ["--accent" as string]: "#2F64B8" }}
            >
              <span>Add rooms</span>
              <span className="tw-plan-knob" aria-hidden>
                <Plus className="h-4 w-4" strokeWidth={2.5} />
              </span>
            </button>
          </section>
        )}

        {open && (
          <div className="flex items-start gap-3 rounded-[18px] bg-success-soft px-5 py-4 text-[14px] text-success-ink">
            <Send className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Request sent {new Date(open.created_at).toLocaleDateString()}:{" "}
              {open.plan_code ? `${plans.find((p) => p.code === open.plan_code)?.name} plan` : ""}
              {open.extra_rooms
                ? `${open.plan_code ? ", " : ""}${open.extra_rooms} extra room${open.extra_rooms === 1 ? "" : "s"}`
                : ""}
              {open.billing_cycle ? `, ${open.billing_cycle}` : ""}. Twino sends your invoice and
              switches the plan on as soon as it&rsquo;s paid.
            </p>
          </div>
        )}

        {!org.internal && (
          <>
            {/* plans */}
            <section className="pt-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-[2rem] leading-none tracking-[-0.035em] text-ink">
                    Plans
                  </h2>
                  <p className="mt-2 text-[14px] text-ink-2">
                    Pay per client room. Switch any time.
                  </p>
                </div>
                <div
                  className="inline-flex rounded-full bg-white p-1.5 shadow-[0_1px_3px_rgba(34,34,34,0.08)]"
                  role="group"
                  aria-label="Billing period"
                >
                  {(["monthly", "yearly"] as const).map((c) => (
                    <button
                      key={c}
                      onClick={() => setCycle(c)}
                      aria-pressed={cycle === c}
                      className={cn(
                        "h-10 rounded-full px-5 text-[14px] font-medium transition-colors",
                        cycle === c ? "bg-ink text-white" : "text-ink hover:bg-canvas",
                      )}
                    >
                      {c === "monthly" ? "Monthly" : "Yearly · 2 months free"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="tw-plans mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {publicPlans.map((p) => {
                  const meta = PLAN_META[p.code];
                  const dark = p.code === "studio";
                  const current = p.code === plan.code && org.status !== "trialing";
                  const monthly = cycle === "yearly" ? (p.price_mad * 10) / 12 : p.price_mad;
                  return (
                    <article
                      key={p.code}
                      className={cn(
                        "tw-plan relative flex flex-col rounded-[26px] p-6",
                        dark ? "text-white" : "text-ink",
                        current && "ring-2 ring-offset-4 ring-offset-[#FBFAF8]",
                      )}
                      style={{
                        background: meta?.fill ?? "#F6F5F2",
                        ["--accent" as string]: meta?.accent ?? "var(--color-ink)",
                        ["--tw-ring-color" as string]: meta?.accent ?? "var(--color-ink)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[22px] font-medium tracking-[-0.02em]">{p.name}</h3>
                        {current ? (
                          <span
                            className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                            style={{ background: "var(--accent)" }}
                          >
                            Your plan
                          </span>
                        ) : (
                          meta && (
                            <span
                              className={cn("text-[12px]", dark ? "text-white/60" : "text-ink-2")}
                            >
                              {meta.tab}
                            </span>
                          )
                        )}
                      </div>
                      <p className="mt-5 flex items-baseline gap-1.5">
                        <span
                          className={cn(
                            "font-display text-[2.6rem] leading-none tracking-[-0.05em] tabular-nums",
                            dark && "text-coral",
                          )}
                        >
                          {p.price_mad ? mad(monthly).replace(" MAD", "") : "0"}
                        </span>
                        <span className={cn("text-[13px]", dark ? "text-white/60" : "text-slate")}>
                          MAD / month
                        </span>
                      </p>
                      <p className={cn("mt-1 text-[12px]", dark ? "text-white/60" : "text-slate")}>
                        {p.price_mad
                          ? cycle === "yearly"
                            ? `${mad(p.price_mad * 10)} billed yearly`
                            : `about ${Math.round(p.price_mad / (p.rooms ?? 1))} MAD per client room`
                          : "No card needed"}
                      </p>
                      <ul className="mt-5 flex-1 space-y-2.5 text-[14px]">
                        {planFeatures(p).map((f) => (
                          <li key={f} className="flex gap-2.5">
                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-white">
                              <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                            <span className={dark ? "text-white/90" : "text-ink"}>{f}</span>
                          </li>
                        ))}
                      </ul>
                      {current ? (
                        <p
                          className={cn(
                            "mt-6 flex h-14 items-center justify-center rounded-full text-[15px] font-medium",
                            dark ? "bg-white/10 text-white/80" : "bg-white/60 text-ink-2",
                          )}
                        >
                          Current plan
                        </p>
                      ) : p.code === "free" ? (
                        <p
                          className={cn(
                            "mt-6 text-center text-[12px]",
                            dark ? "text-white/60" : "text-ink-2",
                          )}
                        >
                          Where every workspace lands without a paid plan.
                        </p>
                      ) : ws.isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setAsk({ plan: p })}
                          className="tw-plan-cta mt-6"
                        >
                          <span>Choose {p.name}</span>
                          <span className="tw-plan-knob" aria-hidden>
                            <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
                          </span>
                        </button>
                      ) : (
                        <p
                          className={cn(
                            "mt-6 text-center text-[12px]",
                            dark ? "text-white/60" : "text-ink-2",
                          )}
                        >
                          Ask an owner or admin to change the plan.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              {network && (
                <div className="mt-4 flex flex-col gap-4 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-[18px] font-semibold text-ink">
                      Network · from {mad(network.price_mad)} a month
                    </p>
                    <p className="mt-0.5 text-[14px] text-ink-2">
                      50+ client rooms for multi-brand groups. Onboarding included.
                    </p>
                  </div>
                  {ws.isAdmin && (
                    <button
                      type="button"
                      onClick={() => setAsk({ plan: network })}
                      className="tw-plan-cta tw-cta-solid tw-cta-auto"
                      style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
                    >
                      <span>Talk to us</span>
                      <span className="tw-plan-knob" aria-hidden>
                        <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
                      </span>
                    </button>
                  )}
                </div>
              )}
              <p className="mt-3 text-[12px] text-slate">
                X (Twitter) publishing is an add-on: {mad(billing?.x_account_mad ?? 49)} per X
                account a month, because X charges for every post.
              </p>
            </section>

            {/* invoices + how to pay */}
            {ws.isAdmin && (
              <section className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="rounded-[26px] bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
                  <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">Invoices</h2>
                  {invoices.length === 0 ? (
                    <div className="mt-4 flex flex-col items-center gap-3 rounded-[20px] bg-canvas px-6 py-8 text-center">
                      <img
                        src={artInvoices}
                        alt=""
                        aria-hidden
                        className="h-24 w-auto"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                      <p className="max-w-[320px] text-[14px] text-ink-2">
                        No invoices yet. They appear here as soon as Twino issues one.
                      </p>
                    </div>
                  ) : (
                    <ul className="mt-4 divide-y divide-mist">
                      {invoices.map((i) => {
                        const due = Number(i.total) - Number(i.paid);
                        return (
                          <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                            <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-canvas">
                              <FileText className="h-4 w-4 text-ink-2" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="font-mono text-[13px] font-semibold text-ink">
                                {i.number ?? "Draft"}
                              </p>
                              <p className="text-[12px] text-slate">
                                {i.issued_at ? new Date(i.issued_at).toLocaleDateString() : ""}
                                {i.due_at
                                  ? ` · due ${new Date(i.due_at).toLocaleDateString()}`
                                  : ""}
                              </p>
                            </div>
                            <span className="font-mono text-[13px] tabular-nums text-ink">
                              {mad(Number(i.total))}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                i.status === "paid"
                                  ? "bg-success-soft text-success-ink"
                                  : i.status === "void"
                                    ? "bg-canvas text-slate"
                                    : "bg-pending-soft text-pending-ink",
                              )}
                            >
                              {i.status === "issued"
                                ? Number(i.paid) > 0
                                  ? `${mad(due)} left`
                                  : "To pay"
                                : i.status === "paid"
                                  ? "Paid"
                                  : "Void"}
                            </span>
                            <Link
                              to="/invoice/$id"
                              params={{ id: i.id }}
                              target="_blank"
                              className="text-[13px] font-semibold text-ink underline decoration-mist decoration-2 underline-offset-4 hover:decoration-ink"
                            >
                              View
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <div className="space-y-5">
                  <div className="relative overflow-hidden rounded-[26px] bg-[#FFF0C4] p-6 sm:p-7">
                    <img
                      src={artTransfer}
                      alt=""
                      aria-hidden
                      className="pointer-events-none absolute right-4 top-5 w-[150px]"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                    <h2 className="relative pr-[140px] text-[20px] font-medium tracking-[-0.02em] text-ink">
                      How to pay
                    </h2>
                    <p className="relative mt-12 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">
                      {billing?.payment_instructions ||
                        "Twino sends each invoice with its payment details. Bank transfer, cash or cheque are accepted; your plan switches on once the payment is recorded."}
                    </p>
                  </div>
                  {payments.length > 0 && (
                    <div className="rounded-[26px] bg-white p-6 shadow-[var(--shadow-card)]">
                      <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">
                        Payments received
                      </h2>
                      <ul className="mt-3 divide-y divide-mist">
                        {payments.map((p) => (
                          <li
                            key={p.id}
                            className="flex items-center justify-between py-2.5 text-[13px]"
                          >
                            <span className="text-ink-2">
                              {new Date(p.received_at).toLocaleDateString()} ·{" "}
                              <span className="capitalize">{p.method}</span>
                            </span>
                            <span className="font-mono tabular-nums text-ink">
                              {mad(Number(p.amount))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {ask && <RequestModal ask={ask} cycle={cycle} onClose={() => setAsk(null)} onSent={load} />}
    </main>
  );
}

/** A usage tile: big number, limit and a bar in the tile's own colour. */
function Meter({
  tone,
  bar,
  label,
  used,
  limit,
  format = (n: number) => String(n),
  note,
}: {
  tone: string;
  bar: string;
  label: string;
  used: number;
  limit: number | null | undefined;
  format?: (n: number) => string;
  note?: string;
}) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : null;
  const near = pct != null && pct >= 90;
  return (
    <div className="flex flex-col rounded-[24px] p-5" style={{ background: tone }}>
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="mt-2 font-display text-[2rem] leading-none tracking-[-0.04em] text-ink tabular-nums">
        {format(used)}
        <span className="text-[15px] tracking-normal text-ink/45">
          {" "}
          / {limit != null ? format(limit) : "unlimited"}
        </span>
      </p>
      <span className="mt-4 block h-2 overflow-hidden rounded-full bg-white/70">
        <span
          className="block h-full rounded-full transition-[width] duration-700"
          style={{
            width: `${pct ?? 100}%`,
            background: near ? "var(--color-coral-strong)" : bar,
            opacity: pct == null ? 0.25 : 1,
          }}
        />
      </span>
      {note && <p className="mt-2 text-[12px] text-ink-2">{note}</p>}
      {near && (
        <p className="mt-2 text-[12px] font-medium text-coral-text">Almost at your limit.</p>
      )}
    </div>
  );
}

function RequestModal({
  ask,
  cycle: initialCycle,
  onClose,
  onSent,
}: {
  ask: { plan?: Plan; rooms?: number };
  cycle: "monthly" | "yearly";
  onClose: () => void;
  onSent: () => Promise<void>;
}) {
  const ws = useWorkspace();
  const [cycle, setCycle] = useState(initialCycle);
  const [rooms, setRooms] = useState(ask.rooms ?? 0);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!ws) return null;
  const plan = ask.plan;
  const roomPrice = ws.billing?.extra_room_mad ?? 79;
  const base = plan ? plan.price_mad : 0;
  const monthly = base + rooms * roomPrice;
  const total = cycle === "yearly" ? monthly * 10 : monthly;

  async function send() {
    setBusy(true);
    const { error } = await supabase.from("plan_requests").insert({
      organization_id: ws!.org.id,
      plan_code: plan?.code ?? null,
      extra_rooms: rooms || null,
      billing_cycle: cycle,
      note: note.trim() || null,
      requested_by: ws!.userId,
    });
    setBusy(false);
    if (error) return toastError(error);
    toast.success("Request sent. Twino will send your invoice.");
    await onSent();
    onClose();
  }

  return (
    <Modal
      onClose={onClose}
      title={plan ? `Switch to ${plan.name}` : "Add client rooms"}
      eyebrow="Plan request"
      icon={Send}
      locked={busy}
      footer={
        <>
          <button onClick={onClose} className={cn(M_SOFT, "flex-1")}>
            Cancel
          </button>
          <button onClick={send} disabled={busy} className={pillClass("coral", "md", "flex-1")}>
            <span className="tw-pill-label relative">{busy ? "Sending…" : "Send request"}</span>
            <PillKnob tone="coral" size="md" icon={Send} busy={busy} />
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {plan && plan.code !== "network" && (
          <div className="grid grid-cols-2 gap-2">
            {(["monthly", "yearly"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-pressed={cycle === c}
                className={cn(
                  "h-11 rounded-full border text-[14px] font-semibold",
                  cycle === c ? "border-ink bg-ink text-white" : "border-mist text-ink",
                )}
              >
                {c === "monthly" ? "Monthly" : "Yearly (2 months free)"}
              </button>
            ))}
          </div>
        )}
        {(plan?.extra_rooms_allowed || !plan) && (
          <div className="flex items-center justify-between rounded-[14px] bg-canvas px-4 py-3">
            <div>
              <p className="text-[14px] font-semibold text-ink">Extra client rooms</p>
              <p className="text-[12px] text-slate">{mad(roomPrice)} each a month</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Fewer rooms"
                onClick={() => setRooms(Math.max(0, rooms - 1))}
                className="grid h-9 w-9 place-items-center rounded-full bg-white"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center font-mono text-[15px] tabular-nums">{rooms}</span>
              <button
                type="button"
                aria-label="More rooms"
                onClick={() => setRooms(Math.min(50, rooms + 1))}
                className="grid h-9 w-9 place-items-center rounded-full bg-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
        <label className="block">
          <span className={M_LABEL}>Note for Twino (optional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder={
              plan?.code === "network"
                ? "How many client rooms do you need?"
                : "Billing name, ICE, anything we should know"
            }
            className={cn(M_FIELD, "py-3")}
          />
        </label>
        {plan?.code !== "network" && (
          <p className="rounded-[14px] border border-mist px-4 py-3 text-[14px] text-ink-2">
            {cycle === "yearly" ? "Yearly total" : "Monthly total"}:{" "}
            <span className="font-semibold text-ink">{mad(total)}</span> excl. VAT
            {ws.org.founding && ` · founding discount applied on the invoice`}
          </p>
        )}
        <p className="text-[12px] leading-relaxed text-slate">
          Billing is handled by Twino directly for now: you get an invoice, pay by transfer, cash or
          cheque, and the plan switches on when the payment is recorded.
        </p>
      </div>
    </Modal>
  );
}
