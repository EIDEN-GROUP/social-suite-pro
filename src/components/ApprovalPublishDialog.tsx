import { useEffect, useState } from "react";
import { IcApproved } from "@/components/admin/StudioIcons";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { CalendarClock, Rocket, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import type { Company, Post, Platform } from "@/lib/types";
import { Media } from "@/components/Media";
import { AccountStatusBadge, PlatformIcon } from "@/components/social/PlatformBadge";
import {
  publishingToast,
  publishingSuccess,
  publishingWarning,
  publishingError,
  publishingDone,
} from "@/components/publish-toast";
import {
  getPublishableContext,
  publishNow,
  schedulePublish,
} from "@/lib/publishing/publishing.functions";

type Account = {
  id: string;
  display_name: string;
  username: string | null;
  platform: Platform;
  status: string;
  can_publish: boolean;
};

interface Props {
  post: Post;
  company: Company | null;
  onClose: () => void;
  /** Persist a "not now" so the popup stays dismissed for this post. */
  onDismiss: (postId: string) => void;
}

/**
 * Internal confirmation popup shown when a client approves a post.
 * Approval never auto-publishes - the team explicitly confirms here.
 */
export function ApprovalPublishDialog({ post, company, onClose, onDismiss }: Props) {
  const loadContext = useServerFn(getPublishableContext);
  const doPublishNow = useServerFn(publishNow);
  const doSchedule = useServerFn(schedulePublish);

  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState<string>("");
  const [approvalValid, setApprovalValid] = useState(true);
  const [busy, setBusy] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");

  useEffect(() => {
    let alive = true;
    loadContext({ data: { postId: post.id } })
      .then((res) => {
        if (!alive) return;
        const list = (res.accounts as Account[]) ?? [];
        setAccounts(list);
        setApprovalValid(res.approvalValid);
        const firstPublishable = list.find((a) => a.can_publish) ?? list[0];
        setAccountId(firstPublishable?.id ?? "");
      })
      .catch((err) => toastError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [post.id, loadContext]);

  const selected = accounts.find((a) => a.id === accountId) ?? null;

  async function runPublishNow() {
    if (!selected) return toast.error("Select an account first.");
    if (!selected.can_publish) return toast.error("This account cannot publish this content.");
    setBusy(true);
    const tid = publishingToast("Publishing…");
    try {
      const res = await doPublishNow({ data: { postId: post.id, socialAccountId: selected.id } });
      if (res.status === "published") publishingSuccess(tid);
      else publishingWarning(tid, res.error ?? `Publishing status: ${res.status}`);
      onClose();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function runSchedule() {
    if (!selected) return toast.error("Select an account first.");
    if (!scheduledFor) return toast.error("Pick a date and time.");
    setBusy(true);
    const tid = publishingToast("Scheduling…");
    try {
      const iso = new Date(scheduledFor).toISOString();
      const res = await doSchedule({
        data: { postId: post.id, socialAccountId: selected.id, scheduledFor: iso },
      });
      if ("scheduled" in res && res.scheduled) publishingDone(tid, "Scheduled for publishing");
      else publishingSuccess(tid);
      onClose();
    } catch (err) {
      publishingError(tid, (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      locked={busy}
      size="md"
      icon={IcApproved}
      tone="success"
      eyebrow="Approval received"
      title="Your client approved this post"
      footer={
        <>
          <button
            disabled={busy}
            onClick={() => {
              onDismiss(post.id);
              onClose();
            }}
            className={M_SOFT}
          >
            Not now
          </button>
          <button
            disabled={busy || !selected?.can_publish}
            onClick={runPublishNow}
            className={pillClass("coral", "md", "flex-1")}
          >
            <span className="tw-pill-label relative whitespace-nowrap">
              {busy ? "Working…" : "Publish now"}
            </span>
            <PillKnob tone="coral" size="md" icon={Rocket} busy={busy} />
          </button>
        </>
      }
    >
      <div className="flex gap-4 rounded-[20px] bg-canvas p-3">
        <div className="h-28 w-24 shrink-0 overflow-hidden rounded-[14px] bg-white">
          <Media post={post} className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 flex-1 py-1">
          <p className="text-[15px] font-semibold text-ink">{company?.name ?? "Client"}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-slate">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 capitalize text-ink">
              <PlatformIcon platform={post.platform} className="h-3 w-3" />
              {post.platform === "twitter" ? "X" : post.platform}
            </span>
            <span className="rounded-full bg-success-soft px-2 py-0.5 font-semibold text-success-ink">
              Approved
            </span>
          </p>
          {post.caption && (
            <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-ink-2">{post.caption}</p>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {!approvalValid && (
          <p className="flex items-start gap-2 rounded-[14px] bg-pending-soft px-3.5 py-3 text-[13px] text-pending-ink">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            The content changed after approval, so this approval is no longer valid.
          </p>
        )}

        <div>
          <span className={M_LABEL}>Publish to</span>
          {loading ? (
            <div className="h-12 animate-pulse rounded-[14px] bg-canvas" />
          ) : accounts.length === 0 ? (
            <p className="rounded-[14px] bg-canvas px-3.5 py-3 text-[13px] text-ink-2">
              No connected {post.platform} account for this client yet. Connect one first.
            </p>
          ) : (
            <div className="space-y-2">
              {accounts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={accountId === a.id}
                  onClick={() => setAccountId(a.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[16px] border px-3.5 py-3 text-left transition-colors",
                    accountId === a.id
                      ? "border-ink bg-white shadow-[0_0_0_3px_rgba(34,34,34,0.06)]"
                      : "border-mist bg-[#FAFAF8] hover:border-ink/30",
                  )}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas">
                    <PlatformIcon platform={a.platform} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[14px] font-semibold text-ink">
                      {a.display_name}
                    </span>
                    <span className="block text-[12px] text-slate">
                      {a.username ? `@${a.username} · ` : ""}
                      {a.can_publish ? "Can publish" : "No publishing permission"}
                    </span>
                  </span>
                  <AccountStatusBadge status={a.status} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-[18px] border border-mist p-4">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <CalendarClock className="h-4 w-4 text-coral-text" /> Or schedule it
          </span>
          <div className="mt-3 flex gap-2">
            <input
              type="datetime-local"
              aria-label="Publish date and time"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className={cn(M_FIELD, "h-11 min-w-0 flex-1")}
            />
            <button
              type="button"
              disabled={busy || !selected?.can_publish || !scheduledFor}
              onClick={runSchedule}
              className="h-11 rounded-full bg-ink px-4 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-40"
            >
              Schedule
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
