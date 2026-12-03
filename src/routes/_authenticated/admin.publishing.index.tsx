import { useCallback, useEffect, useMemo, useState } from "react";
import { ClientDot, Dropdown } from "@/components/admin/Dropdown";
import { Send } from "lucide-react";
import { EmptyState } from "@/components/admin/IconBox";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { Check, ChevronRight, Clock, ExternalLink, RotateCw, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { supabase } from "@/integrations/supabase/client";
import type { Company, Platform } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import { Media } from "@/components/Media";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import {
  publishingToast,
  publishingSuccess,
  publishingWarning,
  publishingError,
  publishingDone,
} from "@/components/publish-toast";
import {
  cancelPublishingJob,
  listPublishingJobs,
  retryPublishingJob,
} from "@/lib/publishing/publishing.functions";
import { formatDistanceToNow } from "date-fns";
import { fr as frDateLocale } from "date-fns/locale";
import { intlTag, useL, useLocale, type Locale } from "@/lib/i18n";

/** "Tue 6 Oct · 15:20" in English, "Programmé pour le 12 déc. à 18:00" in French. */
function scheduledLabel(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (locale === "fr") {
    const date = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `Programmé pour le ${date} à ${time}`;
  }
  const date = d.toLocaleDateString(intlTag(locale), {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const time = d.toLocaleTimeString(intlTag(locale), { hour: "numeric", minute: "2-digit" });
  return `${date} · ${time}`;
}

/** "2 hours ago" / "il y a 2 heures" */
function postedAgo(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, {
    addSuffix: true,
    locale: locale === "fr" ? frDateLocale : undefined,
  });
}

export const Route = createFileRoute("/_authenticated/admin/publishing/")({
  validateSearch: (search: Record<string, unknown>): { company?: string } => ({
    company: typeof search.company === "string" ? search.company : undefined,
  }),
  component: PublishingCenter,
});

type JobStatus =
  | "ready"
  | "scheduled"
  | "processing"
  | "published"
  | "failed"
  | "cancelled"
  | "requires_attention";

const TABS: { id: "" | JobStatus; label: string; fr: string; match?: JobStatus[] }[] = [
  { id: "", label: "All", fr: "Tout" },
  { id: "ready", label: "Ready to Publish", fr: "Prêt à publier", match: ["ready"] },
  { id: "scheduled", label: "Scheduled", fr: "Programmé", match: ["scheduled"] },
  { id: "processing", label: "Processing", fr: "En cours", match: ["processing"] },
  { id: "published", label: "Published", fr: "Publié", match: ["published"] },
  { id: "failed", label: "Failed", fr: "Échec", match: ["failed", "requires_attention"] },
  { id: "cancelled", label: "Cancelled", fr: "Annulé", match: ["cancelled"] },
];

const JOB_STATUS_META: Record<JobStatus, { label: string; fr: string; cls: string; dot: string }> =
  {
    ready: {
      label: "Ready",
      fr: "Prêt",
      cls: "bg-pending-soft text-pending-ink",
      dot: "bg-pending",
    },
    scheduled: {
      label: "Scheduled",
      fr: "Programmé",
      cls: "bg-[#EAF0FC] text-[#2349A3]",
      dot: "bg-[#2349A3]",
    },
    processing: {
      label: "Processing",
      fr: "En cours",
      cls: "bg-coral-soft text-coral-text",
      dot: "bg-coral animate-pulse",
    },
    published: {
      label: "Published",
      fr: "Publié",
      cls: "bg-success-soft text-success-ink",
      dot: "bg-success",
    },
    failed: {
      label: "Failed",
      fr: "Échec de publication",
      cls: "bg-danger-soft text-danger-ink",
      dot: "bg-danger-ink",
    },
    requires_attention: {
      label: "Needs attention",
      fr: "Action requise",
      cls: "bg-danger-soft text-danger-ink",
      dot: "bg-danger-ink",
    },
    cancelled: {
      label: "Cancelled",
      fr: "Annulé",
      cls: "bg-[#F0EEEA] text-ink-2",
      dot: "bg-slate",
    },
  };

function JobStatusBadge({ status }: { status: JobStatus }) {
  const L = useL();
  const meta = JOB_STATUS_META[status] ?? JOB_STATUS_META.failed;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
        meta.cls,
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {L(meta.label, meta.fr)}
    </span>
  );
}

type JobRow = {
  id: string;
  status: JobStatus;
  platform: Platform;
  scheduled_for: string | null;
  created_at: string;
  last_error: string | null;
  attempts_count: number;
  post: {
    id: string;
    caption: string | null;
    media_url: string | null;
    media_type: string | null;
    post_type: string;
    extra_media: string[];
    status: string;
    decided_at: string | null;
  } | null;
  company: { id: string; name: string; slug: string } | null;
  account: { id: string; display_name: string; username: string | null } | null;
  published: {
    external_url: string | null;
    external_post_id: string | null;
    published_at: string;
  } | null;
};

function PublishingCenter() {
  const L = useL();
  const locale = useLocale();
  const search = Route.useSearch();
  const load = useServerFn(listPublishingJobs);
  const cancel = useServerFn(cancelPublishingJob);
  const retry = useServerFn(retryPublishingJob);

  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"" | JobStatus>("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState(search.company ?? "");
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [res, { data: cs }] = await Promise.all([
        load({ data: {} }),
        supabase.from("companies").select("*").order("name"),
      ]);
      setJobs((res.jobs as unknown as JobRow[]) ?? []);
      setCompanies((cs ?? []) as Company[]);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const channel = supabase
      .channel("publishing-jobs")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "publishing_jobs" },
        () => void reload(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [reload]);

  const visible = useMemo(() => {
    const tabDef = TABS.find((t) => t.id === tab);
    const companySlug = companies.find((c) => c.id === companyFilter)?.slug ?? null;
    return jobs.filter((j) => {
      if (tabDef?.match && !tabDef.match.includes(j.status)) return false;
      if (platformFilter && j.platform !== platformFilter) return false;
      if (companyFilter) {
        if (search.company) {
          if (j.company?.slug !== search.company) return false;
        } else if (companySlug && j.company?.slug !== companySlug) {
          return false;
        } else if (!companySlug && j.company?.id !== companyFilter) {
          return false;
        }
      }
      return true;
    });
  }, [jobs, tab, platformFilter, companyFilter, companies, search.company]);

  async function onCancel(id: string) {
    if (!confirm(L("Cancel this scheduled post?", "Annuler cette publication programmée ?")))
      return;
    setBusyId(id);
    const tid = publishingToast(L("Cancelling…", "Annulation…"));
    try {
      await cancel({ data: { id } });
      publishingDone(tid, L("Cancelled", "Annulée"));
      await reload();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function onRetry(id: string) {
    setBusyId(id);
    const tid = publishingToast(L("Publishing…", "Publication en cours…"));
    try {
      const res = await retry({ data: { id } });
      if (res.status === "published") publishingSuccess(tid, L("Published", "Publié"));
      else
        publishingWarning(tid, res.error ?? L(`Status: ${res.status}`, `Statut : ${res.status}`));
      await reload();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const countFor = (t: (typeof TABS)[number]) =>
    t.match ? jobs.filter((j) => t.match!.includes(j.status)).length : jobs.length;

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
              {L("Publishing", "Publication")}
            </h1>
            <p className="mt-1 text-[14px] text-slate">
              {search.company ? (
                <>
                  {L("Jobs for", "Publications de")}{" "}
                  <span className="font-medium text-ink">{search.company}</span>
                </>
              ) : (
                L(
                  "Everything approved, scheduled and sent, in one place.",
                  "Tout ce qui est validé, programmé et envoyé, au même endroit.",
                )
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!search.company && (
              <Dropdown
                label={L("Client", "Client")}
                value={companyFilter}
                onChange={setCompanyFilter}
                options={[
                  { value: "", label: L("All clients", "Tous les clients") },
                  ...companies.map((c) => ({
                    value: c.id,
                    label: c.name,
                    icon: (
                      <ClientDot
                        name={c.name}
                        pic={(c as { profile_pic_url?: string | null }).profile_pic_url}
                      />
                    ),
                  })),
                ]}
              />
            )}
            <Dropdown
              label={L("Platform", "Plateforme")}
              value={platformFilter}
              onChange={setPlatformFilter}
              align="right"
              options={[
                { value: "", label: L("All platforms", "Toutes les plateformes") },
                ...PLATFORMS.map((p) => ({
                  value: p.id,
                  label: p.label,
                  icon: <PlatformIcon platform={p.id} className="h-4 w-4" />,
                })),
              ]}
            />
          </div>
        </div>

        <div
          role="group"
          aria-label={L("Status", "Statut")}
          className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
        >
          <div className="inline-flex shrink-0 gap-1 rounded-full bg-[#EDEBE6] p-1">
            {TABS.map((t) => {
              const on = tab === t.id;
              const n = countFor(t);
              return (
                <button
                  key={t.id || "all"}
                  aria-pressed={on}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-200",
                    on
                      ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                      : "text-ink-2 hover:text-ink",
                  )}
                >
                  {L(t.label, t.fr)}
                  {!loading && n > 0 && (
                    <span
                      className={cn(
                        "min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums",
                        on ? "bg-coral-soft text-coral-text" : "bg-black/5",
                      )}
                    >
                      {n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[104px] animate-pulse rounded-[20px] bg-white" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Send}
            title={
              tab
                ? L("Nothing in this list.", "Rien dans cette liste.")
                : L("Nothing here yet.", "Rien pour l’instant.")
            }
            action={
              <Link to="/admin/clients" className={pillClass("ink", "md", "")}>
                <span className="tw-pill-label relative whitespace-nowrap">
                  {L("Open a client", "Ouvrir un client")}
                </span>
                <PillKnob tone="ink" size="md" />
              </Link>
            }
          >
            {L(
              "Publishing jobs appear once you publish or schedule an approved post.",
              "Les publications apparaissent ici dès que vous publiez ou programmez un contenu validé.",
            )}
          </EmptyState>
        ) : (
          <ul className="tw-stagger-kids space-y-3">
            {visible.map((j) => (
              <li
                key={j.id}
                className="group flex flex-wrap items-center gap-4 rounded-[20px] bg-white p-3 pr-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-floating)] sm:flex-nowrap"
              >
                <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[14px] bg-canvas">
                  {j.post && (
                    <Media
                      post={j.post}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute bottom-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-white shadow">
                    <PlatformIcon platform={j.platform} className="h-3.5 w-3.5" />
                  </span>
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-[15px] font-semibold text-ink">
                      {j.company?.name ?? L("Unknown client", "Client inconnu")}
                    </span>
                    <JobStatusBadge status={j.status} />
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate">
                    <span>
                      {j.account
                        ? `${j.account.display_name}${j.account.username ? ` @${j.account.username}` : ""}`
                        : L("No account", "Aucun compte")}
                    </span>
                    {j.scheduled_for && j.status === "scheduled" && (
                      <span className="inline-flex items-center gap-1 text-[#2349A3]">
                        <Clock className="h-3 w-3" /> {scheduledLabel(j.scheduled_for, locale)}
                      </span>
                    )}
                    {j.status === "published" && j.published?.published_at && (
                      <span className="inline-flex items-center gap-1 text-success-ink">
                        <Check className="h-3 w-3" strokeWidth={3} />{" "}
                        {postedAgo(j.published.published_at, locale)}
                      </span>
                    )}
                  </p>
                  {j.post?.caption && (
                    <p className="mt-1.5 line-clamp-1 text-[13px] text-ink-2">{j.post.caption}</p>
                  )}
                  {j.last_error && (
                    <p className="mt-1.5 line-clamp-2 text-[12px] text-danger-ink">
                      {j.last_error}
                    </p>
                  )}
                </div>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                  {j.status === "published" && j.published?.external_url && (
                    <a
                      href={j.published.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(SOFT, "bg-success-soft text-success-ink hover:bg-[#d4efe1]")}
                    >
                      <ExternalLink className="h-4 w-4" /> {L("View post", "Voir")}
                    </a>
                  )}
                  {(j.status === "failed" || j.status === "requires_attention") && (
                    <button
                      onClick={() => onRetry(j.id)}
                      disabled={busyId === j.id}
                      className={cn(SOFT, "bg-coral-strong text-white hover:bg-coral-hover")}
                    >
                      <RotateCw className={cn("h-4 w-4", busyId === j.id && "animate-spin")} />{" "}
                      {L("Retry", "Réessayer")}
                    </button>
                  )}
                  {j.status === "scheduled" && (
                    <button
                      onClick={() => onCancel(j.id)}
                      disabled={busyId === j.id}
                      className={cn(SOFT, "hover:bg-danger-soft hover:text-danger-ink")}
                    >
                      <XCircle className="h-4 w-4" /> {L("Cancel", "Annuler")}
                    </button>
                  )}
                  <Link
                    to="/admin/publishing/$id"
                    params={{ id: j.id }}
                    aria-label={L("Details", "Détails")}
                    title={L("Details", "Détails")}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas text-ink-2 transition-[background-color,color,transform] hover:translate-x-0.5 hover:bg-ink hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

const SOFT =
  "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50";
const SELECT =
  "h-11 rounded-full border border-mist bg-white px-4 text-[14px] text-ink outline-none focus:border-ink";
