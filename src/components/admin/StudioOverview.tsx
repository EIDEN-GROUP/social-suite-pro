import { useMemo, useState } from "react";
import { CountUp } from "./CountUp";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Clock,
  ExternalLink,
  MessageSquareText,
  RotateCcw,
  Search,
  Send,
  Upload,
} from "lucide-react";
import type { Company } from "@/lib/types";
import { postedAgo } from "@/lib/posted";
import { ArtSlot } from "@/components/twino/art";
import { TwinoMark } from "@/components/twino/logo";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { fr as frLocale } from "date-fns/locale";
import { useL, useLocale, type Locale } from "@/lib/i18n";

/** postedAgo in the reader's language ("il y a 2 heures"). */
function agoIn(iso: string, locale: Locale) {
  if (locale !== "fr") return postedAgo(iso);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, { addSuffix: true, locale: frLocale });
}

export interface CompanyStats {
  pending: number;
  approved: number;
  rejected: number;
  posted: number;
  lastPosted: string | null;
}

type Totals = CompanyStats;

const card =
  "rounded-[24px] bg-white shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)]";

function sum(stats: Record<string, CompanyStats>): Totals {
  const t: Totals = { pending: 0, approved: 0, rejected: 0, posted: 0, lastPosted: null };
  for (const s of Object.values(stats)) {
    t.pending += s.pending;
    t.approved += s.approved;
    t.rejected += s.rejected;
    t.posted += s.posted;
    if (s.lastPosted && (!t.lastPosted || s.lastPosted > t.lastPosted)) t.lastPosted = s.lastPosted;
  }
  return t;
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

/* ----------------------------------------------------------- main column */

export function StudioOverview({
  name,
  companies,
  stats,
  onNew,
}: {
  name: string;
  companies: Company[];
  stats: Record<string, CompanyStats>;
  onNew: () => void;
}) {
  const L = useL();
  const locale = useLocale();
  const t = useMemo(() => sum(stats), [stats]);
  const decided = t.approved + t.rejected + t.pending;
  const rate = pct(t.approved, decided);

  const ranked = useMemo(
    () =>
      companies
        .map((c) => ({ c, s: stats[c.id] }))
        .filter((r) => r.s && r.s.approved + r.s.pending + r.s.rejected > 0)
        .sort(
          (a, b) =>
            b.s!.approved +
            b.s!.pending +
            b.s!.rejected -
            (a.s!.approved + a.s!.pending + a.s!.rejected),
        )
        .slice(0, 6),
    [companies, stats],
  );
  const maxBar = Math.max(1, ...ranked.map((r) => r.s!.approved + r.s!.pending + r.s!.rejected));

  return (
    <div className="tw-stagger-kids space-y-5">
      {/* header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[2rem] leading-tight">
            {L("Dashboard", "Tableau de bord")}
          </h1>
          <p className="mt-1 text-[15px] text-ink-2">
            {L(`Hello ${name}, welcome back!`, `Bonjour ${name}, content de vous revoir !`)}
          </p>
        </div>
        <div className="flex gap-2">
          {[
            { to: "/admin/calendar", label: L("Calendar", "Calendrier"), icon: CalendarDays },
            { to: "/admin/publishing", label: L("Publishing", "Publication"), icon: Send },
          ].map((b) => (
            <Link
              key={b.to}
              to={b.to}
              aria-label={b.label}
              title={b.label}
              className="grid h-11 w-11 place-items-center rounded-[14px] bg-white text-ink shadow-[0_6px_18px_-10px_rgba(34,34,34,0.35)] transition-transform hover:-translate-y-0.5"
            >
              <b.icon className="h-5 w-5" strokeWidth={2} />
            </Link>
          ))}
        </div>
      </div>

      {/* banner + stat */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#FFB49E] via-[#FFCDBD] to-[#FFE9E1] p-7 sm:p-8">
          <div className="relative z-10 max-w-[300px]">
            <p className="text-[1.35rem] leading-snug text-ink">
              {L("Every client, in", "Tous vos clients,")}
              <br />
              <span className="font-display font-bold">
                {L("one review room.", "un seul espace de validation.")}
              </span>
            </p>
            <p className="mt-2 text-sm text-ink-2">
              {L(
                "Add a client, upload the posts, send the link.",
                "Ajoutez un client, importez les publications, envoyez le lien.",
              )}
            </p>
            <button type="button" onClick={onNew} className={pillClass("white", "md", "mt-5")}>
              <span className="tw-pill-label relative whitespace-nowrap">
                {L("New company", "Nouveau client")}
              </span>
              <PillKnob tone="white" size="md" />
            </button>
          </div>
          <div className="pointer-events-none absolute -bottom-6 right-0 hidden h-[118%] w-[52%] sm:block">
            <ArtSlot
              name="platforms-hub"
              alt=""
              className="object-contain object-right-bottom"
              fallback={null}
            />
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-[24px] bg-coral-strong p-6 text-center text-white shadow-[0_20px_40px_-20px_rgba(212,61,26,0.7)]">
          <span className="relative grid h-14 w-16 place-items-center rounded-[18px] bg-white text-coral-strong">
            <MessageSquareText className="h-6 w-6" strokeWidth={2} />
            <span className="absolute -bottom-1.5 left-4 h-3 w-3 rotate-45 bg-white" />
          </span>
          <p className="mt-5 font-display text-[2.4rem] leading-none tabular-nums">
            <CountUp value={t.pending} />
          </p>
          <p className="mt-2 text-sm text-white/90">
            {L("Waiting for approval", "En attente de validation")}
          </p>
        </div>
      </div>

      {/* charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className={cn(card, "p-6")}>
          <p className="font-semibold text-ink">
            {L("Approvals by client", "Validations par client")}
          </p>
          <p className="mt-0.5 text-xs text-slate">
            {L(
              "Approved, waiting and changes requested",
              "Validé, en attente et modifications demandées",
            )}
          </p>
          {ranked.length === 0 ? (
            <p className="mt-10 text-sm text-slate">
              {L(
                "No posts sent for review yet.",
                "Aucune publication envoyée en validation pour l’instant.",
              )}
            </p>
          ) : (
            <ul className="mt-5 space-y-3.5">
              {ranked.map(({ c, s }) => {
                const total = s!.approved + s!.pending + s!.rejected;
                return (
                  <li key={c.id}>
                    <div className="flex items-baseline justify-between text-[13px]">
                      <span className="truncate font-medium text-ink">{c.name}</span>
                      <span className="tabular-nums text-slate">
                        {s!.approved}/{total}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-canvas"
                      style={{ width: `${Math.max(18, (total / maxBar) * 100)}%` }}
                    >
                      <span
                        className="bg-success"
                        style={{ width: `${pct(s!.approved, total)}%` }}
                      />
                      <span
                        className="bg-pending"
                        style={{ width: `${pct(s!.pending, total)}%` }}
                      />
                      <span className="bg-coral" style={{ width: `${pct(s!.rejected, total)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-5 flex gap-4 text-xs text-slate">
            <Legend c="bg-success" l={L("Approved", "Validé")} />
            <Legend c="bg-pending" l={L("Waiting", "En attente")} />
            <Legend c="bg-coral" l={L("Changes", "Modifications")} />
          </div>
        </div>

        <div className={cn(card, "flex items-center gap-6 p-6")}>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{L("Approval rate", "Taux de validation")}</p>
            <p className="mt-0.5 text-xs text-slate">
              {L("All posts clients have seen", "Toutes les publications vues par vos clients")}
            </p>
            <dl className="mt-6 space-y-3 text-sm">
              <Row
                dot="bg-success"
                label={L("Approved", "Validé")}
                value={<CountUp value={rate} suffix="%" />}
              />
              <Row
                dot="bg-pending"
                label={L("Waiting", "En attente")}
                value={<CountUp value={pct(t.pending, decided)} suffix="%" />}
              />
              <Row
                dot="bg-coral"
                label={L("Changes", "Modifications")}
                value={<CountUp value={pct(t.rejected, decided)} suffix="%" />}
              />
            </dl>
          </div>
          <Ring value={rate} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <Mini
          icon={Upload}
          label={L("Posted", "Publié")}
          value={t.posted}
          sub={
            t.lastPosted
              ? L(
                  `Last ${postedAgo(t.lastPosted)}`,
                  `Dernière publication ${agoIn(t.lastPosted, locale)}`,
                )
              : L("Nothing posted yet", "Rien de publié pour l’instant")
          }
        />
        <Mini
          icon={RotateCcw}
          label={L("Changes requested", "Modifications demandées")}
          value={t.rejected}
          sub={L("Waiting on your team", "À traiter par votre équipe")}
        />
      </div>
    </div>
  );
}

function Legend({ c, l }: { c: string; l: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("h-2 w-2 rounded-full", c)} />
      {l}
    </span>
  );
}

function Row({ dot, label, value }: { dot: string; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="inline-flex items-center gap-2 text-ink-2">
        <span className={cn("h-2 w-2 rounded-full", dot)} />
        {label}
      </dt>
      <dd className="font-display text-lg tabular-nums text-ink">{value}</dd>
    </div>
  );
}

function Ring({ value }: { value: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[140px] w-[140px] shrink-0">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#F6F5F2" strokeWidth="12" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#1F9D6B"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * value) / 100}
          className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(.16,1,.3,1)]"
        />
      </svg>
      <span className="absolute inset-[30%] grid place-items-center rounded-full bg-coral-soft">
        <TwinoMark className="h-9 w-9" />
      </span>
    </div>
  );
}

function Mini({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Upload;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className={cn(card, "flex items-center gap-4 p-5")}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-coral-soft text-coral-text">
        <Icon className="h-5 w-5" strokeWidth={2} />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate">{label}</p>
        <p className="font-display text-2xl tabular-nums text-ink">
          <CountUp value={value} />
        </p>
        <p className="truncate text-xs text-slate">{sub}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- right rail */

export function StudioRail({
  companies,
  stats,
  query,
  setQuery,
}: {
  companies: Company[];
  stats: Record<string, CompanyStats>;
  query: string;
  setQuery: (q: string) => void;
}) {
  const L = useL();
  const [selId, setSelId] = useState<string | null>(null);
  const sel = companies.find((c) => c.id === selId) ?? companies[0];
  const s = sel ? stats[sel.id] : undefined;
  const total = s ? s.approved + s.pending + s.rejected : 0;
  const t = useMemo(() => sum(stats), [stats]);

  return (
    <aside className="tw-stagger-kids space-y-5 xl:sticky xl:top-6">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={L("Search clients", "Rechercher un client")}
          className="h-12 w-full rounded-full border border-mist bg-white pl-11 pr-4 text-sm outline-none focus:border-ink"
        />
      </label>

      {sel && (
        <div className={cn(card, "p-5")}>
          <div className="flex items-center gap-3">
            <span
              className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[14px] text-lg font-bold text-white"
              style={{ background: sel.accent_color || "#222222" }}
            >
              {sel.logo_url ? (
                <img src={sel.logo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                sel.name.slice(0, 1).toUpperCase()
              )}
            </span>
            <div className="min-w-0 flex-1">
              <label className="relative block">
                <span className="sr-only">Client</span>
                <select
                  value={sel.id}
                  onChange={(e) => setSelId(e.target.value)}
                  className="w-full cursor-pointer appearance-none truncate bg-transparent pr-6 font-semibold text-ink outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              </label>
              <a
                href={`/c/${sel.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-slate hover:text-ink"
              >
                /c/{sel.slug} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <Metric
              icon={CircleCheck}
              label={L("Approved", "Validé")}
              value={s?.approved ?? 0}
              total={total}
              bar="bg-success"
            />
            <Metric
              icon={Clock}
              label={L("Waiting", "En attente")}
              value={s?.pending ?? 0}
              total={total}
              bar="bg-pending"
            />
            <Metric
              icon={RotateCcw}
              label={L("Changes", "Modifs")}
              value={s?.rejected ?? 0}
              total={total}
              bar="bg-coral"
            />
          </div>
          <Link
            to="/admin/companies/$slug"
            params={{ slug: sel.slug }}
            className={pillClass("blush", "sm", "mt-6 w-full")}
          >
            <span className="tw-pill-label relative whitespace-nowrap">
              {L("Open workspace", "Ouvrir l’espace")}
            </span>
            <PillKnob tone="blush" size="sm" />
          </Link>
        </div>
      )}

      <div className="relative overflow-hidden rounded-[24px] bg-ink p-6 text-white">
        <p className="font-display text-[2.4rem] leading-none tabular-nums">
          <CountUp value={t.approved + t.pending + t.rejected + t.posted} />
        </p>
        <p className="mt-2 text-sm text-white/80">
          {L(
            `Posts across ${companies.length} ${companies.length === 1 ? "client" : "clients"}`,
            `Publications sur ${companies.length} ${companies.length === 1 ? "client" : "clients"}`,
          )}
        </p>
        <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-white/10">
          {[
            ["bg-success", t.approved],
            ["bg-pending", t.pending],
            ["bg-coral", t.rejected],
            ["bg-white/60", t.posted],
          ].map(([c, v], i) => (
            <span
              key={i}
              className={String(c)}
              style={{
                width: `${pct(Number(v), t.approved + t.pending + t.rejected + t.posted)}%`,
              }}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 opacity-90">
          <TwinoMark className="h-full w-full" dark />
        </div>
      </div>
    </aside>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  total,
  bar,
}: {
  icon: typeof Clock;
  label: string;
  value: number;
  total: number;
  bar: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="w-14">
        <p className="font-display text-2xl leading-none tabular-nums text-ink">
          <CountUp value={value} />
        </p>
        <p className="mt-1 text-[11px] text-slate">{label}</p>
      </div>
      <div className="flex-1">
        <div className="h-2 overflow-hidden rounded-full bg-canvas">
          <div
            className={cn("h-full rounded-full transition-[width] duration-700", bar)}
            style={{ width: `${pct(value, total)}%` }}
          />
        </div>
      </div>
      <Icon className="h-4 w-4 text-slate" strokeWidth={2} aria-hidden />
    </div>
  );
}
