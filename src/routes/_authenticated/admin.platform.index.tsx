import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2 } from "lucide-react";
import {
  IcAlert,
  IcGear,
  IcInbox,
  IcSearch,
  IcTeam,
  IcTrend,
  IcWorkspace,
} from "@/components/admin/StudioIcons";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { PLAN_META } from "@/components/twino/pricing";
import artTransfer from "@/assets/twino/art/billing-transfer.webp";
import artPlans from "@/assets/twino/art/billing-plans.webp";
import artInvoices from "@/assets/twino/art/billing-invoices.webp";
import artInvoice from "@/assets/twino/art/ws-billing.webp";
import { friendlyError, mad } from "@/lib/workspace";
import { intlTag, useL, useLocale } from "@/lib/i18n";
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

type LFn = ReturnType<typeof useL>;

/** Status shown to people; the database value stays as it is. */
function statusLabel(s: string, L: LFn) {
  const map: Record<string, string> = {
    all: L("all", "tous"),
    trialing: L("trialing", "en essai"),
    active: L("active", "actif"),
    past_due: L("past due", "impayé"),
    overdue: L("overdue", "en retard"),
    locked: L("locked", "verrouillé"),
    canceled: L("canceled", "résilié"),
  };
  return map[s] ?? s.replace("_", " ");
}

function PlatformPage() {
  const L = useL();
  const locale = useLocale();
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
      toast.error(friendlyError(e, locale));
    }
  }, [overview, locale]);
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
  const orgName = (id: string) =>
    data?.orgs.find((o) => o.id === id)?.name ?? L("Workspace", "Espace de travail");

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[1180px] space-y-5 pt-7">
        <section className="relative overflow-hidden rounded-[28px] bg-[#232322] p-6 text-white sm:p-8">
          <img
            src={artTransfer}
            alt=""
            aria-hidden
            className="pointer-events-none absolute -right-4 top-6 hidden w-[260px] opacity-95 lg:block"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <div className="relative flex flex-wrap items-end justify-between gap-5 lg:pr-[260px]">
            <div>
              <p className="inline-flex items-center gap-2 text-[13px] text-white/60">
                <span className="h-2 w-2 rounded-full bg-coral" />{" "}
                {L("Twino platform · EIDEN only", "Plateforme Twino · EIDEN uniquement")}
              </p>
              <h1 className="mt-2 font-display text-[2.6rem] leading-none tracking-[-0.045em] sm:text-[3.2rem]">
                {L("Every agency on Twino", "Toutes les agences sur Twino")}
              </h1>
            </div>
            <div className="inline-flex flex-wrap gap-1 rounded-full bg-white/10 p-1.5">
              {(
                [
                  ["workspaces", L("Workspaces", "Espaces de travail"), IcWorkspace],
                  [
                    "requests",
                    `${L("Requests", "Demandes")}${data?.requests.length ? ` · ${data.requests.length}` : ""}`,
                    IcInbox,
                  ],
                  ["settings", L("Billing settings", "Réglages de facturation"), IcGear],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  aria-pressed={tab === id}
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-colors",
                    tab === id ? "bg-white text-ink" : "text-white/75 hover:text-white",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mt-7 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:pr-[260px]">
            {[
              {
                l: L("Monthly recurring", "Revenu mensuel"),
                v: mad(mrr),
                tone: "#D8F1E2",
                i: IcTrend,
              },
              {
                l: L("Paying workspaces", "Espaces payants"),
                v: String(paying),
                tone: "#E4EEFB",
                i: IcWorkspace,
              },
              { l: L("On trial", "En essai"), v: String(trials), tone: "#FFF0C4", i: IcTeam },
              {
                l: L("Unpaid invoices", "Factures impayées"),
                v: mad(due),
                tone: due > 0 ? "#FFDCD1" : "#F1F0EC",
                i: IcAlert,
              },
            ].map((k) => (
              <div key={k.l} className="rounded-[18px] p-4 text-ink" style={{ background: k.tone }}>
                <k.i className="h-6 w-6 text-ink" />
                <p className="mt-2 font-display text-[1.6rem] leading-none tracking-[-0.035em] tabular-nums">
                  {k.v}
                </p>
                <p className="mt-1.5 text-[12px] text-ink/65">{k.l}</p>
              </div>
            ))}
          </div>
        </section>

        {tab === "workspaces" && (
          <section className="rounded-[26px] bg-white p-4 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative min-w-[200px] flex-1">
                <IcSearch className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={L("Search workspaces", "Rechercher un espace")}
                  className="tw-bare h-10 w-full rounded-full border border-mist bg-canvas pl-10 pr-4 text-[14px] outline-none focus:border-ink"
                />
              </label>
              {["all", "trialing", "active", "past_due", "overdue", "locked"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cn(
                    "h-10 rounded-full px-4 text-[13px] font-medium capitalize transition-colors",
                    filter === f ? "bg-ink text-white" : "bg-canvas text-ink-2 hover:text-ink",
                  )}
                >
                  {statusLabel(f, L)}
                </button>
              ))}
            </div>
            {!data ? (
              <p className="py-10 text-center text-sm text-slate">{L("Loading…", "Chargement…")}</p>
            ) : orgs.length === 0 ? (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-[20px] bg-canvas py-10 text-center">
                <img
                  src={artPlans}
                  alt=""
                  aria-hidden
                  className="h-20 w-auto"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <p className="text-[14px] text-ink-2">
                  {L("No workspaces match.", "Aucun espace ne correspond.")}
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[13px]">
                  <thead className="text-[12px] uppercase tracking-[0.06em] text-slate">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{L("Workspace", "Espace")}</th>
                      <th className="px-3 py-2 font-semibold">{L("Plan", "Abonnement")}</th>
                      <th className="px-3 py-2 font-semibold">{L("Status", "Statut")}</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {L("Rooms", "Espaces clients")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">{L("Team", "Équipe")}</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {L("Posts / mo", "Publ. / mois")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {L("MRR", "Revenu mensuel")}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {L("Balance", "Solde")}
                      </th>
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
          <section className="rounded-[26px] bg-white p-4 shadow-[var(--shadow-card)] sm:p-6">
            {!data?.requests.length ? (
              <div className="flex flex-col items-center gap-3 rounded-[20px] bg-canvas py-10 text-center">
                <img
                  src={artInvoices}
                  alt=""
                  aria-hidden
                  className="h-24 w-auto"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <p className="text-[14px] text-ink-2">
                  {L(
                    "No open requests. Plan changes agencies ask for land here.",
                    "Aucune demande en cours. Les changements d’abonnement demandés par les agences arrivent ici.",
                  )}
                </p>
              </div>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {data.requests.map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-col gap-3 rounded-[22px] p-5"
                    style={{
                      background: (r.plan_code && PLAN_META[r.plan_code]?.fill) || "#FFF0EB",
                    }}
                  >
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
                            L(
                              `${data.plans.find((p) => p.code === r.plan_code)?.name} plan`,
                              `Abonnement ${data.plans.find((p) => p.code === r.plan_code)?.name}`,
                            ),
                          r.extra_rooms &&
                            (r.extra_rooms === 1
                              ? L("1 extra room", "1 espace client en plus")
                              : L(
                                  `${r.extra_rooms} extra rooms`,
                                  `${r.extra_rooms} espaces clients en plus`,
                                )),
                          r.billing_cycle &&
                            (r.billing_cycle === "yearly"
                              ? L("yearly", "annuel")
                              : r.billing_cycle === "monthly"
                                ? L("monthly", "mensuel")
                                : r.billing_cycle),
                        ]
                          .filter(Boolean)
                          .join(" · ")}{" "}
                        · {new Date(r.created_at).toLocaleDateString(intlTag(locale))}
                      </p>
                      {r.note && (
                        <p className="mt-1 text-[13px] italic text-slate">
                          {L("“", "« ")}
                          {r.note}
                          {L("”", " »")}
                        </p>
                      )}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={async () => {
                          await handle({ data: { id: r.id, status: "declined" } });
                          void load();
                        }}
                        className="h-10 rounded-full bg-white/70 px-4 text-[13px] font-semibold text-ink-2 hover:bg-white"
                      >
                        {L("Decline", "Refuser")}
                      </button>
                      <button
                        onClick={async () => {
                          await handle({ data: { id: r.id, status: "done" } });
                          void load();
                        }}
                        className="h-10 rounded-full bg-ink px-4 text-[13px] font-semibold text-white transition-colors hover:bg-coral-strong"
                      >
                        {L("Mark handled", "Marquer traitée")}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[12px] text-slate">
              {L(
                "Handle a request by opening the workspace: set the plan, issue the invoice, record the payment.",
                "Pour traiter une demande, ouvrez l’espace : changez l’abonnement, émettez la facture, enregistrez le paiement.",
              )}
            </p>
          </section>
        )}

        {tab === "settings" && data && <SettingsForm initial={data.settings} onSaved={load} />}
      </div>
    </main>
  );
}

function Row({ o }: { o: PlatformOrg }) {
  const L = useL();
  const locale = useLocale();
  const date = (iso: string) => new Date(iso).toLocaleDateString(intlTag(locale));
  return (
    <tr className="transition-colors hover:bg-canvas/70">
      <td className="px-3 py-3.5">
        <div className="flex items-center gap-3">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] font-display text-[15px] font-semibold"
            style={{
              background: PLAN_META[o.effective_plan]?.fill ?? "#F1F0EC",
              color: o.effective_plan === "studio" ? "#fff" : "var(--color-ink)",
            }}
          >
            {o.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <Link
              to="/admin/platform/$orgId"
              params={{ orgId: o.id }}
              className="font-semibold text-ink hover:underline"
            >
              {o.name}
            </Link>
            <p className="font-mono text-[11px] text-slate">
              {L("since", "depuis le")} {date(o.created_at)}
              {o.open_requests > 0 && (
                <span className="ml-2 rounded-full bg-coral px-1.5 py-0.5 font-sans font-semibold text-white">
                  {L("request", "demande")}
                </span>
              )}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 capitalize">
        <span
          className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold"
          style={{
            background: PLAN_META[o.effective_plan]?.fill ?? "#F1F0EC",
            color: o.effective_plan === "studio" ? "#fff" : "var(--color-ink)",
          }}
        >
          {o.effective_plan}
        </span>
        {o.effective_plan !== o.plan_code && (
          <span className="text-slate">
            {" "}
            ({L("was", "avant")} {o.plan_code})
          </span>
        )}
        {o.founding && (
          <span className="ml-1.5 rounded-full bg-coral-soft px-2 py-0.5 text-[11px] font-semibold text-coral-text">
            {L("Founding", "Fondateur")}
          </span>
        )}
      </td>
      <td className="px-3 py-3">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
            STATUS_TONE[o.status],
          )}
        >
          {statusLabel(o.status, L)}
        </span>
        {o.status === "trialing" && o.trial_ends_at && (
          <p className="mt-1 text-[11px] text-slate">
            {L("ends", "fin le")} {date(o.trial_ends_at)}
          </p>
        )}
        {o.renewal_due && o.current_period_end && (
          <p className="mt-1 text-[11px] font-semibold text-danger-ink">
            {L("period ended", "période terminée le")} {date(o.current_period_end)}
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
        {o.overdue && <p className="font-sans text-[11px]">{L("overdue", "en retard")}</p>}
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
  const L = useL();
  const locale = useLocale();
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
      toast.success(L("Billing settings saved.", "Réglages de facturation enregistrés."));
      await onSaved();
    } catch (err) {
      toast.error(friendlyError(err, locale));
    } finally {
      setBusy(false);
    }
  }

  const input = cn(M_FIELD, "h-11 border-transparent bg-white/85");
  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-2">
      <section className="relative space-y-4 overflow-hidden rounded-[26px] bg-[#E4EEFB] p-6 sm:p-7">
        <img
          src={artPlans}
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-4 top-3 h-[78px]"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
        <div className="relative min-h-[60px] pr-[150px]">
          <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">
            {L("Prices and rules", "Tarifs et règles")}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink-2">
            {L(
              "What every agency pays on top of its plan.",
              "Ce que chaque agence paie en plus de son abonnement.",
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className={M_LABEL}>
              {L("Extra room (MAD / month)", "Espace client en plus (MAD / mois)")}
            </span>
            <input
              type="number"
              className={input}
              value={f.extra_room_mad}
              onChange={num("extra_room_mad")}
            />
          </label>
          <label>
            <span className={M_LABEL}>{L("X account (MAD / month)", "Compte X (MAD / mois)")}</span>
            <input
              type="number"
              className={input}
              value={f.x_account_mad}
              onChange={num("x_account_mad")}
            />
          </label>
          <label>
            <span className={M_LABEL}>{L("VAT %", "TVA %")}</span>
            <input
              type="number"
              step="0.01"
              className={input}
              value={f.vat_rate}
              onChange={num("vat_rate")}
            />
          </label>
          <label>
            <span className={M_LABEL}>{L("Trial days", "Jours d’essai")}</span>
            <input
              type="number"
              className={input}
              value={f.trial_days}
              onChange={num("trial_days")}
            />
          </label>
          <label>
            <span className={M_LABEL}>{L("Founding discount %", "Remise fondateur %")}</span>
            <input
              type="number"
              className={input}
              value={f.founding_discount_pct}
              onChange={num("founding_discount_pct")}
            />
          </label>
        </div>
        <label className="block">
          <span className={M_LABEL}>
            {L("How to pay (shown to customers)", "Comment payer (visible par les clients)")}
          </span>
          <textarea
            rows={5}
            className={cn(M_FIELD, "border-transparent bg-white/85 py-3")}
            value={f.payment_instructions}
            onChange={txt("payment_instructions")}
            placeholder={L(
              "Bank, RIB, beneficiary, reference to use…",
              "Banque, RIB, bénéficiaire, référence à indiquer…",
            )}
          />
        </label>
        <p className="text-[12px] text-slate">
          {L(
            "Plan prices live in the plans table; change them there so every page stays in sync.",
            "Les prix des abonnements sont dans la table plans ; modifiez-les là-bas pour que toutes les pages restent à jour.",
          )}
        </p>
      </section>
      <section className="relative space-y-4 overflow-hidden rounded-[26px] bg-[#FFF0C4] p-6 sm:p-7">
        <img
          src={artInvoice}
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-4 top-3 h-[82px]"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
        <div className="relative min-h-[60px] pr-[110px]">
          <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">
            {L("Seller on invoices", "Vendeur sur les factures")}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink-2">
            {L(
              "Your company details, printed on every invoice.",
              "Les coordonnées de votre société, imprimées sur chaque facture.",
            )}
          </p>
        </div>
        <label className="block">
          <span className={M_LABEL}>{L("Legal name", "Raison sociale")}</span>
          <input className={input} value={f.seller_name} onChange={txt("seller_name")} />
        </label>
        <label className="block">
          <span className={M_LABEL}>{L("Address", "Adresse")}</span>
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
          <span className={M_LABEL}>{L("Billing email", "E-mail de facturation")}</span>
          <input
            type="email"
            className={input}
            value={f.seller_email}
            onChange={txt("seller_email")}
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="tw-plan-cta tw-cta-solid"
          style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
        >
          <span>{busy ? L("Saving…", "Enregistrement…") : L("Save settings", "Enregistrer")}</span>
          <span className="tw-plan-knob" aria-hidden>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" strokeWidth={2.5} />
            )}
          </span>
        </button>
      </section>
    </form>
  );
}
