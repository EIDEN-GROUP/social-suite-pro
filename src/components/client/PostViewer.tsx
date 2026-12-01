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
import { formatPostedAt, postedAgo } from "@/lib/posted";
import { cn } from "@/lib/utils";
import {
  CommentThreads,
  PinLayer,
  useComments,
  usePinState,
  type CommentsApi,
} from "@/components/comments/Pins";
import { PlatformIcon } from "@/components/social/PlatformBadge";

const QUICK_CHIPS = ["Adjust crop", "Update copy", "Ready to publish", "Loved it"];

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
  company,
  commentsApi,
}: {
  commentsApi?: CommentsApi;
  company?: { name: string; profile_pic_url?: string | null; username?: string | null } | null;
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
  const cm = useComments(commentsApi, post.id);
  const pins = usePinState();
  const resetPins = pins.setPlacing;
  const clearPin = pins.clearDraft;
  const pickPin = pins.setActiveId;
  useEffect(() => {
    resetPins(false);
    clearPin();
    pickPin(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id, mediaIndex]);
  const roots = cm.comments.filter((c) => !c.parent_id);
  const pinned = roots
    .map((c, i) => ({ c, n: i + 1 }))
    .filter(({ c }) => c.x != null && c.y != null && c.media_index === mediaIndex);
  const currentIsVideo = current
    ? isVideoUrl(current, post.media_type === "video", mediaIndex === 0)
    : false;
  const isPosted = post.status === "posted";

  const st = VIEW_STATUS[post.status] ?? VIEW_STATUS.pending!;
  const who = company?.name ?? "Your brand";
  const handle = company?.username ? `@${company.username}` : who;
  const Avatar = ({ size = "h-9 w-9" }: { size?: string }) => (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-[11px] font-bold uppercase text-white",
        size,
      )}
    >
      {company?.profile_pic_url ? (
        <img src={company.profile_pic_url} alt="" className="h-full w-full object-cover" />
      ) : (
        who.slice(0, 2)
      )}
    </span>
  );

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-[70] hidden items-center justify-center p-5 lg:flex xl:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Post ${index + 1} of ${total}`}
    >
      {/* the post itself, blurred, as the room's backdrop */}
      <div aria-hidden className="absolute inset-0 overflow-hidden bg-ink">
        {current && !currentIsVideo && (
          <img
            src={current}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-50 blur-3xl"
          />
        )}
        <div className="absolute inset-0 bg-ink/45" />
      </div>

      <div
        className="tw-modal relative flex max-h-[92vh] w-full max-w-[1180px] overflow-hidden rounded-[28px] bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Media at its real format, on a blurred copy of itself */}
        <div className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-[#111]">
          {current && !currentIsVideo && (
            <img
              aria-hidden
              src={current}
              alt=""
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl"
            />
          )}
          {current ? (
            <div className="relative max-h-[92vh] max-w-full">
              {currentIsVideo ? (
                <video
                  key={current}
                  src={current}
                  className="relative block max-h-[92vh] max-w-full object-contain"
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
                  className="relative block max-h-[92vh] max-w-full object-contain shadow-[0_20px_60px_-20px_rgba(0,0,0,0.6)]"
                />
              )}
              {commentsApi && (
                <PinLayer
                  pins={pinned}
                  activeId={pins.activeId}
                  onSelect={pins.setActiveId}
                  placing={pins.placing}
                  draft={pins.draft}
                  onPlace={(x, y) => pins.setDraft({ x, y })}
                />
              )}
            </div>
          ) : (
            <div className="grid h-72 w-96 place-items-center text-sm text-white/50">
              No media for this post
            </div>
          )}

          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold capitalize text-ink backdrop-blur-sm">
            <PlatformIcon platform={post.platform} className="h-3.5 w-3.5" />
            {post.post_type}
          </span>

          {media.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setMediaIndex((i) => (i - 1 + media.length) % media.length)}
                className="absolute left-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-white"
                aria-label="Previous media"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setMediaIndex((i) => (i + 1) % media.length)}
                className="absolute right-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow transition-colors hover:bg-white"
                aria-label="Next media"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/40 px-2.5 py-1.5 backdrop-blur-sm">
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
            </>
          )}

          {/* post navigation */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full bg-white/90 p-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={onPrev}
              disabled={index <= 0}
              className="grid h-8 w-8 place-items-center rounded-full text-ink transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
              aria-label="Previous post"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1 text-[12px] font-semibold tabular-nums text-ink">
              {Math.max(1, index + 1)} / {Math.max(1, total)}
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={index >= total - 1}
              className="grid h-8 w-8 place-items-center rounded-full text-ink transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
              aria-label="Next post"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* The post's side, like the app shows it */}
        <div className="flex w-[380px] shrink-0 flex-col xl:w-[400px]">
          <div className="flex items-center gap-3 border-b border-[#F0EFEB] px-5 py-4">
            <span className="rounded-full bg-gradient-to-tr from-coral to-[#FFB49E] p-[2px]">
              <span className="block rounded-full bg-white p-[2px]">
                <Avatar />
              </span>
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[14px] font-semibold text-ink">{handle}</p>
              <p className="flex items-center gap-1.5 text-[12px] text-slate">
                <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />
                {st.label}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:bg-mist hover:text-ink"
              aria-label="Close"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
            {/* caption, as the first comment */}
            <div className="flex gap-3">
              <Avatar size="h-8 w-8" />
              <p className="min-w-0 whitespace-pre-line text-[14px] leading-relaxed text-ink">
                <span className="mr-1.5 font-semibold">{handle}</span>
                {post.caption || <span className="text-slate">No caption yet</span>}
              </p>
            </div>

            {post.scheduled_at && (
              <p className="flex items-center gap-2 rounded-[14px] bg-[#EAF0FC] px-3.5 py-2.5 text-[13px] text-[#2349A3]">
                <Clock className="h-4 w-4" /> Planned for {formatPostedAt(post.scheduled_at)}
              </p>
            )}

            {commentsApi && (
              <CommentThreads
                api={commentsApi}
                postId={post.id}
                comments={cm.comments}
                available={cm.available}
                loading={cm.loading}
                onChanged={cm.refresh}
                activeId={pins.activeId}
                onSelect={pins.setActiveId}
                mediaIndex={mediaIndex}
                placing={pins.placing}
                setPlacing={pins.setPlacing}
                draft={pins.draft}
                clearDraft={pins.clearDraft}
              />
            )}

            {post.client_comment && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-[18px] rounded-br-[6px] bg-coral-soft px-3.5 py-2.5 text-[14px] leading-snug text-ink">
                  <p className="mb-0.5 text-[11px] font-semibold text-coral-text">Your last note</p>
                  {post.client_comment}
                </div>
              </div>
            )}

            {isPosted && (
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
              </div>
            )}
          </div>

          {!isPosted ? (
            <div className="shrink-0 border-t border-[#F0EFEB] px-5 py-4">
              <div className="mb-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {QUICK_CHIPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onNoteChange(note ? `${note}, ${c}` : c)}
                    className="h-8 shrink-0 rounded-full border border-[#E4E2DD] px-3 text-[12px] font-medium text-ink-2 transition-colors hover:border-coral hover:bg-coral-soft hover:text-coral-text"
                  >
                    + {c}
                  </button>
                ))}
              </div>
              <label htmlFor="viewer-note" className="sr-only">
                Note for your studio
              </label>
              <textarea
                id="viewer-note"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                rows={2}
                placeholder="Add a note for your studio…"
                className="w-full resize-none rounded-[16px] border border-mist bg-[#FAFAF8] px-3.5 py-2.5 text-[14px] text-ink outline-none transition-[border-color,background-color] placeholder:text-slate focus:border-ink focus:bg-white"
              />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onReject}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#F0EEEA] text-[14px] font-semibold text-ink transition-colors hover:bg-danger-soft hover:text-danger-ink disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" /> Changes
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onApprove}
                  className="group inline-flex h-12 items-center justify-between rounded-full bg-success-ink pl-5 pr-1 text-[15px] font-semibold text-white transition-colors hover:bg-[#0c5432] disabled:opacity-50"
                >
                  {post.status === "approved" ? "Approved" : "Approve"}
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-success-ink transition-transform duration-300 group-hover:rotate-[-8deg]">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                </button>
              </div>
              <p className="mt-2.5 flex items-center justify-between text-[12px] text-slate">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {post.decided_at
                    ? `Last decision ${postedAgo(post.decided_at)}`
                    : "Waiting for your review"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5" /> Private
                </span>
              </p>
            </div>
          ) : null}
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
