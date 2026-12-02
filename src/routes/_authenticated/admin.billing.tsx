import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Check, FileText, Minus, Plus, Receipt, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { toastError, UsageMeter } from "@/components/admin/PlanGate";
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

  if (org.internal) {
    return (
      <main className="studio-page min-h-screen pb-16">
        <div className="studio-body mx-auto space-y-6 pt-7">
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            Plan and billing
          </h1>
          <div className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
            <p className="text-[15px] text-ink-2">
              {org.name} is Twino&rsquo;s internal workspace: every feature is on and nothing is
              billed.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div>
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            Plan and billing
          </h1>
          <p className="mt-1 text-[14px] text-slate">
            Prices in MAD, excluding VAT ({Number(billing?.vat_rate ?? 20)}%).
          </p>
        </div>

        {/* Current plan + usage */}
        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="rounded-[24px] bg-ink p-6 text-white shadow-[var(--shadow-card)] sm:p-7">
            <div className="flex items-center gap-2">
              <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-semibold", st.cls)}>
                {st.label}
              </span>
              {org.founding && (
                <span className="rounded-full bg-coral px-2.5 py-1 text-[12px] font-semibold text-white">
                  Founding agency · {billing?.founding_discount_pct ?? 40}% off
                </span>
              )}
            </div>
            <p className="mt-5 text-[13px] text-white/60">Your plan right now</p>
            <p className="font-heading text-[2.6rem] font-bold leading-none tracking-[-0.04em]">
              {plan.name}
            </p>
            <p className="mt-3 text-[14px] text-white/75">
              {org.status === "trialing" && ws.trialDaysLeft
                ? `Studio trial ends ${new Date(org.trial_ends_at!).toLocaleDateString()} (${ws.trialDaysLeft} day${ws.trialDaysLeft === 1 ? "" : "s"}). Then Free, unless you pick a plan.`
                : org.status === "trialing"
                  ? "Your trial ended. You're on Free until a paid plan is active."
                  : plan.price_mad
                    ? `${mad(plan.price_mad)} a month${org.billing_cycle === "yearly" ? ", billed yearly" : ""}${org.extra_rooms ? ` + ${org.extra_rooms} extra room${org.extra_rooms === 1 ? "" : "s"}` : ""}${org.current_period_end ? ` · renews ${new Date(org.current_period_end).toLocaleDateString()}` : ""}`
                    : "Free forever. Upgrade any time."}
            </p>
            {balance > 0 && (
              <p className="mt-4 rounded-[14px] bg-white/10 px-4 py-3 text-[14px]">
                Balance due: <span className="font-semibold">{mad(balance)}</span>
              </p>
            )}
          </div>

          <div className="grid gap-5 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)] sm:grid-cols-2 sm:p-7">
            <UsageMeter label="Client rooms" used={usage.rooms_used} limit={usage.room_limit} />
            <UsageMeter label="Team seats" used={usage.members} limit={plan.members} />
            {plan.review_posts_month != null && (
              <UsageMeter
                label="Posts this month"
                used={usage.posts_this_month}
                limit={plan.review_posts_month}
              />
            )}
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13px] font-medium text-ink-2">Media storage</span>
                <span className="font-mono text-[13px] text-ink">
                  {formatBytes(usage.storage_bytes)}
                  {storageLimit ? ` / ${formatBytes(storageLimit)}` : ""}
                </span>
              </div>
              {storageLimit && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-ink"
                    style={{
                      width: `${Math.min(100, (usage.storage_bytes / storageLimit) * 100)}%`,
                    }}
                  />
                </div>
              )}
              <p className="mt-1.5 text-[12px] text-slate">
                Fair use: {plan.storage_gb_per_room} GB per client room.
              </p>
            </div>
            {plan.extra_rooms_allowed && ws.isAdmin && (
              <div className="flex items-center justify-between gap-3 rounded-[16px] bg-canvas px-4 py-3 sm:col-span-2">
                <p className="text-[13px] text-ink-2">
                  Need more rooms? <span className="font-semibold text-ink">{mad(roomPrice)}</span>{" "}
                  per extra room a month.
                </p>
                <button
                  onClick={() => setAsk({ rooms: 1 })}
                  className="h-9 shrink-0 rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                >
                  Add rooms
                </button>
              </div>
            )}
          </div>
        </section>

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

        {/* Plans */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-[1.5rem] text-ink">Plans</h2>
            <div
              className="inline-flex rounded-full bg-white p-1 shadow-[var(--shadow-card)]"
              role="group"
              aria-label="Billing period"
            >
              {(["monthly", "yearly"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCycle(c)}
                  aria-pressed={cycle === c}
                  className={cn(
                    "h-9 rounded-full px-4 text-[13px] font-semibold transition-colors",
                    cycle === c ? "bg-ink text-white" : "text-ink-2 hover:text-ink",
                  )}
                >
                  {c === "monthly" ? "Monthly" : "Yearly · 2 months free"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {plans
              .filter((p) => p.public && p.code !== "network")
              .map((p) => {
                const current = p.code === plan.code && org.status !== "trialing";
                const monthly = cycle === "yearly" ? (p.price_mad * 10) / 12 : p.price_mad;
                return (
                  <article
                    key={p.code}
                    className={cn(
                      "flex flex-col rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]",
                      p.code === "studio" && "ring-2 ring-coral",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading text-[20px] font-bold tracking-[-0.02em] text-ink">
                        {p.name}
                      </h3>
                      {p.code === "studio" && (
                        <span className="rounded-full bg-coral-soft px-2.5 py-1 text-[11px] font-semibold text-coral-text">
                          Most chosen
                        </span>
                      )}
                    </div>
                    <p className="mt-4">
                      <span className="font-heading text-[2rem] font-bold tracking-[-0.04em] text-ink">
                        {p.price_mad ? Math.round(monthly).toLocaleString("en-US") : "0"}
                      </span>
                      <span className="ml-1 text-[14px] text-slate">MAD / month</span>
                    </p>
                    <p className="text-[12px] text-slate">
                      {p.price_mad
                        ? cycle === "yearly"
                          ? `${mad(p.price_mad * 10)} billed yearly`
                          : `about ${Math.round(p.price_mad / (p.rooms ?? 1))} MAD per client room`
                        : "No card needed"}
                    </p>
                    <ul className="mt-5 flex-1 space-y-2.5 text-[14px] text-ink-2">
                      {planFeatures(p).map((f) => (
                        <li key={f} className="flex gap-2">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-success-ink"
                            strokeWidth={2.5}
                          />
                          {f}
                        </li>
                      ))}
                    </ul>
                    {current ? (
                      <p className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-canvas text-[14px] font-semibold text-ink-2">
                        Current plan
                      </p>
                    ) : p.code === "free" ? (
                      <p className="mt-6 text-center text-[12px] text-slate">
                        Where every workspace lands without a paid plan.
                      </p>
                    ) : ws.isAdmin ? (
                      <button
                        onClick={() => setAsk({ plan: p })}
                        className={pillClass(
                          p.code === "studio" ? "coral" : "ink",
                          "md",
                          "mt-6 w-full",
                        )}
                      >
                        <span className="tw-pill-label relative">Choose {p.name}</span>
                        <PillKnob tone={p.code === "studio" ? "coral" : "ink"} size="md" />
                      </button>
                    ) : (
                      <p className="mt-6 text-center text-[12px] text-slate">
                        Ask an owner or admin to change the plan.
                      </p>
                    )}
                  </article>
                );
              })}
          </div>
          {plans.find((p) => p.code === "network") && (
            <div className="mt-4 flex flex-col gap-3 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="font-heading text-[18px] font-bold text-ink">
                  Network · from {mad(plans.find((p) => p.code === "network")!.price_mad)} a month
                </p>
                <p className="text-[14px] text-ink-2">
                  50+ client rooms for multi-brand groups. Onboarding included.
                </p>
              </div>
              {ws.isAdmin && (
                <button
                  onClick={() => setAsk({ plan: plans.find((p) => p.code === "network") })}
                  className={M_SOFT}
                >
                  Talk to us
                </button>
              )}
            </div>
          )}
          <p className="mt-3 text-[12px] text-slate">
            X (Twitter) publishing is an add-on: {mad(billing?.x_account_mad ?? 49)} per X account a
            month, because X charges for every post.
          </p>
        </section>

        {/* Invoices */}
        {ws.isAdmin && (
          <section className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="flex items-center gap-2 font-display text-[1.35rem] text-ink">
                <Receipt className="h-5 w-5" /> Invoices
              </h2>
              {invoices.length === 0 ? (
                <p className="mt-4 text-[14px] text-slate">
                  No invoices yet. They appear here as soon as Twino issues one.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-mist">
                  {invoices.map((i) => {
                    const due = Number(i.total) - Number(i.paid);
                    return (
                      <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                        <FileText className="h-4 w-4 text-slate" />
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-[13px] font-semibold text-ink">
                            {i.number ?? "Draft"}
                          </p>
                          <p className="text-[12px] text-slate">
                            {i.issued_at ? new Date(i.issued_at).toLocaleDateString() : ""}
                            {i.due_at ? ` · due ${new Date(i.due_at).toLocaleDateString()}` : ""}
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
              <div className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
                <h2 className="font-display text-[1.35rem] text-ink">How to pay</h2>
                <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">
                  {billing?.payment_instructions ||
                    "Twino sends each invoice with its payment details. Bank transfer, cash or cheque are accepted; your plan switches on once the payment is recorded."}
                </p>
              </div>
              {payments.length > 0 && (
                <div className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
                  <h2 className="font-display text-[1.35rem] text-ink">Payments received</h2>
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
      </div>

      {ask && <RequestModal ask={ask} cycle={cycle} onClose={() => setAsk(null)} onSent={load} />}
    </main>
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
