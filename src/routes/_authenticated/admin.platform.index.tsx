import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Building2,
  Inbox,
  Search,
  Settings2,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { friendlyError, mad } from "@/lib/workspace";
import { STATUS_TONE } from "@/lib/plans";
import {
  platformHandleRequest,
  platformOverview,
  platformSaveSettings,
  type PlatformOrg,
} from "@/lib/platform.functions";

export const Route = createFileRoute("/_authenticated/admin/platform/")({
  head: () => ({ meta: [{ title: "Platform - Twino" }] }),
  component: PlatformPage,
});

type Overview = Awaited<ReturnType<typeof platformOverview>>;

function PlatformPage() {
  const overview = useServerFn(platformOverview);
  const handle = useServerFn(platformHandleRequest);
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<"workspaces" | "requests" | "settings">("workspaces");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      setData(await overview({ data: {} }));
    } catch (e) {
      toast.error(friendlyError(e));
    }
  }, [overview]);
  useEffect(() => {
    void load();
  }, [load]);

  const orgs = useMemo(() => {
    const list = (data?.orgs ?? []).filter((o) => !o.internal);
    return list.filter(
      (o) =>
        (filter === "all" ||
          o.status === filter ||
          (filter === "overdue" && (o.overdue || o.renewal_due))) &&
        (!q.trim() || `${o.name} ${o.slug}`.toLowerCase().includes(q.trim().toLowerCase())),
    );
  }, [data, q, filter]);

  const all = (data?.orgs ?? []).filter((o) => !o.internal);
  const mrr = all.reduce((s, o) => s + o.mrr, 0);
  const trials = all.filter(
    (o) => o.status === "trialing" && o.trial_ends_at && new Date(o.trial_ends_at) > new Date(),
  ).length;
  const paying = all.filter((o) => o.mrr > 0).length;
  const due = all.reduce((s, o) => s + o.balance, 0);
  const orgName = (id: string) => data?.orgs.find((o) => o.id === id)?.name ?? "Workspace";

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-coral-text">
              Twino platform · EIDEN only
            </p>
            <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
              Workspaces
            </h1>
          </div>
          <div className="inline-flex rounded-full bg-white p-1 shadow-[var(--shadow-card)]">
            {(
              [
                ["workspaces", "Workspaces", Building2],
                [
                  "requests",
                  `Requests${data?.requests.length ? ` · ${data.requests.length}` : ""}`,
                  Inbox,
                ],
                ["settings", "Billing settings", Settings2],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold",
                  tab === id ? "bg-ink text-white" : "text-ink-2 hover:text-ink",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { l: "Monthly recurring", v: mad(mrr), i: TrendingUp },
            { l: "Paying workspaces", v: String(paying), i: Building2 },
            { l: "On trial", v: String(trials), i: Users },
            { l: "Unpaid invoices", v: mad(due), i: AlertTriangle },
          ].map((k) => (
            <div key={k.l} className="rounded-[22px] bg-white p-5 shadow-[var(--shadow-card)]">
              <k.i className="h-5 w-5 text-coral-text" />
              <p className="mt-3 font-heading text-[1.6rem] font-bold tracking-[-0.03em] text-ink">
                {k.v}
              </p>
              <p className="text-[13px] text-slate">{k.l}</p>
            </div>
          ))}
        </div>

        {tab === "workspaces" && (
          <section className="rounded-[24px] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search workspaces"
                  className="tw-bare h-10 w-full rounded-full border border-mist bg-canvas pl-10 pr-4 text-[14px] outline-none focus:border-ink"
                />
              </label>
              {["all", "trialing", "active", "past_due", "overdue", "locked"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cn(
                    "h-10 rounded-full px-4 text-[13px] font-semibold capitalize",
                    filter === f ? "bg-ink text-white" : "bg-canvas text-ink-2 hover:text-ink",
                  )}
                >
                  {f.replace("_", " ")}
                </button>
              ))}
            </div>
            {!data ? (
              <p className="py-10 text-center text-sm text-slate">Loading…</p>
            ) : orgs.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate">No workspaces match.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <thead className="text-[12px] uppercase tracking-[0.06em] text-slate">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Workspace</th>
                      <th className="px-3 py-2 font-semibold">Plan</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                      <th className="px-3 py-2 text-right font-semibold">Rooms</th>
                      <th className="px-3 py-2 text-right font-semibold">Team</th>
                      <th className="px-3 py-2 text-right font-semibold">Posts / mo</th>
                      <th className="px-3 py-2 text-right font-semibold">MRR</th>
                      <th className="px-3 py-2 text-right font-semibold">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-mist">
                    {orgs.map((o) => (
                      <Row key={o.id} o={o} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === "requests" && (
          <section className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)]">
            {!data?.requests.length ? (
              <p className="py-8 text-center text-sm text-slate">No open requests.</p>
            ) : (
              <ul className="divide-y divide-mist">
                {data.requests.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/admin/platform/$orgId"
                        params={{ orgId: r.organization_id }}
                        className="text-[15px] font-semibold text-ink underline decoration-mist decoration-2 underline-offset-4"
                      >
                        {orgName(r.organization_id)}
                      </Link>
                      <p className="text-[13px] text-ink-2">
                        {[
                          r.plan_code &&
                            `${data.plans.find((p) => p.code === r.plan_code)?.name} plan`,
                          r.extra_rooms &&
                            `${r.extra_rooms} extra room${r.extra_rooms === 1 ? "" : "s"}`,
                          r.billing_cycle,
                        ]
                          .filter(Boolean)
                          .join(" · ")}{" "}
                        · {new Date(r.created_at).toLocaleDateString()}
                      </p>
                      {r.note && (
                        <p className="mt-1 text-[13px] italic text-slate">&ldquo;{r.note}&rdquo;</p>
                      )}
                    </div>
                    <button
                      onClick={async () => {
                        await handle({ data: { id: r.id, status: "declined" } });
                        void load();
                      }}
                      className="h-9 rounded-full px-4 text-[13px] font-semibold text-ink-2 hover:bg-canvas"
                    >
                      Decline
                    </button>
                    <button
                      onClick={async () => {
                        await handle({ data: { id: r.id, status: "done" } });
                        void load();
                      }}
                      className="h-9 rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                    >
                      Mark handled
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[12px] text-slate">
              Handle a request by opening the workspace: set the plan, issue the invoice, record the
              payment.
            </p>
          </section>
        )}

        {tab === "settings" && data && <SettingsForm initial={data.settings} onSaved={load} />}
      </div>
    </main>
  );
}

function Row({ o }: { o: PlatformOrg }) {
  return (
    <tr className="hover:bg-canvas/60">
      <td className="px-3 py-3">
        <Link
          to="/admin/platform/$orgId"
          params={{ orgId: o.id }}
          className="font-semibold text-ink hover:underline"
        >
          {o.name}
        </Link>
        <p className="font-mono text-[11px] text-slate">
          since {new Date(o.created_at).toLocaleDateString()}
          {o.open_requests > 0 && (
            <span className="ml-2 rounded-full bg-coral px-1.5 py-0.5 font-sans font-semibold text-white">
              request
            </span>
          )}
        </p>
      </td>
      <td className="px-3 py-3 capitalize">
        {o.effective_plan}
        {o.effective_plan !== o.plan_code && (
          <span className="text-slate"> (was {o.plan_code})</span>
        )}
        {o.founding && <span className="ml-1 text-coral-text">★</span>}
      </td>
      <td className="px-3 py-3">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
            STATUS_TONE[o.status],
          )}
        >
          {o.status.replace("_", " ")}
        </span>
        {o.status === "trialing" && o.trial_ends_at && (
          <p className="mt-1 text-[11px] text-slate">
            ends {new Date(o.trial_ends_at).toLocaleDateString()}
          </p>
        )}
        {o.renewal_due && o.current_period_end && (
          <p className="mt-1 text-[11px] font-semibold text-danger-ink">
            period ended {new Date(o.current_period_end).toLocaleDateString()}
          </p>
        )}
      </td>
      <td className="px-3 py-3 text-right font-mono tabular-nums">{o.rooms}</td>
      <td className="px-3 py-3 text-right font-mono tabular-nums">{o.members}</td>
      <td className="px-3 py-3 text-right font-mono tabular-nums">{o.posts_month}</td>
      <td className="px-3 py-3 text-right font-mono tabular-nums">{o.mrr ? mad(o.mrr) : "—"}</td>
      <td
        className={cn(
          "px-3 py-3 text-right font-mono tabular-nums",
          o.overdue && "font-semibold text-danger-ink",
        )}
      >
        {o.balance ? mad(o.balance) : "—"}
        {o.overdue && <p className="font-sans text-[11px]">overdue</p>}
      </td>
    </tr>
  );
}

function SettingsForm({
  initial,
  onSaved,
}: {
  initial: Overview["settings"];
  onSaved: () => Promise<void>;
}) {
  const save = useServerFn(platformSaveSettings);
  const [f, setF] = useState({
    extra_room_mad: initial?.extra_room_mad ?? 79,
    x_account_mad: initial?.x_account_mad ?? 49,
    vat_rate: Number(initial?.vat_rate ?? 20),
    trial_days: initial?.trial_days ?? 14,
    founding_discount_pct: initial?.founding_discount_pct ?? 40,
    payment_instructions: initial?.payment_instructions ?? "",
    seller_name: initial?.seller_name ?? "",
    seller_address: initial?.seller_address ?? "",
    seller_ice: initial?.seller_ice ?? "",
    seller_rc: initial?.seller_rc ?? "",
    seller_if: initial?.seller_if ?? "",
    seller_email: initial?.seller_email ?? "",
  });
  const [busy, setBusy] = useState(false);
  const num = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: Number(e.target.value) });
  const txt =
    (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setF({ ...f, [k]: e.target.value });
  const nul = (v: string) => (v.trim() ? v.trim() : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await save({
        data: {
          ...f,
          payment_instructions: nul(f.payment_instructions),
          seller_name: nul(f.seller_name),
          seller_address: nul(f.seller_address),
          seller_ice: nul(f.seller_ice),
          seller_rc: nul(f.seller_rc),
          seller_if: nul(f.seller_if),
          seller_email: nul(f.seller_email),
        },
      });
      toast.success("Billing settings saved.");
      await onSaved();
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  const input = cn(M_FIELD, "h-11");
  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-4 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
        <h2 className="font-display text-[1.35rem] text-ink">Prices and rules</h2>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className={M_LABEL}>Extra room (MAD / month)</span>
            <input
              type="number"
              className={input}
              value={f.extra_room_mad}
              onChange={num("extra_room_mad")}
            />
          </label>
          <label>
            <span className={M_LABEL}>X account (MAD / month)</span>
            <input
              type="number"
              className={input}
              value={f.x_account_mad}
              onChange={num("x_account_mad")}
            />
          </label>
          <label>
            <span className={M_LABEL}>VAT %</span>
            <input
              type="number"
              step="0.01"
              className={input}
              value={f.vat_rate}
              onChange={num("vat_rate")}
            />
          </label>
          <label>
            <span className={M_LABEL}>Trial days</span>
            <input
              type="number"
              className={input}
              value={f.trial_days}
              onChange={num("trial_days")}
            />
          </label>
          <label>
            <span className={M_LABEL}>Founding discount %</span>
            <input
              type="number"
              className={input}
              value={f.founding_discount_pct}
              onChange={num("founding_discount_pct")}
            />
          </label>
        </div>
        <label className="block">
          <span className={M_LABEL}>How to pay (shown to customers)</span>
          <textarea
            rows={5}
            className={cn(M_FIELD, "py-3")}
            value={f.payment_instructions}
            onChange={txt("payment_instructions")}
            placeholder="Bank, RIB, beneficiary, reference to use…"
          />
        </label>
        <p className="text-[12px] text-slate">
          Plan prices live in the plans table; change them there so every page stays in sync.
        </p>
      </section>
      <section className="space-y-4 rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
        <h2 className="font-display text-[1.35rem] text-ink">Seller on invoices</h2>
        <label className="block">
          <span className={M_LABEL}>Legal name</span>
          <input className={input} value={f.seller_name} onChange={txt("seller_name")} />
        </label>
        <label className="block">
          <span className={M_LABEL}>Address</span>
          <input className={input} value={f.seller_address} onChange={txt("seller_address")} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label>
            <span className={M_LABEL}>ICE</span>
            <input className={input} value={f.seller_ice} onChange={txt("seller_ice")} />
          </label>
          <label>
            <span className={M_LABEL}>RC</span>
            <input className={input} value={f.seller_rc} onChange={txt("seller_rc")} />
          </label>
          <label>
            <span className={M_LABEL}>IF</span>
            <input className={input} value={f.seller_if} onChange={txt("seller_if")} />
          </label>
        </div>
        <label className="block">
          <span className={M_LABEL}>Billing email</span>
          <input
            type="email"
            className={input}
            value={f.seller_email}
            onChange={txt("seller_email")}
          />
        </label>
        <button type="submit" disabled={busy} className={pillClass("coral", "md", "w-full")}>
          <span className="tw-pill-label relative">{busy ? "Saving…" : "Save settings"}</span>
          <PillKnob tone="coral" size="md" busy={busy} />
        </button>
      </section>
    </form>
  );
}
