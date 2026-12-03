import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { ApprovalStatus, Company, Platform } from "@/lib/types";
import { Media } from "@/components/Media";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { ArtSlot, artUrl } from "@/components/twino/art";
import { IcLink } from "./StudioIcons";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { CountUp } from "./CountUp";
import { ClientDot, Dropdown } from "./Dropdown";
import { cn } from "@/lib/utils";
import { intlTag, useL, useLocale, type Locale } from "@/lib/i18n";

type Row = {
  id: string;
  company_id: string;
  platform: Platform;
  post_type: string;
  status: ApprovalStatus;
  caption: string | null;
  media_url: string | null;
  media_type: string | null;
  created_at: string;
  decided_at: string | null;
  posted_at: string | null;
};

const DAY = 86_400_000;
const CARD = "rounded-[20px] border border-[#ECEBE7] bg-white";
const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  twitter: "X",
};
const STATUS: Record<ApprovalStatus, { label: string; fr: string; cls: string }> = {
  pending: { label: "Waiting", fr: "En attente", cls: "bg-pending-soft text-pending-ink" },
  approved: { label: "Approved", fr: "Validé", cls: "bg-success-soft text-success-ink" },
  rejected: { label: "Changes", fr: "Modifications", cls: "bg-danger-soft text-danger-ink" },
  posted: { label: "Posted", fr: "Publié", cls: "bg-[#EAF0FC] text-[#2349A3]" },
};
const isYes = (s: ApprovalStatus) => s === "approved" || s === "posted";
const ms = (iso: string | null) => (iso ? new Date(iso).getTime() : NaN);
/** One fixed zone, so the server render and the browser agree on every date. */
const TZ = "Africa/Casablanca";
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const lastTouch = (r: Row) => r.posted_at ?? r.decided_at ?? r.created_at;
const shortDate = (iso: string, locale: Locale) =>
  new Date(iso).toLocaleDateString(intlTag(locale), {
    timeZone: TZ,
    day: "numeric",
    month: "short",
  });
const time = (iso: string, locale: Locale) =>
  new Date(iso).toLocaleTimeString(intlTag(locale), {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });

function useRows(demo?: Row[]) {
  const [rows, setRows] = useState<Row[]>(demo ?? []);
  const [loading, setLoading] = useState(!demo);
  useEffect(() => {
    if (demo) return;
    let alive = true;
    void (async () => {
      const all: Row[] = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await supabase
          .from("posts")
          .select(
            "id, company_id, platform, post_type, status, caption, media_url, media_type, created_at, decided_at, posted_at",
          )
          .range(from, from + 999);
        if (!data) break;
        all.push(...(data as Row[]));
        if (data.length < 1000) break;
      }
      if (alive) {
        setRows(all);
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return { rows, loading };
}

/* ------------------------------------------------------------------ page */

export type DashboardRow = Row;

export function StudioDashboard({
  companies,
  onNew,
  demoRows,
}: {
  companies: Company[];
  onNew: () => void;
  /** Homepage demo: render with these rows instead of loading from the database. */
  demoRows?: Row[];
}) {
  const L = useL();
  const { rows: allRows, loading } = useRows(demoRows);
  // Archived clients keep their posts, but they no longer count on the dashboard.
  const rows = useMemo(() => {
    const live = new Set(companies.filter((c) => !c.archived_at).map((c) => c.id));
    return allRows.filter((r) => live.has(r.company_id));
  }, [allRows, companies]);
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);

  const k = useMemo(() => {
    const now = Date.now();
    const in7 = (iso: string | null) => now - ms(iso) <= 7 * DAY;
    const in7to14 = (iso: string | null) => {
      const a = now - ms(iso);
      return a > 7 * DAY && a <= 14 * DAY;
    };
    const month = new Date();
    const sameMonth = (iso: string | null, offset: number) => {
      if (!iso) return false;
      const d = new Date(iso);
      const m = new Date(month.getFullYear(), month.getMonth() + offset, 1);
      return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
    };
    const pending = rows.filter((r) => r.status === "pending");
    const decided = rows.filter((r) => r.status !== "pending");
    const rateOf = (list: Row[]) =>
      list.length
        ? Math.round((list.filter((r) => isYes(r.status)).length / list.length) * 100)
        : null;
    const rate = rateOf(decided);
    const rateRecent = rateOf(decided.filter((r) => now - ms(r.decided_at) <= 30 * DAY));
    const ratePrev = rateOf(
      decided.filter((r) => {
        const a = now - ms(r.decided_at);
        return a > 30 * DAY && a <= 60 * DAY;
      }),
    );
    const yesWeek = rows.filter((r) => isYes(r.status) && in7(r.decided_at)).length;
    const yesPrev = rows.filter((r) => isYes(r.status) && in7to14(r.decided_at)).length;
    const postedMonth = rows.filter((r) => sameMonth(r.posted_at, 0)).length;
    const postedPrev = rows.filter((r) => sameMonth(r.posted_at, -1)).length;
    const change = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : null);
    const changes = rows.filter((r) => r.status === "rejected");
    const changesWeek = changes.filter((r) => in7(r.decided_at)).length;
    return {
      changes: changes.length,
      changesWeek,
      pending: pending.length,
      newPending: pending.filter((r) => in7(r.created_at)).length,
      rate,
      rateDelta: rateRecent !== null && ratePrev !== null ? rateRecent - ratePrev : null,
      yesWeek,
      yesDelta: change(yesWeek, yesPrev),
      postedMonth,
      postedDelta: change(postedMonth, postedPrev),
      in7,
    };
  }, [rows]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          {L("Your content dashboard", "Votre tableau de bord")}
        </h1>
        <p className="mt-1 text-[15px] text-ink-2">
          {L(
            "Track approvals and keep every campaign moving.",
            "Suivez les validations et faites avancer chaque campagne.",
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* main column */}
        <div className="min-w-0 space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-6 lg:gap-4 xl:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*]:col-span-2 md:[&>*:nth-child(n+4)]:col-span-3 xl:[&>*]:!col-span-1">
            <Kpi
              label={L("Waiting for review", "En attente de validation")}
              value={k.pending}
              delta={
                k.newPending
                  ? {
                      text: L(`+${k.newPending} this week`, `+${k.newPending} cette semaine`),
                      up: true,
                    }
                  : null
              }
              loading={loading}
            />
            <Kpi
              label={L("Changes requested", "Modifications demandées")}
              value={k.changes}
              delta={
                k.changesWeek
                  ? {
                      text: L(`+${k.changesWeek} this week`, `+${k.changesWeek} cette semaine`),
                      up: true,
                      bad: true,
                    }
                  : null
              }
              loading={loading}
            />
            <Kpi
              label={L("Approval rate", "Taux de validation")}
              value={k.rate}
              suffix="%"
              delta={
                k.rateDelta !== null
                  ? {
                      text: `${k.rateDelta >= 0 ? "+" : ""}${k.rateDelta} pts`,
                      up: k.rateDelta >= 0,
                    }
                  : null
              }
              loading={loading}
            />
            <Kpi
              label={L("Approved this week", "Validées cette semaine")}
              value={k.yesWeek}
              delta={
                k.yesDelta !== null
                  ? { text: `${k.yesDelta >= 0 ? "+" : ""}${k.yesDelta}%`, up: k.yesDelta >= 0 }
                  : null
              }
              loading={loading}
            />
            <Kpi
              label={L("Posted this month", "Publiées ce mois-ci")}
              value={k.postedMonth}
              delta={
                k.postedDelta !== null
                  ? {
                      text: `${k.postedDelta >= 0 ? "+" : ""}${k.postedDelta}%`,
                      up: k.postedDelta >= 0,
                    }
                  : null
              }
              loading={loading}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] 2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Promo onNew={onNew} />
            <div className="grid grid-cols-2 gap-4 lg:col-span-1 2xl:col-span-2">
              {(["instagram", "facebook", "tiktok", "linkedin"] as const).map((p) => {
                const list = rows.filter((r) => r.platform === p);
                return (
                  <PlatformCard
                    key={p}
                    platform={p}
                    total={list.length}
                    week={list.filter((r) => k.in7(r.created_at)).length}
                    posted={list.filter((r) => r.status === "posted").length}
                    loading={loading}
                  />
                );
              })}
            </div>
          </div>

          <RecentPosts rows={rows} byId={byId} loading={loading} />
          <Activity rows={rows} companies={companies} />
        </div>

        {/* right column */}
        <div className="grid min-w-0 grid-cols-1 content-start gap-5 md:grid-cols-2 2xl:grid-cols-1">
          <CalendarCard rows={rows} byId={byId} />
          <div className="space-y-5">
            <ClientsCard companies={companies} rows={rows} in7={k.in7} />
            <ShareCard companies={companies} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ KPI */

function Delta({ text, up, bad = false }: { text: string; up: boolean; bad?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[12px] font-semibold",
        up !== bad ? "text-success-ink" : "text-danger-ink",
      )}
    >
      {up ? (
        <ArrowUp className="h-3 w-3" strokeWidth={3} />
      ) : (
        <ArrowDown className="h-3 w-3" strokeWidth={3} />
      )}
      {text}
    </span>
  );
}

function Kpi({
  label,
  value,
  suffix = "",
  delta,
  loading,
}: {
  label: string;
  /** null: nothing to measure yet, shown as a dash. */
  value: number | null;
  suffix?: string;
  delta: { text: string; up: boolean; bad?: boolean } | null;
  loading: boolean;
}) {
  const L = useL();
  return (
    <div className={cn(CARD, "px-4 py-4 sm:px-5")}>
      <p className="text-[13px] text-slate">{label}</p>
      {loading ? (
        <span className="mt-3 block h-8 w-20 animate-pulse rounded-[8px] bg-canvas" />
      ) : (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-display text-[1.9rem] leading-none tabular-nums text-ink">
            {value === null ? (
              <span
                className="text-slate"
                title={L("No decisions yet", "Aucune décision pour l’instant")}
              >
                –
              </span>
            ) : (
              <CountUp value={value} suffix={suffix} />
            )}
          </span>
          {delta && <Delta {...delta} />}
        </p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- promo + platforms */

function Promo({ onNew }: { onNew: () => void }) {
  const L = useL();
  return (
    <div className="relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-[20px] bg-[#FFE3D8] p-5 2xl:row-span-2 md:min-h-[220px]">
      <div className="absolute -right-4 -top-4 h-[50%] w-[58%]">
        <ArtSlot
          name="platforms-hub"
          alt=""
          className="object-contain object-right-top mix-blend-multiply"
          fallback={null}
        />
      </div>
      <p className="relative max-w-[240px] font-display text-[1.7rem] leading-[1.1] tracking-[-0.02em] text-ink">
        {L(
          "Create content your clients approve in one tap",
          "Créez du contenu que vos clients valident d’un geste",
        )}
      </p>
      <button onClick={onNew} className={pillClass("coral", "md", "relative mt-5 w-full")}>
        <span className="tw-pill-label relative whitespace-nowrap">
          {L("Add a client", "Ajouter un client")}
        </span>
        <PillKnob tone="coral" size="md" icon={Plus} />
      </button>
    </div>
  );
}

function PlatformCard({
  platform,
  total,
  week,
  posted,
  loading,
}: {
  platform: Platform;
  total: number;
  week: number;
  posted: number;
  loading: boolean;
}) {
  const L = useL();
  return (
    <div
      className={cn(
        CARD,
        "group p-4 transition-shadow hover:shadow-[var(--shadow-floating)] sm:p-5",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas">
          <PlatformIcon platform={platform} className="h-[18px] w-[18px]" />
        </span>
        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">
          {PLATFORM_LABEL[platform]}
        </p>
        <Link
          to="/admin/calendar"
          aria-label={L(
            `${PLATFORM_LABEL[platform]} in the calendar`,
            `${PLATFORM_LABEL[platform]} dans le calendrier`,
          )}
          className="hidden h-8 w-8 shrink-0 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors group-hover:bg-ink sm:grid group-hover:text-white"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
      {loading ? (
        <span className="mt-5 block h-7 w-16 animate-pulse rounded-[8px] bg-canvas" />
      ) : (
        <>
          <p className="mt-4 flex items-baseline gap-1.5">
            <span className="font-display text-[1.6rem] leading-none tabular-nums text-ink">
              <CountUp value={total} />
            </span>
            <span className="text-[12px] text-slate">
              {total === 1 ? L("posts", "publication") : L("posts", "publications")}
            </span>
          </p>
          <p className="mt-1.5 text-[12px] text-slate">
            {week > 0 ? (
              <span className="font-semibold text-success-ink">
                <ArrowUp className="mr-0.5 inline h-3 w-3" strokeWidth={3} />+{week}
              </span>
            ) : (
              "0"
            )}{" "}
            {L(
              `this week · ${posted} posted`,
              `cette semaine · ${posted} ${posted === 1 ? "publiée" : "publiées"}`,
            )}
          </p>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- recent posts */

function RecentPosts({
  rows,
  byId,
  loading,
}: {
  rows: Row[];
  byId: Map<string, Company>;
  loading: boolean;
}) {
  const L = useL();
  const locale = useLocale();
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const list = useMemo(() => {
    const now = Date.now();
    return rows
      .filter((r) => range === "all" || now - ms(lastTouch(r)) <= Number(range) * DAY)
      .sort((a, b) => ms(lastTouch(b)) - ms(lastTouch(a)))
      .slice(0, 6);
  }, [rows, range]);

  return (
    <div className={cn(CARD, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-semibold text-ink">
          {L("Latest activity", "Activité récente")}
        </p>
        <div className="flex items-center gap-2">
          <Select
            label={L("Date range", "Période")}
            value={range}
            onChange={(v) => setRange(v as typeof range)}
            options={[
              ["7", L("Last 7 days", "7 derniers jours")],
              ["30", L("Last 30 days", "30 derniers jours")],
              ["all", L("All time", "Depuis le début")],
            ]}
          />
          <Link
            to="/admin/clients"
            aria-label={L("All clients", "Tous les clients")}
            title={L("All clients", "Tous les clients")}
            className="grid h-10 w-10 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors hover:bg-ink hover:text-white"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Phone: one row per post, status always visible. */}
      <ul className="mt-3 divide-y divide-[#F2F1EE] sm:hidden">
        {loading ? (
          [0, 1, 2].map((i) => (
            <li key={i} className="py-2">
              <span className="block h-12 animate-pulse rounded-[10px] bg-canvas" />
            </li>
          ))
        ) : list.length === 0 ? (
          <li className="py-8 text-center text-[14px] text-slate">
            {L("Nothing happened in this period.", "Rien sur cette période.")}
          </li>
        ) : (
          list.map((r) => {
            const c = byId.get(r.company_id);
            const row = (
              <>
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-canvas">
                  <Media post={r} className="h-full w-full object-cover" />
                  <span className="absolute bottom-0.5 right-0.5 grid h-5 w-5 place-items-center rounded-full bg-white">
                    <PlatformIcon platform={r.platform} className="h-3 w-3" />
                  </span>
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[14px] font-medium text-ink">
                    {r.caption?.split("\n")[0] || L("Untitled post", "Publication sans titre")}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-slate">
                    {c?.name ?? "—"} · {shortDate(lastTouch(r), locale)}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                    STATUS[r.status].cls,
                  )}
                >
                  {L(STATUS[r.status].label, STATUS[r.status].fr)}
                </span>
              </>
            );
            return (
              <li key={r.id}>
                {c ? (
                  <Link
                    to="/admin/companies/$slug"
                    params={{ slug: c.slug }}
                    className="flex min-h-[60px] items-center gap-3 py-2.5"
                  >
                    {row}
                  </Link>
                ) : (
                  <div className="flex min-h-[60px] items-center gap-3 py-2.5">{row}</div>
                )}
              </li>
            );
          })
        )}
      </ul>

      <div className="mt-4 hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-left text-[14px]">
          <thead>
            <tr className="border-b border-[#ECEBE7] text-[12px] text-slate">
              <th className="pb-3 font-medium">{L("Post", "Publication")}</th>
              <th className="pb-3 font-medium">{L("Platform", "Plateforme")}</th>
              <th className="pb-3 font-medium">{L("Status", "Statut")}</th>
              <th className="pb-3 font-medium">{L("Client", "Client")}</th>
              <th className="pb-3 font-medium">{L("Date", "Date")}</th>
              <th className="pb-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [0, 1, 2, 3].map((i) => (
                <tr key={i}>
                  <td colSpan={6} className="py-2">
                    <span className="block h-10 animate-pulse rounded-[10px] bg-canvas" />
                  </td>
                </tr>
              ))
            ) : list.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[14px] text-slate">
                  {L("Nothing happened in this period.", "Rien sur cette période.")}
                </td>
              </tr>
            ) : (
              list.map((r) => {
                const c = byId.get(r.company_id);
                return (
                  <tr key={r.id} className="group border-b border-[#F2F1EE] last:border-0">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-canvas">
                          <Media post={r} className="h-full w-full object-cover" />
                        </span>
                        <div className="min-w-0 max-w-[230px] leading-tight">
                          <p className="truncate font-medium text-ink">
                            {r.caption?.split("\n")[0] ||
                              L("Untitled post", "Publication sans titre")}
                          </p>
                          <p className="truncate text-[12px] capitalize text-slate">
                            {r.post_type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-[12px] font-medium text-ink">
                        <PlatformIcon platform={r.platform} className="h-3.5 w-3.5" />
                        {PLATFORM_LABEL[r.platform]}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[12px] font-semibold",
                          STATUS[r.status].cls,
                        )}
                      >
                        {L(STATUS[r.status].label, STATUS[r.status].fr)}
                      </span>
                    </td>
                    <td className="max-w-[140px] truncate py-3 pr-4 text-ink-2">
                      {c?.name ?? "—"}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 tabular-nums text-ink-2">
                      {shortDate(lastTouch(r), locale)}
                    </td>
                    <td className="py-3 text-right">
                      {c && (
                        <Link
                          to="/admin/companies/$slug"
                          params={{ slug: c.slug }}
                          aria-label={L(`Open ${c.name}`, `Ouvrir ${c.name}`)}
                          className="inline-grid h-9 w-9 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors hover:bg-ink hover:text-white"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- activity chart */

const TABS = {
  approvals: { label: "Approvals", a: "Sent for review", b: "Approved" },
  publishing: { label: "Publishing", a: "Approved", b: "Posted" },
  changes: { label: "Changes", a: "Sent for review", b: "Changes asked" },
} as const;
const TABS_FR: Record<keyof typeof TABS, { label: string; a: string; b: string }> = {
  approvals: { label: "Validations", a: "Envoyées en validation", b: "Validées" },
  publishing: { label: "Publication", a: "Validées", b: "Publiées" },
  changes: { label: "Modifications", a: "Envoyées en validation", b: "Modifications demandées" },
};
type Tab = keyof typeof TABS;

function seriesFor(rows: Row[], tab: Tab, year: number) {
  const weeks = 26;
  const a = Array(weeks).fill(0) as number[];
  const b = Array(weeks).fill(0) as number[];
  // UTC, so the server and the browser cut the year into the same fortnights.
  const start = Date.UTC(year, 0, 1);
  const put = (arr: number[], iso: string | null) => {
    if (!iso) return;
    const t = ms(iso);
    if (new Date(t).getFullYear() !== year) return;
    arr[Math.min(weeks - 1, Math.floor((t - start) / (14 * DAY)))]! += 1;
  };
  for (const r of rows) {
    if (tab === "approvals") {
      put(a, r.created_at);
      if (isYes(r.status)) put(b, r.decided_at);
    } else if (tab === "publishing") {
      if (isYes(r.status)) put(a, r.decided_at);
      put(b, r.posted_at);
    } else {
      put(a, r.created_at);
      if (r.status === "rejected") put(b, r.decided_at);
    }
  }
  return { a, b, start };
}

function smooth(pts: [number, number][]) {
  if (!pts.length) return "";
  let d = `M${pts[0]![0]},${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function Activity({ rows, companies }: { rows: Row[]; companies: Company[] }) {
  const tl = useL();
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>("approvals");
  const [client, setClient] = useState("");
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const { a, b, start } = useMemo(
    () => seriesFor(client ? rows.filter((r) => r.company_id === client) : rows, tab, year),
    [rows, tab, year, client],
  );
  const W = 760;
  const H = 260;
  const L = 34;
  const B = 26;
  const top = Math.max(4, ...a, ...b);
  const nice = Math.ceil(top / 4) * 4;
  const x = (i: number) => L + (i / (a.length - 1)) * (W - L - 8);
  const y = (v: number) => 10 + (1 - v / nice) * (H - B - 10);
  const peak = b.reduce((best, v, i) => (v > (b[best] ?? 0) ? i : best), 0);
  const focus = hover ?? (b[peak]! > 0 ? peak : null);
  const tabText = tl(TABS[tab] as { label: string; a: string; b: string }, TABS_FR[tab]);
  const weekLabel = (i: number) =>
    new Date(start + i * 14 * DAY).toLocaleDateString(intlTag(locale), {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
    });
  const empty = a.every((v) => v === 0) && b.every((v) => v === 0);

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const el = svgRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - L) / (W - L - 8)) * (a.length - 1));
    setHover(Math.max(0, Math.min(a.length - 1, i)));
  }

  return (
    <div className={cn(CARD, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[17px] font-semibold text-ink">
          {tl("Approval activity", "Activité des validations")}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            label={tl("Client", "Client")}
            value={client}
            onChange={setClient}
            options={[
              ["", tl("All clients", "Tous les clients")],
              ...companies.map((c) => [c.id, c.name] as [string, string]),
            ]}
          />
          <Select
            label={tl("Year", "Année")}
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
            options={[
              [String(thisYear), tl("This year", "Cette année")],
              [String(thisYear - 1), tl("Last year", "L’an dernier")],
            ]}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={tl("Chart", "Graphique")}
          className="grid w-full grid-cols-3 rounded-full bg-canvas p-1 sm:inline-flex sm:w-auto"
        >
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "h-9 min-w-0 truncate rounded-full px-2 text-[13px] font-medium transition-colors duration-200 sm:px-4 sm:text-[14px]",
                tab === t ? "bg-coral-strong text-white" : "text-ink-2 hover:text-ink",
              )}
            >
              {tl(TABS[t].label, TABS_FR[t].label)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-[12px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-[#C9C4BA]" /> {tabText.a}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-coral" /> {tabText.b}
          </span>
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-[240px] w-full sm:h-[280px]"
          preserveAspectRatio="none"
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={tl(
            `${TABS[tab].a} and ${TABS[tab].b} every two weeks in ${year}`,
            `${tabText.a} et ${tabText.b.toLowerCase()}, toutes les deux semaines en ${year}`,
          )}
        >
          {[0, 1, 2, 3, 4].map((g) => {
            const v = (nice / 4) * g;
            return (
              <g key={g}>
                <line x1={L} x2={W - 8} y1={y(v)} y2={y(v)} stroke="#F0EFEB" strokeWidth={1} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8A8A86">
                  {v}
                </text>
              </g>
            );
          })}
          {Array.from({ length: 12 }, (_, m) => {
            const i = Math.round((m * (a.length - 1)) / 12);
            return (
              <text key={m} x={x(i)} y={H - 6} fontSize="11" fill="#8A8A86" textAnchor="start">
                {new Date(year, m, 1).toLocaleDateString(intlTag(locale), {
                  timeZone: TZ,
                  month: "short",
                })}
              </text>
            );
          })}
          <path
            d={smooth(a.map((v, i) => [x(i), y(v)]))}
            fill="none"
            stroke="#C9C4BA"
            strokeWidth={2.2}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={smooth(b.map((v, i) => [x(i), y(v)]))}
            fill="none"
            stroke="#FF5A36"
            strokeWidth={2.6}
            vectorEffect="non-scaling-stroke"
          />
          {focus !== null && (
            <>
              <line
                x1={x(focus)}
                x2={x(focus)}
                y1={y(b[focus]!)}
                y2={H - B}
                stroke="#FF5A36"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
              <circle
                cx={x(focus)}
                cy={y(b[focus]!)}
                r={5}
                fill="#FF5A36"
                stroke="#fff"
                strokeWidth={2}
              />
            </>
          )}
        </svg>
        {focus !== null && (
          <div
            className="pointer-events-none absolute top-6 whitespace-nowrap rounded-[14px] border border-[#ECEBE7] bg-white px-3.5 py-2.5 shadow-[var(--shadow-floating)]"
            style={{
              left: `${(x(focus) / W) * 100}%`,
              transform:
                focus > a.length * 0.6 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
            }}
          >
            <p className="text-[12px] text-slate">
              {hover === null
                ? tl("Peak · from ", "Pic · à partir du ")
                : tl("From ", "À partir du ")}
              {weekLabel(focus)}
            </p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-[1.4rem] leading-none text-ink">{b[focus]}</span>
              <span className="text-[12px] text-slate">{tabText.b.toLowerCase()}</span>
            </p>
            <p className="mt-0.5 text-[12px] text-slate">
              {a[focus]} {tabText.a.toLowerCase()}
            </p>
          </div>
        )}
        {empty && (
          <p className="absolute inset-x-0 top-[40%] text-center text-[14px] text-slate">
            {tl(`No activity in ${year} yet.`, `Aucune activité en ${year} pour l’instant.`)}
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- calendar */

function CalendarCard({ rows, byId }: { rows: Row[]; byId: Map<string, Company> }) {
  const L = useL();
  const locale = useLocale();
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [day, setDay] = useState(today);

  const events = useMemo(() => {
    const m = new Map<string, { row: Row; at: string; kind: "Posted" | "Approved" }[]>();
    for (const r of rows) {
      const add = (at: string | null, kind: "Posted" | "Approved") => {
        if (!at) return;
        const key = dayKey(new Date(at));
        (m.get(key) ?? m.set(key, []).get(key)!).push({ row: r, at, kind });
      };
      add(r.posted_at, "Posted");
      if (r.status === "approved") add(r.decided_at, "Approved");
    }
    return m;
  }, [rows]);

  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const list = (events.get(dayKey(day)) ?? []).sort((a, b) => ms(a.at) - ms(b.at));

  return (
    <div className={cn(CARD, "p-4 sm:p-5")}>
      <div className="rounded-[16px] bg-canvas p-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            aria-label={L("Previous month", "Mois précédent")}
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E4E2DD] bg-white text-ink-2 hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="text-[15px] font-semibold text-ink">
            {month.toLocaleDateString(intlTag(locale), {
              timeZone: TZ,
              month: "long",
              year: "numeric",
            })}
          </p>
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            aria-label={L("Next month", "Mois suivant")}
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E4E2DD] bg-white text-ink-2 hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-medium text-slate">
          {L(["S", "M", "T", "W", "T", "F", "S"], ["D", "L", "M", "M", "J", "V", "S"]).map(
            (d, i) => (
              <span key={i} className="py-1.5">
                {d}
              </span>
            ),
          )}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {cells.map((n, i) => {
            if (!n) return <span key={`e${i}`} />;
            const d = new Date(month.getFullYear(), month.getMonth(), n);
            const on = dayKey(d) === dayKey(day);
            const isToday = dayKey(d) === dayKey(today);
            const has = events.has(dayKey(d));
            return (
              <button
                key={n}
                onClick={() => setDay(d)}
                aria-pressed={on}
                aria-label={L(
                  d.toDateString(),
                  d.toLocaleDateString(intlTag(locale), {
                    timeZone: TZ,
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }),
                )}
                className={cn(
                  "relative mx-auto grid h-9 w-9 place-items-center rounded-full text-[13px] tabular-nums transition-colors",
                  on
                    ? "bg-ink font-semibold text-white"
                    : isToday
                      ? "bg-coral-soft font-semibold text-coral-text"
                      : "text-ink hover:bg-white",
                )}
              >
                {n}
                {has && (
                  <span
                    className={cn(
                      "absolute bottom-1 h-1 w-1 rounded-full",
                      on ? "bg-coral" : "bg-coral-strong",
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-[15px] font-semibold text-ink">
          {dayKey(day) === dayKey(today)
            ? L("Today", "Aujourd’hui")
            : day.toLocaleDateString(intlTag(locale), {
                timeZone: TZ,
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
        </p>
        <Link
          to="/admin/calendar"
          aria-label={L("Open the calendar", "Ouvrir le calendrier")}
          title={L("Open the calendar", "Ouvrir le calendrier")}
          className="grid h-10 w-10 place-items-center rounded-full bg-coral-strong text-white transition-colors hover:bg-coral-hover"
        >
          <Plus className="h-5 w-5" />
        </Link>
      </div>
      <ul className="mt-2">
        {list.length === 0 ? (
          <li className="py-6 text-center text-[13px] text-slate">
            {L("Nothing approved or posted.", "Rien de validé ni de publié.")}
          </li>
        ) : (
          list.slice(0, 6).map((e) => {
            const c = byId.get(e.row.company_id);
            return (
              <li
                key={e.row.id + e.kind}
                className="flex items-center gap-3 border-b border-[#F2F1EE] py-3 last:border-0"
              >
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-canvas">
                  <Media post={e.row} className="h-full w-full object-cover" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-[14px] font-medium text-ink">
                    {e.row.caption?.split("\n")[0] || `${c?.name ?? "Client"} ${e.row.post_type}`}
                  </p>
                  <p className="truncate text-[12px] text-slate">
                    {time(e.at, locale)} |{" "}
                    {e.kind === "Posted" ? L("Posted", "Publié") : L("Approved", "Validé")} ·{" "}
                    {PLATFORM_LABEL[e.row.platform]}
                  </p>
                </div>
                {c && (
                  <Link
                    to="/admin/companies/$slug"
                    params={{ slug: c.slug }}
                    aria-label={L(`Open ${c.name}`, `Ouvrir ${c.name}`)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors hover:bg-ink hover:text-white"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------- clients + share */

function ClientsCard({
  companies,
  rows,
  in7,
}: {
  companies: Company[];
  rows: Row[];
  in7: (iso: string | null) => boolean;
}) {
  const active = new Set(
    rows.filter((r) => in7(r.created_at) || in7(r.decided_at)).map((r) => r.company_id),
  ).size;
  const waiting = new Set(rows.filter((r) => r.status === "pending").map((r) => r.company_id)).size;
  const L = useL();
  return (
    <div className={cn(CARD, "p-4 sm:p-5")}>
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold text-ink">
          {L("Clients", "Clients")}{" "}
          <span className="font-normal text-slate">({companies.length})</span>
        </p>
        <Link
          to="/admin/clients"
          aria-label={L("All clients", "Tous les clients")}
          className="grid h-9 w-9 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors hover:bg-ink hover:text-white"
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-4 flex -space-x-2.5">
        {companies.slice(0, 7).map((c) => (
          <span
            key={c.id}
            title={c.name}
            className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-ink text-[12px] font-bold uppercase text-white ring-2 ring-white"
          >
            {c.profile_pic_url ? (
              <img src={c.profile_pic_url} alt="" className="h-full w-full object-cover" />
            ) : (
              c.name.slice(0, 2)
            )}
          </span>
        ))}
        {companies.length > 7 && (
          <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-[12px] font-semibold text-ink-2 ring-2 ring-white">
            +{companies.length - 7}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 divide-x divide-[#ECEBE7]">
        <div className="pr-3">
          <p className="flex items-baseline gap-1.5">
            <span className="font-display text-[1.5rem] leading-none text-ink">{active}</span>
            <span className="text-[12px] text-slate">
              {L("active", active === 1 ? "actif" : "actifs")}
            </span>
          </p>
          <p className="mt-1 text-[12px] text-slate">{L("this week", "cette semaine")}</p>
        </div>
        <div className="pl-4">
          <p className="flex items-baseline gap-1.5">
            <span className="font-display text-[1.5rem] leading-none text-ink">{waiting}</span>
            <span className="text-[12px] text-slate">{L("waiting", "en attente")}</span>
          </p>
          <p className="mt-1 text-[12px] text-slate">{L("on a review", "d’une validation")}</p>
        </div>
      </div>
    </div>
  );
}

function ShareCard({ companies }: { companies: Company[] }) {
  const [slug, setSlug] = useState("");
  const L = useL();
  const pick = slug || companies[0]?.slug || "";
  async function share() {
    if (!pick) return toast.error(L("Add a client first", "Ajoutez d’abord un client"));
    const url = `${window.location.origin}/c/${pick}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(L("Review link copied", "Lien de validation copié"));
    } catch {
      toast.message(url);
    }
  }
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-[#FFE3D8] p-4 sm:p-5">
      {artUrl("card-share") ? (
        <div className="absolute right-4 top-4 h-14 w-14 overflow-hidden rounded-[14px] shadow-[var(--shadow-card)]">
          <ArtSlot name="card-share" alt="" fallback={null} />
        </div>
      ) : (
        <span className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-ink">
          <IcLink className="h-5 w-5" />
        </span>
      )}
      <p className="relative text-[15px] font-semibold text-ink">
        {L("Share a review", "Partager une validation")}
      </p>
      <p className="relative mt-1 max-w-[200px] text-[13px] leading-snug text-ink-2">
        {L(
          "Pick a client and copy their review link. No account needed on their side.",
          "Choisissez un client et copiez son lien de validation. Aucun compte à créer de son côté.",
        )}
      </p>
      <div className="relative mt-5 flex items-center gap-1 rounded-full bg-white p-1 pl-2 shadow-[var(--shadow-card)]">
        <Dropdown
          label={L("Client to share", "Client à partager")}
          value={pick}
          onChange={setSlug}
          placeholder={L("No clients yet", "Aucun client pour l’instant")}
          className="min-w-0 flex-1 [&>button]:h-9 [&>button]:border-transparent [&>button]:pl-1"
          options={companies.map((c) => ({
            value: c.slug,
            label: c.name,
            icon: <ClientDot name={c.name} pic={c.profile_pic_url} />,
          }))}
        />
        <button
          onClick={share}
          aria-label={L("Copy review link", "Copier le lien de validation")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white transition-colors hover:bg-coral-strong"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- shared select */

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <Dropdown
      label={label}
      value={value}
      onChange={onChange}
      align="right"
      options={options.map(([v, l]) => ({ value: v, label: l }))}
    />
  );
}
