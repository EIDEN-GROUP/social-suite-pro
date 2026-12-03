import { useEffect, useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Send,
  UploadCloud,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { IconBox, type IconTone } from "@/components/admin/IconBox";
import { CountUp } from "@/components/admin/CountUp";
import type { Company, Platform } from "@/lib/types";
import { getClientAnalytics } from "@/lib/analytics/analytics.functions";
import { AccountStatusBadge, PlatformIcon } from "@/components/social/PlatformBadge";
import { timeAgo } from "@/components/comments/Pins";
import { useL, useLocale } from "@/lib/i18n";

export function ClientAnalytics({ company }: { company: Company }) {
  const L = useL();
  const locale = useLocale();
  const load = useServerFn(getClientAnalytics);
  const [data, setData] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<"7d" | "30d" | "all">("all");
  const [granularity, setGranularity] = useState<"week" | "month" | "year">("month");

  // Sensible default grouping per range (user can still override).
  useEffect(() => {
    setGranularity(range === "all" ? "month" : "week");
  }, [range]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load({ data: { companyId: company.id, range, granularity } })
      .then((res) => alive && setData(res))
      .catch((err) => toastError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [company.id, load, range, granularity]);

  if (loading)
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-[118px] animate-pulse rounded-[20px] bg-white" />
          ))}
        </div>
        <div className="h-[320px] animate-pulse rounded-[20px] bg-white" />
      </div>
    );
  if (!data)
    return (
      <div className={cn(CARD, "px-6 py-14 text-center")}>
        <p className="font-display text-xl text-ink">{L("No data", "Aucune donnée")}</p>
        <p className="mt-1 text-[14px] text-slate">
          {L("The analytics couldn’t be loaded.", "Les statistiques n’ont pas pu être chargées.")}
        </p>
      </div>
    );

  const { totals, platforms, recentPublished, timeSeries } = data;
  const hasAny = totals.posts > 0 || totals.publishedFromSite > 0;
  const statusParts = [
    { key: "Waiting", label: L("Waiting", "En attente"), n: totals.pending, color: COLORS.pending },
    {
      key: "Approved",
      label: L("Approved", "Validé"),
      n: totals.approved,
      color: COLORS.approved,
    },
    {
      key: "Changes",
      label: L("Changes", "Modifications"),
      n: totals.rejected,
      color: COLORS.changes,
    },
    { key: "Posted", label: L("Posted", "Publié"), n: totals.posted, color: COLORS.posted },
  ];
  const maxPlatform = Math.max(1, ...platforms.map((p) => p.posts));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-[1.6rem] leading-tight text-ink">Performance</p>
          <p className="mt-0.5 text-[14px] text-slate">
            {L(
              `How ${company.name}’s content moves from upload to published.`,
              `Le parcours des contenus de ${company.name}, de l’envoi à la publication.`,
            )}
          </p>
        </div>
        <Segmented
          label={L("Range", "Période")}
          value={range}
          onChange={setRange}
          options={[
            ["7d", L("7 days", "7 jours")],
            ["30d", L("30 days", "30 jours")],
            ["all", L("All time", "Tout")],
          ]}
        />
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <Stat
          icon={UploadCloud}
          tone="mist"
          label={L("Content pieces", "Contenus")}
          value={totals.posts}
          hint={L("across all platforms", "toutes plateformes")}
        />
        <Stat
          icon={Clock}
          tone="warning"
          label={L("Waiting for review", "En attente de validation")}
          value={totals.pending}
          hint={L("with the client", "chez le client")}
        />
        <Stat
          icon={CheckCircle2}
          tone="success"
          label={L("Approval rate", "Taux de validation")}
          value={totals.approvalRate}
          suffix="%"
          hint={L(
            `${totals.approved + totals.posted} approved · ${totals.rejected} changes`,
            `${totals.approved + totals.posted} validés · ${totals.rejected} modifs`,
          )}
        />
        <Stat
          icon={CalendarClock}
          tone="info"
          label={L("Published from Twino", "Publiés depuis Twino")}
          value={totals.publishedFromSite}
          hint={
            totals.scheduled > 0
              ? L(
                  `${totals.scheduled} scheduled`,
                  totals.scheduled > 1
                    ? `${totals.scheduled} programmés`
                    : `${totals.scheduled} programmé`,
                )
              : L("none scheduled", "aucun programmé")
          }
        />
        <Stat
          icon={Users}
          tone="coral"
          label={L("Audience", "Audience")}
          text={formatNum(totals.audience)}
          hint={L("followers, where available", "abonnés, si disponible")}
        />
        <Stat
          icon={Send}
          tone={totals.failed > 0 ? "danger" : "success"}
          label={L("Publish success", "Publications réussies")}
          value={totals.publishSuccessRate}
          suffix="%"
          hint={
            totals.failed > 0
              ? L(`${totals.failed} need attention`, `${totals.failed} à vérifier`)
              : L("no failures", "aucun échec")
          }
        />
      </div>

      {!hasAny ? (
        <div className={cn(CARD, "flex flex-col items-center px-6 py-14 text-center")}>
          <IconBox icon={BarChart3} tone="coral" size="lg" />
          <p className="mt-4 font-display text-xl text-ink">
            {L("No activity yet", "Pas encore d’activité")}
          </p>
          <p className="mt-1 max-w-sm text-[14px] text-slate">
            {L(
              "Once content is uploaded, approved and published, this page fills in.",
              "Cette page se remplit dès que des contenus sont envoyés, validés et publiés.",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            {/* Status ring */}
            <div className={cn(CARD, "p-5")}>
              <p className="text-[16px] font-semibold text-ink">
                {L("Where the content stands", "Où en sont les contenus")}
              </p>
              <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
                <Donut parts={statusParts} rate={totals.approvalRate} />
                <ul className="w-full flex-1 space-y-3">
                  {statusParts.map((s) => (
                    <li key={s.key} className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ background: s.color }}
                      />
                      <span className="flex-1 text-[14px] text-ink-2">{s.label}</span>
                      <span className="font-display text-[1.1rem] tabular-nums text-ink">
                        {s.n}
                      </span>
                      <span className="w-11 text-right text-[12px] tabular-nums text-slate">
                        {totals.posts ? Math.round((s.n / totals.posts) * 100) : 0}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Per platform bars */}
            <div className={cn(CARD, "p-5")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[16px] font-semibold text-ink">
                  {L("Content by platform", "Contenus par plateforme")}
                </p>
                <div className="flex flex-wrap gap-3 text-[12px] text-ink-2">
                  {statusParts.map((s) => (
                    <span key={s.key} className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>
              <ul className="mt-5 space-y-4">
                {platforms.map((p) => (
                  <li key={p.platform} className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas">
                      <PlatformIcon
                        platform={p.platform as Platform}
                        className="h-[18px] w-[18px]"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between text-[13px]">
                        <span className="font-medium text-ink">
                          {LABEL[p.platform as Platform]}
                        </span>
                        <span className="tabular-nums text-slate">{p.posts}</span>
                      </div>
                      <div
                        className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-canvas"
                        style={{ width: `${Math.max(6, (p.posts / maxPlatform) * 100)}%` }}
                        title={L(
                          `${p.pending} waiting · ${p.approved} approved · ${p.rejected} changes · ${p.posted} posted`,
                          `${p.pending} en attente · ${p.approved} validés · ${p.rejected} modifs · ${p.posted} publiés`,
                        )}
                      >
                        {[
                          [p.pending, COLORS.pending],
                          [p.approved, COLORS.approved],
                          [p.rejected, COLORS.changes],
                          [p.posted, COLORS.posted],
                        ].map(([n, c], i) =>
                          (n as number) > 0 ? (
                            <span
                              key={i}
                              className="h-full transition-[width] duration-700"
                              style={{
                                width: `${((n as number) / Math.max(1, p.posts)) * 100}%`,
                                background: c as string,
                              }}
                            />
                          ) : null,
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Created vs published */}
          <div className={cn(CARD, "p-5")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[16px] font-semibold text-ink">
                  {L("Created vs published", "Créés et publiés")}
                </p>
                <div className="mt-1 flex gap-4 text-[12px] text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded-full bg-[#B9B3A8]" /> {L("Created", "Créés")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded-full bg-coral" /> {L("Published", "Publiés")}
                  </span>
                </div>
              </div>
              <Segmented
                label={L("Group by", "Regrouper par")}
                value={granularity}
                onChange={setGranularity}
                options={[
                  ["week", L("Week", "Semaine")],
                  ["month", L("Month", "Mois")],
                  ["year", L("Year", "Année")],
                ]}
              />
            </div>
            {timeSeries.length === 0 ? (
              <p className="py-12 text-center text-[14px] text-slate">
                {L("No activity in this range.", "Aucune activité sur cette période.")}
              </p>
            ) : (
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B9B3A8" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#B9B3A8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gPublished" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#FF5A36" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#F0EFEB" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tick={{ fill: "#8A8A86" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tick={{ fill: "#8A8A86" }}
                    />
                    <Tooltip
                      cursor={{ stroke: "#FF5A36", strokeWidth: 1 }}
                      contentStyle={{
                        borderRadius: 14,
                        border: "1px solid #ECEBE7",
                        boxShadow: "0 16px 36px rgba(34,34,34,0.12)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="Created"
                      name={L("Created", "Créés")}
                      stroke="#B9B3A8"
                      fill="url(#gCreated)"
                      strokeWidth={2.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="Published"
                      name={L("Published", "Publiés")}
                      stroke="#FF5A36"
                      fill="url(#gPublished)"
                      strokeWidth={2.6}
                      activeDot={{ r: 5, fill: "#FF5A36", stroke: "#fff", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Platform cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {platforms.map((p) => (
              <div key={p.platform} className={cn(CARD, "p-5")}>
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-canvas">
                    <PlatformIcon platform={p.platform as Platform} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-[15px] font-semibold text-ink">
                      {LABEL[p.platform as Platform]}
                    </p>
                    <p className="text-[12px] text-slate">
                      {L(
                        `${p.posts} piece${p.posts === 1 ? "" : "s"} · ${p.publishedFromSite} from Twino`,
                        `${p.posts} ${p.posts > 1 ? "contenus" : "contenu"} · ${p.publishedFromSite} via Twino`,
                      )}
                      {p.failed > 0 && (
                        <span className="ml-1 inline-flex items-center gap-0.5 text-danger-ink">
                          <AlertTriangle className="h-3 w-3" /> {p.failed}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {(
                    [
                      [L("Waiting", "Attente"), p.pending, "bg-pending-soft text-pending-ink"],
                      [L("Approved", "Validé"), p.approved, "bg-success-soft text-success-ink"],
                      [L("Changes", "Modifs"), p.rejected, "bg-danger-soft text-danger-ink"],
                      [L("Posted", "Publié"), p.posted, "bg-[#EAF0FC] text-[#2349A3]"],
                    ] as const
                  ).map(([l, n, cls]) => (
                    <div
                      key={l}
                      className={cn("rounded-[12px] py-2", n === 0 ? "bg-canvas text-slate" : cls)}
                    >
                      <p className="font-display text-[1.15rem] leading-none tabular-nums">{n}</p>
                      <p className="mt-1 text-[10.5px] font-medium">{l}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-[#F0EFEB] pt-3">
                  {p.accounts.length === 0 ? (
                    <p className="text-[13px] text-slate">
                      {L("No account connected", "Aucun compte connecté")}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {p.accounts.map((a) => (
                        <li key={a.id} className="flex items-center gap-2 text-[13px]">
                          <span className="min-w-0 flex-1 truncate text-ink">
                            {a.name}
                            {a.username && <span className="text-slate"> @{a.username}</span>}
                          </span>
                          {a.followers != null && (
                            <span className="shrink-0 text-[12px] tabular-nums text-slate">
                              {formatNum(a.followers)} {L("followers", "abonnés")}
                            </span>
                          )}
                          <AccountStatusBadge status={a.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Recent published */}
          <div className={cn(CARD, "p-5")}>
            <p className="text-[16px] font-semibold text-ink">
              {L("Recently published from Twino", "Publiés récemment depuis Twino")}
            </p>
            {recentPublished.length === 0 ? (
              <p className="py-8 text-center text-[14px] text-slate">
                {L("Nothing published yet.", "Rien n’a encore été publié.")}
              </p>
            ) : (
              <ul className="mt-3">
                {recentPublished.map((r) => (
                  <li
                    key={r.postId}
                    className="flex items-center gap-3 border-b border-[#F2F1EE] py-3 last:border-0"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-canvas">
                      <PlatformIcon
                        platform={r.platform as Platform}
                        className="h-[18px] w-[18px]"
                      />
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[14px] font-medium text-ink">
                        {r.caption?.slice(0, 90) || L("Post", "Publication")}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-slate">
                        {r.publishedAt && <span>{timeAgo(r.publishedAt, locale)}</span>}
                        {r.engagement?.likes != null && (
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3 w-3" aria-hidden />{" "}
                            {formatNum(r.engagement.likes)}
                          </span>
                        )}
                        {r.engagement?.comments != null && (
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="h-3 w-3" aria-hidden />{" "}
                            {formatNum(r.engagement.comments)}
                          </span>
                        )}
                        {r.engagement?.reach != null && (
                          <span>
                            {L("Reach", "Portée")} {formatNum(r.engagement.reach)}
                          </span>
                        )}
                        {r.engagement?.impressions != null && (
                          <span>
                            {L("Impressions", "Impressions")} {formatNum(r.engagement.impressions)}
                          </span>
                        )}
                      </p>
                    </div>
                    {r.url && (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={L("View the published post", "Voir la publication en ligne")}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#ECEBE7] text-ink-2 transition-colors hover:bg-ink hover:text-white"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const CARD = "rounded-[20px] border border-[#ECEBE7] bg-white";
const COLORS = { pending: "#E3A008", approved: "#1F9D6B", changes: "#D9435F", posted: "#3567D6" };
const LABEL: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  twitter: "X",
};

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-[#EDEBE6] p-1">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "h-9 rounded-full px-4 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-200",
            value === v
              ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
              : "text-ink-2 hover:text-ink",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Donut({
  parts,
  rate,
}: {
  parts: { key: string; n: number; color: string }[];
  rate: number;
}) {
  const L = useL();
  const total = parts.reduce((a, p) => a + p.n, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="relative h-[156px] w-[156px] shrink-0">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#F1F0EC" strokeWidth="16" />
        {parts.map((p) => {
          const len = (p.n / total) * C;
          const el = (
            <circle
              key={p.key}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={p.color}
              strokeWidth="16"
              strokeDasharray={`${Math.max(0, len - 2)} ${C}`}
              strokeDashoffset={-off}
              className="transition-[stroke-dasharray] duration-700"
            />
          );
          off += len;
          return p.n > 0 ? el : null;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-[2rem] leading-none text-ink">
            <CountUp value={rate} suffix="%" />
          </p>
          <p className="mt-1 text-[11px] text-slate">{L("approved", "validé")}</p>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  text,
  suffix = "",
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value?: number;
  text?: string;
  suffix?: string;
  hint?: string;
  tone: IconTone;
}) {
  return (
    <div className={cn(CARD, "p-4")}>
      <div className="flex items-center gap-2.5">
        <IconBox icon={icon} tone={tone} size="sm" />
        <span className="text-[13px] leading-tight text-slate">{label}</span>
      </div>
      <p className="mt-3 font-display text-[1.9rem] leading-none tabular-nums text-ink">
        {text ?? <CountUp value={value ?? 0} suffix={suffix} />}
      </p>
      {hint && <p className="mt-1.5 truncate text-[12px] text-slate">{hint}</p>}
    </div>
  );
}

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}
