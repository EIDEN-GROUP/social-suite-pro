import { useCallback, useEffect, useState } from "react";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  RotateCw,
  Send,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, IconBox } from "@/components/admin/IconBox";
import { IcRocket } from "@/components/admin/StudioIcons";
import { Media } from "@/components/Media";
import { AccountStatusBadge, PlatformIcon } from "@/components/social/PlatformBadge";
import {
  publishingToast,
  publishingSuccess,
  publishingWarning,
  publishingError,
  publishingDone,
} from "@/components/publish-toast";
import type { Platform } from "@/lib/types";
import {
  cancelPublishingJob,
  getPublishingJob,
  retryPublishingJob,
} from "@/lib/publishing/publishing.functions";
import { formatPostedAt } from "@/lib/posted";

export const Route = createFileRoute("/_authenticated/admin/publishing/$id")({
  component: PublishingDetail,
});

type Detail = {
  job: {
    id: string;
    status: string;
    platform: Platform;
    scheduled_for: string | null;
    approved_content_version: number | null;
    last_error: string | null;
  };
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
  account: {
    id: string;
    display_name: string;
    username: string | null;
    status: string;
    can_publish: boolean;
  } | null;
  attempts: Array<{
    id: string;
    attempt_no: number;
    outcome: string;
    error_message: string | null;
    provider_response: unknown;
  }>;
  published: {
    external_url: string | null;
    external_post_id: string | null;
    published_at: string;
  } | null;
};

function PublishingDetail() {
  const { id } = Route.useParams();
  const load = useServerFn(getPublishingJob);
  const retry = useServerFn(retryPublishingJob);
  const cancel = useServerFn(cancelPublishingJob);

  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setDetail((await load({ data: { id } })) as unknown as Detail);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id, load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onRetry() {
    setBusy(true);
    const tid = publishingToast("Publishing…");
    try {
      const res = await retry({ data: { id } });
      if (res.status === "published") publishingSuccess(tid);
      else publishingWarning(tid, res.error ?? `Status: ${res.status}`);
      await reload();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onCancel() {
    setBusy(true);
    const tid = publishingToast("Cancelling…");
    try {
      await cancel({ data: { id } });
      publishingDone(tid, "Cancelled");
      await reload();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (__d && !detail) {
    setDetail(__d);
    setLoading(false);
  }
  if (loading)
    return (
      <main className="studio-page min-h-screen" aria-busy="true">
        <div className="studio-body mx-auto grid gap-5 pt-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-[420px] animate-pulse rounded-[24px] bg-white" />
          <div className="h-[240px] animate-pulse rounded-[24px] bg-white" />
        </div>
      </main>
    );
  if (!detail)
    return (
      <main className="studio-page min-h-screen">
        <div className="studio-body mx-auto pt-10">
          <EmptyState
            icon={Send}
            title="Job not found."
            action={
              <Link to="/admin/publishing" className={pillClass("ink", "md")}>
                <span className="tw-pill-label relative whitespace-nowrap">Back to publishing</span>
                <PillKnob tone="ink" size="md" />
              </Link>
            }
          >
            It may have been removed.
          </EmptyState>
        </div>
      </main>
    );

  const { job, post, company, account, attempts, published } = detail;

  const STATUS: Record<string, { label: string; tone: string; text: string }> = {
    published: { label: "Published", tone: "bg-success-soft", text: "text-success-ink" },
    scheduled: { label: "Scheduled", tone: "bg-[#EAF0FC]", text: "text-[#2349A3]" },
    processing: { label: "Publishing now", tone: "bg-coral-soft", text: "text-coral-text" },
    ready: { label: "Ready to publish", tone: "bg-pending-soft", text: "text-pending-ink" },
    failed: { label: "Failed", tone: "bg-danger-soft", text: "text-danger-ink" },
    requires_attention: {
      label: "Needs attention",
      tone: "bg-danger-soft",
      text: "text-danger-ink",
    },
    cancelled: { label: "Cancelled", tone: "bg-[#F0EEEA]", text: "text-ink-2" },
  };
  const st = STATUS[job.status] ?? STATUS.ready!;
  const failed = job.status === "failed" || job.status === "requires_attention";
  const steps: { label: string; at: string | null; done: boolean; bad?: boolean }[] = [
    { label: "Approved by the client", at: post?.decided_at ?? null, done: !!post?.decided_at },
    ...(job.scheduled_for ? [{ label: "Scheduled", at: job.scheduled_for, done: true }] : []),
    {
      label: failed ? "Publishing failed" : job.status === "cancelled" ? "Cancelled" : "Published",
      at: published?.published_at ?? null,
      done: !!published?.published_at || failed || job.status === "cancelled",
      bad: failed || job.status === "cancelled",
    },
  ];

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-5 pt-7">
        <Link
          to="/admin/publishing"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4E2DD] bg-white px-4 text-[13px] font-semibold text-ink-2 transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Publishing
        </Link>

        {/* Hero: the post and where it stands */}
        <section className="overflow-hidden rounded-[28px] border border-[#ECEBE7] bg-white">
          <div className="grid md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div className="relative grid min-h-[260px] place-items-center overflow-hidden bg-[#111]">
              {post?.media_url && post.media_type !== "video" && (
                <img
                  aria-hidden
                  src={post.media_url}
                  alt=""
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl"
                />
              )}
              {post && (
                <Media
                  post={post}
                  className="relative max-h-[420px] w-auto max-w-full object-contain"
                />
              )}
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold capitalize text-ink backdrop-blur-sm">
                <PlatformIcon platform={job.platform} className="h-3.5 w-3.5" />
                {post?.post_type ?? "post"}
              </span>
            </div>

            <div className="flex min-w-0 flex-col p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-slate">{company?.name ?? "Client"}</p>
                  <h1 className="mt-0.5 font-display text-[1.9rem] leading-tight tracking-[-0.03em] text-ink">
                    {st.label}
                  </h1>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold",
                    st.tone,
                    st.text,
                  )}
                >
                  <IcRocket className="h-4 w-4" />{" "}
                  {account ? `@${account.username ?? account.display_name}` : "No account"}
                </span>
              </div>

              {post?.caption && (
                <p className="mt-4 line-clamp-4 whitespace-pre-line rounded-[16px] bg-canvas p-4 text-[14px] leading-relaxed text-ink">
                  {post.caption}
                </p>
              )}

              {/* timeline */}
              <ol
                className={cn(
                  "mt-6 grid gap-3",
                  steps.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
                )}
              >
                {steps.map((t, i) => (
                  <li key={t.label} className="relative">
                    {i < steps.length - 1 && (
                      <span
                        aria-hidden
                        className="absolute left-4 top-4 hidden h-0.5 w-full bg-mist sm:block"
                      />
                    )}
                    <span
                      className={cn(
                        "relative grid h-8 w-8 place-items-center rounded-full ring-4 ring-white",
                        !t.done
                          ? "bg-canvas text-slate"
                          : t.bad
                            ? "bg-danger-soft text-danger-ink"
                            : "bg-success-ink text-white",
                      )}
                    >
                      {t.bad ? (
                        <X className="h-4 w-4" strokeWidth={3} />
                      ) : (
                        <Check className="h-4 w-4" strokeWidth={3} />
                      )}
                    </span>
                    <p className="mt-2 text-[14px] font-semibold text-ink">{t.label}</p>
                    <p className="text-[12px] text-slate">
                      {t.at ? formatPostedAt(t.at) : "Not yet"}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                {published?.external_url && (
                  <a
                    href={published.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={pillClass("ink", "md")}
                  >
                    <span className="tw-pill-label relative whitespace-nowrap">
                      View published post
                    </span>
                    <PillKnob tone="ink" size="md" icon={ExternalLink} />
                  </a>
                )}
                {failed && (
                  <button onClick={onRetry} disabled={busy} className={pillClass("coral", "md")}>
                    <span className="tw-pill-label relative whitespace-nowrap">Retry safely</span>
                    <PillKnob tone="coral" size="md" icon={RotateCw} busy={busy} />
                  </button>
                )}
                {job.status === "scheduled" && (
                  <button
                    onClick={onCancel}
                    disabled={busy}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-[#F0EEEA] px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-danger-soft hover:text-danger-ink disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" /> Cancel scheduled post
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {job.last_error && (
          <div className="flex items-start gap-3 rounded-[20px] bg-danger-soft p-5">
            <IconBox icon={TriangleAlert} tone="danger" size="sm" className="bg-white" />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-danger-ink">What went wrong</p>
              <p className="mt-1 break-words text-[13px] text-danger-ink">{job.last_error}</p>
            </div>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* facts */}
          <section className="rounded-[24px] border border-[#ECEBE7] bg-white p-5 sm:p-6">
            <p className="text-[16px] font-semibold text-ink">Details</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Client", company?.name ?? "—"],
                  [
                    "Account",
                    account
                      ? `${account.display_name}${account.username ? ` @${account.username}` : ""}`
                      : "—",
                  ],
                  ["Approval", post?.status ?? "—"],
                  ["Approved version", String(job.approved_content_version ?? "—")],
                  ["Approved at", post?.decided_at ? formatPostedAt(post.decided_at) : "—"],
                  [
                    "Published at",
                    published?.published_at ? formatPostedAt(published.published_at) : "—",
                  ],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-[16px] bg-canvas px-4 py-3">
                  <dt className="text-[12px] text-slate">{k}</dt>
                  <dd
                    className={cn(
                      "mt-0.5 truncate text-[15px] font-medium text-ink",
                      k === "Approval" && "capitalize",
                    )}
                  >
                    {v}
                  </dd>
                </div>
              ))}
              {published?.external_post_id && (
                <div className="rounded-[16px] bg-canvas px-4 py-3 sm:col-span-2">
                  <dt className="text-[12px] text-slate">External ID</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[13px] text-ink">
                    <span className="truncate">{published.external_post_id}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(published.external_post_id!);
                      }}
                      aria-label="Copy external ID"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate hover:bg-white hover:text-ink"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-6 text-[16px] font-semibold text-ink">Attempts</p>
            {attempts.length === 0 ? (
              <p className="mt-2 text-[13px] text-slate">No attempts yet.</p>
            ) : (
              <ol className="mt-3 space-y-2">
                {attempts.map((a) => {
                  const ok = /success|publish/i.test(String(a.outcome));
                  return (
                    <li key={a.id} className="rounded-[16px] border border-[#ECEBE7] p-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "grid h-7 w-7 place-items-center rounded-full",
                            ok
                              ? "bg-success-soft text-success-ink"
                              : "bg-danger-soft text-danger-ink",
                          )}
                        >
                          {ok ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          ) : (
                            <X className="h-3.5 w-3.5" strokeWidth={3} />
                          )}
                        </span>
                        <span className="text-[14px] font-semibold text-ink">
                          Attempt {a.attempt_no}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[12px] font-medium capitalize",
                            ok
                              ? "bg-success-soft text-success-ink"
                              : "bg-danger-soft text-danger-ink",
                          )}
                        >
                          {a.outcome}
                        </span>
                      </div>
                      {a.error_message && (
                        <p className="mt-2 text-[13px] text-danger-ink">{a.error_message}</p>
                      )}
                      {a.provider_response ? (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-[12px] font-medium text-slate hover:text-ink">
                            Provider response
                          </summary>
                          <pre className="mt-2 max-h-48 overflow-auto rounded-[12px] bg-canvas p-3 font-mono text-[11px] leading-relaxed text-ink-2">
                            {JSON.stringify(a.provider_response, null, 2)}
                          </pre>
                        </details>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* account */}
          <aside className="space-y-4 lg:sticky lg:top-[84px] lg:self-start">
            {account && (
              <div className="rounded-[24px] border border-[#ECEBE7] bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-canvas">
                    <PlatformIcon platform={job.platform} className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[15px] font-semibold text-ink">
                      {account.display_name}
                    </p>
                    <p className="text-[12px] text-slate">
                      {account.username ? `@${account.username}` : "Connected account"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <AccountStatusBadge status={account.status} />
                </div>
                <p
                  className={cn(
                    "mt-3 flex items-center gap-2 rounded-[14px] px-3.5 py-2.5 text-[13px] font-medium",
                    account.can_publish
                      ? "bg-success-soft text-success-ink"
                      : "bg-pending-soft text-pending-ink",
                  )}
                >
                  {account.can_publish ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <TriangleAlert className="h-4 w-4" />
                  )}
                  {account.can_publish ? "Publishing available" : "No publishing permission"}
                </p>
                {company && (
                  <Link
                    to="/admin/companies/$slug"
                    params={{ slug: company.slug }}
                    className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full bg-[#F0EEEA] text-[13px] font-semibold text-ink transition-colors hover:bg-mist"
                  >
                    Open {company.name}
                  </Link>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
