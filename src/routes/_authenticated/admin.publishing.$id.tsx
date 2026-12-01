import { useCallback, useEffect, useState } from "react";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  RotateCw,
  Send,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, IconBox } from "@/components/admin/IconBox";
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

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div>
          <Link
            to="/admin/publishing"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-semibold text-ink-2 shadow-[var(--shadow-card)] transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Publishing
          </Link>
          <h1 className="mt-4 font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            {company?.name ?? "Publishing job"}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-slate">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[13px] text-ink shadow-[var(--shadow-card)]">
              <PlatformIcon platform={job.platform} className="h-3.5 w-3.5" />
              {account ? account.display_name : "No account"}
            </span>
            <span className="rounded-full bg-[#F0EEEA] px-2.5 py-0.5 text-[13px] font-medium capitalize text-ink-2">
              {String(job.status).replace("_", " ")}
            </span>
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 space-y-5">
            <div className="grid gap-5 rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:grid-cols-[220px_minmax(0,1fr)] sm:p-6">
              <div className="aspect-[4/5] overflow-hidden rounded-[18px] bg-canvas">
                {post && <Media post={post} className="h-full w-full object-cover" />}
              </div>
              <dl className="divide-y divide-mist text-[14px]">
                <Field label="Client" value={company?.name ?? "—"} />
                <Field
                  label="Account"
                  value={
                    account
                      ? `${account.display_name}${account.username ? ` @${account.username}` : ""}`
                      : "—"
                  }
                />
                <Field label="Approval" value={<span className="capitalize">{post?.status ?? "—"}</span>} />
                <Field label="Approved version" value={String(job.approved_content_version ?? "—")} />
                {post?.decided_at && (
                  <Field label="Approved at" value={formatPostedAt(post.decided_at)} />
                )}
                {job.scheduled_for && (
                  <Field label="Scheduled for" value={formatPostedAt(job.scheduled_for)} />
                )}
                {published?.published_at && (
                  <Field label="Published at" value={formatPostedAt(published.published_at)} />
                )}
                {published?.external_post_id && (
                  <Field
                    label="External ID"
                    value={<span className="font-mono text-[12px]">{published.external_post_id}</span>}
                  />
                )}
              </dl>
            </div>

            {post?.caption && (
              <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
                <p className="text-[13px] font-semibold text-ink">Caption</p>
                <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">
                  {post.caption}
                </p>
              </div>
            )}

            {job.last_error && (
              <div className="flex items-start gap-3 rounded-[20px] bg-danger-soft p-5">
                <IconBox icon={TriangleAlert} tone="danger" size="sm" className="bg-white" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-danger-ink">Last error</p>
                  <p className="mt-1 break-words text-[13px] text-danger-ink">{job.last_error}</p>
                </div>
              </div>
            )}

            <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
              <p className="text-[15px] font-semibold text-ink">Attempts</p>
              {attempts.length === 0 ? (
                <p className="mt-2 text-[13px] text-slate">No attempts yet.</p>
              ) : (
                <ol className="relative mt-4 space-y-4 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-mist">
                  {attempts.map((a) => {
                    const ok = /success|publish/i.test(String(a.outcome));
                    return (
                      <li key={a.id} className="relative pl-9">
                        <span
                          className={cn(
                            "absolute left-0 top-0.5 grid h-6 w-6 place-items-center rounded-full ring-4 ring-white",
                            ok ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink",
                          )}
                        >
                          {ok ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-ink">
                            Attempt {a.attempt_no}
                          </span>
                          <span className="rounded-full bg-[#F0EEEA] px-2 py-0.5 text-[12px] capitalize text-ink-2">
                            {a.outcome}
                          </span>
                        </div>
                        {a.error_message && (
                          <p className="mt-1 text-[13px] text-danger-ink">{a.error_message}</p>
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
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            {account && (
              <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)]">
                <p className="text-[13px] font-semibold text-ink">Account health</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <AccountStatusBadge status={account.status} />
                </div>
                <p
                  className={cn(
                    "mt-3 rounded-[12px] px-3 py-2 text-[13px]",
                    account.can_publish
                      ? "bg-success-soft text-success-ink"
                      : "bg-pending-soft text-pending-ink",
                  )}
                >
                  {account.can_publish
                    ? "Publishing available"
                    : "Publishing unavailable for this account"}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {published?.external_url && (
                <a
                  href={published.external_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={pillClass("ink", "md")}
                >
                  <span className="tw-pill-label relative whitespace-nowrap">View published post</span>
                  <PillKnob tone="ink" size="md" icon={ExternalLink} />
                </a>
              )}
              {(job.status === "failed" || job.status === "requires_attention") && (
                <button onClick={onRetry} disabled={busy} className={pillClass("coral", "md")}>
                  <span className="tw-pill-label relative whitespace-nowrap">Retry safely</span>
                  <PillKnob tone="coral" size="md" icon={RotateCw} busy={busy} />
                </button>
              )}
              {job.status === "scheduled" && (
                <button
                  onClick={onCancel}
                  disabled={busy}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-danger-ink shadow-[var(--shadow-card)] transition-colors hover:bg-danger-soft disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" /> Cancel scheduled post
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
      <dt className="text-[13px] text-slate">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
