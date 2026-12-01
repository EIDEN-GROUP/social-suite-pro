import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  Pencil,
  X,
} from "lucide-react";
import type { Post } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import { formatPostedAt, postedAgo } from "@/lib/posted";
import { cn } from "@/lib/utils";
import { PlatformIcon } from "@/components/social/PlatformBadge";

const QUICK_CHIPS = ["Adjust crop", "Update copy", "Ready to publish", "Loved it"];

const STATUS_PILL: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  posted: "bg-sky-50 text-sky-700 border-sky-200",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Changes",
  posted: "Posted",
};

function isVideoUrl(url: string, primaryVideo: boolean, isPrimary: boolean) {
  if (isPrimary && primaryVideo) return true;
  return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url);
}

/**
 * Desktop post viewer. Opens as a modal over the approval room with the media
 * in its native format (videos play inline), plus everything needed to decide:
 * caption, schedule, note, quick chips and the approve/request-changes actions.
 */
export function PostViewer({
  post,
  index,
  total,
  note,
  onNoteChange,
  busy,
  onApprove,
  onReject,
  onClose,
  onPrev,
  onNext,
}: {
  post: Post;
  index: number;
  total: number;
  note: string;
  onNoteChange: (v: string) => void;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const media = useMemo(() => {
    return [post.media_url, ...(post.extra_media ?? [])].filter(Boolean) as string[];
  }, [post.media_url, post.extra_media]);
  const [mediaIndex, setMediaIndex] = useState(0);

  useEffect(() => {
    setMediaIndex(0);
  }, [post.id]);

  const current = media[mediaIndex] ?? null;
  const currentIsVideo = current
    ? isVideoUrl(current, post.media_type === "video", mediaIndex === 0)
    : false;
  const isPosted = post.status === "posted";
  const platformLabel = PLATFORMS.find((p) => p.id === post.platform)?.label ?? post.platform;

  const st = VIEW_STATUS[post.status] ?? VIEW_STATUS.pending!;

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-[70] hidden items-center justify-center bg-ink/70 p-5 backdrop-blur-[4px] lg:flex xl:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Post ${index + 1} of ${total}`}
    >
      <div
        className="tw-modal flex max-h-[92vh] w-full max-w-[1120px] overflow-hidden rounded-[28px] bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.6)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Media, shrink-wrapped to its native aspect */}
        <div className="relative flex shrink-0 items-center justify-center bg-[#111]">
          {current ? (
            currentIsVideo ? (
              <video
                key={current}
                src={current}
                className="block max-h-[92vh] max-w-[min(62vw,820px)] object-contain"
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                key={current}
                src={current}
                alt={post.caption ? post.caption.slice(0, 120) : "Post preview"}
                className="block max-h-[92vh] max-w-[min(62vw,820px)] object-contain"
              />
            )
          ) : (
            <div className="grid h-72 w-96 place-items-center text-sm text-white/50">
              No media for this post
            </div>
          )}

          {media.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setMediaIndex((i) => (i - 1 + media.length) % media.length)}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-white"
                aria-label="Previous media"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setMediaIndex((i) => (i + 1) % media.length)}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-white"
                aria-label="Next media"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/40 px-2 py-1.5">
                {media.map((m, i) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMediaIndex(i)}
                    aria-label={`Media ${i + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      i === mediaIndex ? "w-5 bg-white" : "w-1.5 bg-white/50",
                    )}
                  />
                ))}
              </div>
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[12px] font-semibold text-ink">
                {mediaIndex + 1} / {media.length}
              </span>
            </>
          )}
        </div>

        {/* Details + actions */}
        <div className="flex min-w-[340px] flex-1 flex-col">
          <div className="flex items-center justify-between gap-2 px-6 pb-3 pt-5">
            <div className="min-w-0 leading-tight">
              <p className="flex items-center gap-1.5 text-[13px] capitalize text-slate">
                <PlatformIcon platform={post.platform} className="h-3.5 w-3.5" />
                {platformLabel} · {post.post_type}
              </p>
              <p className="mt-1 font-display text-[1.35rem] text-ink">
                Post {Math.max(1, index + 1)} of {Math.max(1, total)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onPrev}
                disabled={index <= 0}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                aria-label="Previous post"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onNext}
                disabled={index >= total - 1}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                aria-label="Next post"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="ml-1 grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:bg-mist hover:text-ink"
                aria-label="Close"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>

          <div className="px-6">
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", st.chip)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />
              {st.label}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-4">
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink-2">Caption</p>
              <p className="max-h-44 overflow-y-auto whitespace-pre-line rounded-[16px] bg-canvas p-3.5 text-[14px] leading-relaxed text-ink">
                {post.caption || <span className="text-slate">No caption</span>}
              </p>
            </div>

            {post.scheduled_at && (
              <p className="flex items-center gap-2 rounded-[14px] bg-[#EAF0FC] px-3.5 py-2.5 text-[13px] text-[#2349A3]">
                <Clock className="h-4 w-4" /> Planned for {formatPostedAt(post.scheduled_at)}
              </p>
            )}

            {isPosted ? (
              <div className="rounded-[18px] bg-[#EAF0FC] p-4">
                <p className="flex items-center gap-2 text-[15px] font-semibold text-[#2349A3]">
                  <BadgeCheck className="h-5 w-5" /> This post is live
                </p>
                {post.posted_at && (
                  <p className="mt-1 text-[13px] text-[#2349A3]/80">
                    {formatPostedAt(post.posted_at)} · {postedAgo(post.posted_at)}
                  </p>
                )}
                {post.post_url && (
                  <a
                    href={post.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2349A3] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1b3a85]"
                  >
                    <ExternalLink className="h-4 w-4" /> Open the live post
                  </a>
                )}
                {post.client_comment && (
                  <p className="mt-2 text-[13px] text-[#2349A3]/80">{post.client_comment}</p>
                )}
              </div>
            ) : (
              <div>
                <label htmlFor="viewer-note" className="mb-1.5 block text-[13px] font-medium text-ink-2">
                  Note for your studio
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {QUICK_CHIPS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onNoteChange(note ? `${note}, ${c}` : c)}
                      className="h-8 rounded-full border border-[#E4E2DD] px-3 text-[12px] font-medium text-ink-2 transition-colors hover:border-coral hover:bg-coral-soft hover:text-coral-text"
                    >
                      + {c}
                    </button>
                  ))}
                </div>
                <textarea
                  id="viewer-note"
                  value={note}
                  onChange={(e) => onNoteChange(e.target.value)}
                  rows={3}
                  placeholder="Optional for approval, needed to ask for changes"
                  className="w-full resize-none rounded-[16px] border border-mist bg-[#FAFAF8] px-3.5 py-3 text-[14px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]"
                />
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-[#F0EFEB] bg-[#FCFCFB] px-6 py-4">
            {!isPosted && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onReject}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F0EEEA] px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-danger-soft hover:text-danger-ink disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" /> Ask for changes
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onApprove}
                  className="group inline-flex h-12 flex-[1.3] items-center justify-between gap-3 rounded-full bg-success-ink pl-5 pr-1 text-[15px] font-semibold text-white transition-colors hover:bg-[#0c5432] disabled:opacity-50"
                >
                  {post.status === "approved" ? "Approved" : "Approve"}
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-success-ink transition-transform duration-300 group-hover:rotate-[-8deg]">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                </button>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between text-[12px] text-slate">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {post.decided_at ? `Last decision ${postedAgo(post.decided_at)}` : "Waiting for your review"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3.5 w-3.5" /> Private
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const VIEW_STATUS: Record<string, { label: string; chip: string; dot: string }> = {
  pending: { label: "Waiting", chip: "bg-pending-soft text-pending-ink", dot: "bg-pending" },
  approved: { label: "Approved", chip: "bg-success-soft text-success-ink", dot: "bg-success" },
  rejected: { label: "Changes asked", chip: "bg-danger-soft text-danger-ink", dot: "bg-[#D9435F]" },
  posted: { label: "Posted", chip: "bg-[#EAF0FC] text-[#2349A3]", dot: "bg-[#3567D6]" },
};
