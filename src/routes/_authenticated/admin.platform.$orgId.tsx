import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, FilePlus2, Lock, Plus, Receipt, Trash2, Unlock, Wallet } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { Dropdown } from "@/components/admin/Dropdown";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { formatBytes, friendlyError, mad, useWorkspace } from "@/lib/workspace";
import { STATUS_TONE } from "@/lib/plans";
import {
  platformCreateInvoice,
  platformOrg,
  platformRecordPayment,
  platformUpdateOrg,
  platformVoidInvoice,
} from "@/lib/platform.functions";

export const Route = createFileRoute("/_authenticated/admin/platform/$orgId")({
  head: () => ({ meta: [{ title: "Workspace - Twino platform" }] }),
  component: OrgPage,
});

type Detail = Awaited<ReturnType<typeof platformOrg>>;
type Line = { label: string; qty: number; unit: number };

const PLANS = ["free", "solo", "studio", "agency", "network"];
const STATUSES = ["trialing", "active", "past_due", "locked", "canceled"];
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

function OrgPage() {
  const { orgId } = Route.useParams();
  const ws = useWorkspace();
  const fetchOrg = useServerFn(platformOrg);
  const update = useServerFn(platformUpdateOrg);
  const voidInv = useServerFn(platformVoidInvoice);
  const [d, setD] = useState<Detail | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [payFor, setPayFor] = useState<{ invoiceId: string | null; amount: number } | null>(null);

  const load = useCallback(async () => {
    try {
      setD(await fetchOrg({ data: { id: orgId } }));
    } catch (e) {
      toast.error(friendlyError(e));
    }
  }, [fetchOrg, orgId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function patch(p: Record<string, unknown>, msg: string) {
    try {
      await update({ data: { id: orgId, ...p } as { id: string } });
      toast.success(msg);
      await load();
    } catch (e) {
      toast.error(friendlyError(e));
    }
  }

  if (!d) {
    return (
      <main className="studio-page min-h-screen">
        <p className="studio-body mx-auto pt-10 text-sm text-slate">Loading…</p>
      </main>
    );
  }
  const { org } = d;
  const plans = ws?.plans ?? [];
  const balance = d.invoices
    .filter((i) => i.status === "issued")
    .reduce((s, i) => s + Number(i.total) - Number(i.paid), 0);

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <Link
          to="/admin/platform"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> All workspaces
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
              {org.name}
            </h1>
            <p className="mt-1 text-[13px] text-slate">
              <span
                className={cn(
                  "mr-2 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  STATUS_TONE[org.status],
                )}
              >
                {org.status.replace("_", " ")}
              </span>
              Created {new Date(org.created_at).toLocaleDateString()}
              {org.phone && ` · ${org.phone}`}
              {org.internal && " · internal workspace"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {org.status === "locked" ? (
              <button
                onClick={() => patch({ status: "active" }, "Workspace unlocked.")}
                className={cn(M_SOFT, "h-11")}
              >
                <Unlock className="h-4 w-4" /> Unlock
              </button>
            ) : (
              <button
                onClick={() =>
                  window.confirm(
                    `Lock ${org.name}? The team can read but not change anything, and review links pause.`,
                  ) && patch({ status: "locked" }, "Workspace locked.")
                }
                className={cn(M_SOFT, "h-11")}
                disabled={org.internal}
              >
                <Lock className="h-4 w-4" /> Lock
              </button>
            )}
            <button
              onClick={() => setInvoiceOpen(true)}
              className={pillClass("coral", "md")}
              disabled={org.internal}
            >
              <span className="tw-pill-label relative">New invoice</span>
              <PillKnob tone="coral" size="md" icon={FilePlus2} />
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Subscription */}
          <section className="space-y-4 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-[1.35rem] text-ink">Subscription</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className={M_LABEL}>Plan</span>
                <Dropdown
                  variant="field"
                  label="Plan"
                  value={org.plan_code}
                  onChange={(v) => patch({ plan_code: v as never }, "Plan updated.")}
                  options={PLANS.map((p) => ({
                    value: p,
                    label: plans.find((x) => x.code === p)?.name ?? p,
                    hint: plans.find((x) => x.code === p)
                      ? mad(plans.find((x) => x.code === p)!.price_mad)
                      : undefined,
                  }))}
                />
              </div>
              <div>
                <span className={M_LABEL}>Status</span>
                <Dropdown
                  variant="field"
                  label="Status"
                  value={org.status}
                  onChange={(v) => patch({ status: v as never }, "Status updated.")}
                  options={STATUSES.map((s) => ({ value: s, label: s.replace("_", " ") }))}
                />
              </div>
              <div>
                <span className={M_LABEL}>Billing</span>
                <Dropdown
                  variant="field"
                  label="Billing period"
                  value={org.billing_cycle}
                  onChange={(v) => patch({ billing_cycle: v as never }, "Billing period updated.")}
                  options={[
                    { value: "monthly", label: "Monthly" },
                    { value: "yearly", label: "Yearly" },
                  ]}
                />
              </div>
              <DateField
                label="Trial ends"
                value={day(org.trial_ends_at)}
                onSave={(v) =>
                  patch(
                    { trial_ends_at: v ? new Date(v + "T23:59:00Z").toISOString() : null },
                    "Trial date saved.",
                  )
                }
              />
              <DateField
                label="Paid until"
                value={day(org.current_period_end)}
                onSave={(v) =>
                  patch(
                    { current_period_end: v ? new Date(v + "T23:59:00Z").toISOString() : null },
                    "Period saved.",
                  )
                }
              />
              <NumberField
                label="Extra rooms"
                value={org.extra_rooms}
                onSave={(v) => patch({ extra_rooms: v }, "Extra rooms saved.")}
              />
              <NumberField
                label="X accounts (add-on)"
                value={org.x_accounts}
                onSave={(v) => patch({ x_accounts: v }, "X add-on saved.")}
              />
              <label className="flex items-center gap-3 self-end rounded-[14px] bg-canvas px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={org.founding}
                  onChange={(e) => patch({ founding: e.target.checked }, "Saved.")}
                  className="h-4 w-4 accent-[var(--tw-coral)]"
                />
                <span className="text-[13px] font-medium text-ink">Founding agency</span>
              </label>
            </div>
            <p className="text-[12px] text-slate">
              Activating a paid plan: set Plan, Status = active and Paid until. A trial that ends
              without payment falls back to Free automatically.
            </p>
          </section>

          {/* Usage */}
          <section className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-[1.35rem] text-ink">Usage</h2>
            <dl className="mt-4 grid grid-cols-3 gap-3">
              {[
                ["Client rooms", d.clients.filter((c) => !c.archived_at).length],
                ["Team", d.members.length],
                ["Storage", formatBytes(d.storage_bytes)],
              ].map(([l, v]) => (
                <div key={l as string} className="rounded-[16px] bg-canvas p-3">
                  <dt className="text-[12px] text-slate">{l}</dt>
                  <dd className="font-heading text-[1.3rem] font-bold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-5 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate">
              Team
            </h3>
            <ul className="mt-2 divide-y divide-mist text-[13px]">
              {d.members.map((m) => (
                <li key={m.user_id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate text-ink">
                    {m.name ? `${m.name} · ` : ""}
                    <a
                      href={`mailto:${m.email}`}
                      className="underline decoration-mist underline-offset-4"
                    >
                      {m.email}
                    </a>
                  </span>
                  <span className="shrink-0 capitalize text-slate">{m.role}</span>
                </li>
              ))}
            </ul>
            <h3 className="mt-5 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate">
              Clients
            </h3>
            <p className="mt-2 text-[13px] text-ink-2">
              {d.clients.length
                ? d.clients.map((c) => c.name + (c.archived_at ? " (archived)" : "")).join(", ")
                : "No clients yet."}
            </p>
          </section>
        </div>

        {/* Invoices & payments */}
        <section className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-[1.35rem] text-ink">
              <Receipt className="h-5 w-5" /> Invoices
            </h2>
            <div className="flex items-center gap-3">
              {balance > 0 && (
                <span className="text-[14px] text-ink-2">
                  Balance due <b className="text-ink">{mad(balance)}</b>
                </span>
              )}
              <button
                onClick={() => setPayFor({ invoiceId: null, amount: balance || 0 })}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-mist px-4 text-[13px] font-semibold text-ink hover:border-ink"
              >
                <Wallet className="h-4 w-4" /> Record payment
              </button>
            </div>
          </div>
          {d.invoices.length === 0 ? (
            <p className="mt-4 text-[14px] text-slate">No invoices yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-mist">
              {d.invoices.map((i) => {
                const left = Number(i.total) - Number(i.paid);
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 py-3 text-[13px]">
                    <span className="font-mono font-semibold text-ink">{i.number}</span>
                    <span className="flex-1 text-slate">
                      {i.issued_at && new Date(i.issued_at).toLocaleDateString()}
                      {i.due_at && ` · due ${new Date(i.due_at).toLocaleDateString()}`}
                    </span>
                    <span className="font-mono tabular-nums">{mad(Number(i.total))}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        i.status === "paid"
                          ? "bg-success-soft text-success-ink"
                          : i.status === "void"
                            ? "bg-canvas text-slate"
                            : "bg-pending-soft text-pending-ink",
                      )}
                    >
                      {i.status === "issued" ? `${mad(left)} open` : i.status}
                    </span>
                    {i.status === "issued" && (
                      <button
                        onClick={() => setPayFor({ invoiceId: i.id, amount: left })}
                        className="h-8 rounded-full bg-ink px-3 text-[12px] font-semibold text-white"
                      >
                        Payment
                      </button>
                    )}
                    <Link
                      to="/invoice/$id"
                      params={{ id: i.id }}
                      target="_blank"
                      className="font-semibold underline decoration-mist underline-offset-4"
                    >
                      View
                    </Link>
                    {i.status === "issued" && Number(i.paid) === 0 && (
                      <button
                        aria-label={`Void ${i.number}`}
                        onClick={async () => {
                          if (!window.confirm(`Void ${i.number}?`)) return;
                          try {
                            await voidInv({ data: { id: i.id } });
                            await load();
                          } catch (e) {
                            toast.error(friendlyError(e));
                          }
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full text-slate hover:bg-danger-soft hover:text-danger-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {d.payments.length > 0 && (
            <>
              <h3 className="mt-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate">
                Payments
              </h3>
              <ul className="mt-2 divide-y divide-mist text-[13px]">
                {d.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-2">
                    <span className="text-ink-2">
                      {new Date(p.received_at).toLocaleDateString()} ·{" "}
                      <span className="capitalize">{p.method}</span>
                      {p.reference && ` · ${p.reference}`}
                    </span>
                    <span className="font-mono tabular-nums text-ink">{mad(Number(p.amount))}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {invoiceOpen && <InvoiceModal d={d} onClose={() => setInvoiceOpen(false)} onDone={load} />}
      {payFor && (
        <PaymentModal
          orgId={orgId}
          invoiceId={payFor.invoiceId}
          amount={payFor.amount}
          invoices={d.invoices}
          onClose={() => setPayFor(null)}
          onDone={load}
        />
      )}
    </main>
  );
}

function DateField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <label>
      <span className={M_LABEL}>{label}</span>
      <input
        type="date"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== value && onSave(v)}
        className={cn(M_FIELD, "h-11")}
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onSave,
}: {
  label: string;
  value: number;
  onSave: (v: number) => void;
}) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <label>
      <span className={M_LABEL}>{label}</span>
      <input
        type="number"
        min={0}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => Number(v) !== value && onSave(Math.max(0, Math.round(Number(v) || 0)))}
        className={cn(M_FIELD, "h-11")}
      />
    </label>
  );
}

/** Builds the invoice from the plan, extra rooms, X add-on and founding discount; every line stays editable. */
function InvoiceModal({
  d,
  onClose,
  onDone,
}: {
  d: Detail;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const ws = useWorkspace();
  const create = useServerFn(platformCreateInvoice);
  const org = d.org;
  const plan = ws?.plans.find((p) => p.code === org.plan_code);
  const b = ws?.billing;
  const yearly = org.billing_cycle === "yearly";
  const months = yearly ? 10 : 1; // yearly = 12 months for the price of 10
  const suggested: Line[] = [];
  if (plan?.price_mad)
    suggested.push({
      label: `Twino ${plan.name} plan, ${yearly ? "12 months (2 free)" : "1 month"}`,
      qty: months,
      unit: plan.price_mad,
    });
  if (org.extra_rooms)
    suggested.push({
      label: "Extra client room",
      qty: org.extra_rooms * months,
      unit: b?.extra_room_mad ?? 79,
    });
  if (org.x_accounts)
    suggested.push({
      label: "X add-on, per account",
      qty: org.x_accounts * months,
      unit: b?.x_account_mad ?? 49,
    });
  const sub = suggested.reduce((s, l) => s + l.qty * l.unit, 0);
  if (org.founding && sub > 0)
    suggested.push({
      label: `Founding agency discount (${b?.founding_discount_pct ?? 40}%)`,
      qty: 1,
      unit: -Math.round((sub * (b?.founding_discount_pct ?? 40)) / 100),
    });
  const [lines, setLines] = useState<Line[]>(
    suggested.length ? suggested : [{ label: "", qty: 1, unit: 0 }],
  );
  const [vat, setVat] = useState(Number(b?.vat_rate ?? 20));
  // Next period starts where the paid one ends (or today if that's already past).
  const paidUntil = org.current_period_end ? new Date(org.current_period_end) : null;
  const today = paidUntil && paidUntil.getTime() > Date.now() ? paidUntil : new Date();
  const end = new Date(today);
  end.setMonth(end.getMonth() + (yearly ? 12 : 1));
  const [periodStart, setPeriodStart] = useState(today.toISOString().slice(0, 10));
  const [periodEnd, setPeriodEnd] = useState(end.toISOString().slice(0, 10));
  const [dueDays, setDueDays] = useState(7);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.unit, 0);
  const total = subtotal * (1 + vat / 100);

  const set = (i: number, k: keyof Line, v: string) =>
    setLines(lines.map((l, j) => (j === i ? { ...l, [k]: k === "label" ? v : Number(v) } : l)));

  async function submit() {
    setBusy(true);
    try {
      await create({
        data: {
          orgId: org.id,
          lines: lines.filter((l) => l.label.trim()),
          vatRate: vat,
          periodStart,
          periodEnd,
          dueDays,
          notes: notes.trim() || null,
        },
      });
      toast.success("Invoice issued. The workspace sees it on its Billing page.");
      await onDone();
      onClose();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      title={`Invoice ${org.name}`}
      eyebrow="New invoice"
      icon={FilePlus2}
      size="lg"
      locked={busy}
      footer={
        <>
          <button onClick={onClose} className={cn(M_SOFT, "flex-1")}>
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || subtotal <= 0}
            className={pillClass("coral", "md", "flex-1")}
          >
            <span className="tw-pill-label relative">
              {busy ? "Issuing…" : `Issue ${mad(total)}`}
            </span>
            <PillKnob tone="coral" size="md" busy={busy} />
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_64px_96px_36px] gap-2">
            <input
              aria-label="Line"
              value={l.label}
              onChange={(e) => set(i, "label", e.target.value)}
              placeholder="Description"
              className={cn(M_FIELD, "h-11")}
            />
            <input
              aria-label="Quantity"
              type="number"
              value={l.qty}
              onChange={(e) => set(i, "qty", e.target.value)}
              className={cn(M_FIELD, "h-11 px-2 text-right")}
            />
            <input
              aria-label="Unit price"
              type="number"
              value={l.unit}
              onChange={(e) => set(i, "unit", e.target.value)}
              className={cn(M_FIELD, "h-11 px-2 text-right")}
            />
            <button
              type="button"
              aria-label="Remove line"
              onClick={() => setLines(lines.filter((_, j) => j !== i))}
              className="grid h-11 w-9 place-items-center rounded-full text-slate hover:bg-canvas"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setLines([...lines, { label: "", qty: 1, unit: 0 }])}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink"
        >
          <Plus className="h-4 w-4" /> Add line
        </button>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label>
            <span className={M_LABEL}>From</span>
            <input
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
          <label>
            <span className={M_LABEL}>To</span>
            <input
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
          <label>
            <span className={M_LABEL}>Due in (days)</span>
            <input
              type="number"
              value={dueDays}
              onChange={(e) => setDueDays(Number(e.target.value))}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
          <label>
            <span className={M_LABEL}>VAT %</span>
            <input
              type="number"
              value={vat}
              onChange={(e) => setVat(Number(e.target.value))}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
        </div>
        <label className="block">
          <span className={M_LABEL}>Note on the invoice</span>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={cn(M_FIELD, "h-11")}
          />
        </label>
        <p className="rounded-[14px] bg-canvas px-4 py-3 text-[14px] text-ink-2">
          Subtotal {mad(subtotal)} · VAT {mad((subtotal * vat) / 100)} ·{" "}
          <b className="text-ink">Total {mad(total)}</b>
        </p>
      </div>
    </Modal>
  );
}

function PaymentModal({
  orgId,
  invoiceId,
  amount: initial,
  invoices,
  onClose,
  onDone,
}: {
  orgId: string;
  invoiceId: string | null;
  amount: number;
  invoices: Detail["invoices"];
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const record = useServerFn(platformRecordPayment);
  const open = invoices.filter((i) => i.status === "issued");
  const [inv, setInv] = useState<string>(invoiceId ?? open[0]?.id ?? "");
  const [amount, setAmount] = useState(String(Math.round(initial * 100) / 100 || ""));
  const [method, setMethod] = useState("transfer");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const r = await record({
        data: {
          orgId,
          invoiceId: inv || null,
          amount: Number(amount),
          method: method as "transfer",
          reference: reference.trim() || null,
          receivedAt: new Date(date + "T12:00:00Z").toISOString(),
        },
      });
      toast.success(
        r.due > 0
          ? `Payment recorded. ${mad(r.due)} still open.`
          : "Payment recorded. Nothing left to pay.",
      );
      await onDone();
      onClose();
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      title="Record a payment"
      eyebrow="Manual payment"
      icon={Wallet}
      tone="success"
      locked={busy}
      footer={
        <>
          <button onClick={onClose} className={cn(M_SOFT, "flex-1")}>
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !(Number(amount) > 0)}
            className={pillClass("coral", "md", "flex-1")}
          >
            <span className="tw-pill-label relative">{busy ? "Saving…" : "Record"}</span>
            <PillKnob tone="coral" size="md" busy={busy} />
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <span className={M_LABEL}>Invoice</span>
          <Dropdown
            variant="field"
            label="Invoice"
            value={inv}
            onChange={(v) => {
              setInv(v);
              const i = open.find((x) => x.id === v);
              if (i) setAmount(String(Number(i.total) - Number(i.paid)));
            }}
            options={[
              ...open.map((i) => ({
                value: i.id,
                label: i.number ?? "Invoice",
                hint: `${mad(Number(i.total) - Number(i.paid))} open`,
              })),
              { value: "", label: "No invoice (credit)" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className={M_LABEL}>Amount (MAD)</span>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
          <label>
            <span className={M_LABEL}>Received on</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={cn(M_FIELD, "h-11")}
            />
          </label>
        </div>
        <div>
          <span className={M_LABEL}>Method</span>
          <Dropdown
            variant="field"
            label="Method"
            value={method}
            onChange={setMethod}
            options={[
              { value: "transfer", label: "Bank transfer" },
              { value: "cash", label: "Cash" },
              { value: "wafacash", label: "Wafacash" },
              { value: "cheque", label: "Cheque" },
              { value: "card", label: "Card" },
              { value: "other", label: "Other" },
            ]}
          />
        </div>
        <label className="block">
          <span className={M_LABEL}>Reference</span>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Transfer ref, cheque number…"
            className={cn(M_FIELD, "h-11")}
          />
        </label>
      </div>
    </Modal>
  );
}
