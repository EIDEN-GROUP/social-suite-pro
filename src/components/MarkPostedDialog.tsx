import { useState } from "react";
import { IcRocket } from "@/components/admin/StudioIcons";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { CalendarClock, ExternalLink, Link2, Pencil, Rocket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Post } from "@/lib/types";
import { Media } from "@/components/Media";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { cn } from "@/lib/utils";
import {
  LINK_PLACEHOLDER,
  formatPostedAt,
  isValidHttpUrl,
  postedAgo,
  toLocalInputValue,
} from "@/lib/posted";

interface Props {
  post: Post;
  onClose: () => void;
  onChanged: () => void;
  /** Open the full editor (caption, type, carousel media...) for this post. */
  onEditDetails: () => void;
}

/**
 * Opens when an admin clicks an approved (or already posted) post.
 * Captures when it went live and the link to it - saving flips the post to "posted"
 * and the client room shows a "your post is live" notice.
 */
export function MarkPostedDialog({ post, onClose, onChanged, onEditDetails }: Props) {
  const alreadyPosted = post.status === "posted";
  const [postUrl, setPostUrl] = useState(post.post_url ?? "");
  const [postedAt, setPostedAt] = useState(() => toLocalInputValue(post.posted_at ?? new Date()));
  const [busy, setBusy] = useState(false);

  async function save() {
    const url = postUrl.trim();
    if (!postedAt) return toast.error("Pick the date and time it went live");
    if (url && !isValidHttpUrl(url)) {
      return toast.error("Enter a valid link starting with http(s)://");
    }
    setBusy(true);
    try {
      const { error } = await supabase
        .from("posts")
        .update({
          status: "posted",
          post_url: url || null,
          posted_at: new Date(postedAt).toISOString(),
        })
        .eq("id", post.id);
      if (error) throw error;
      toast.success(alreadyPosted ? "Posted details updated" : "Marked as posted");
      onChanged();
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  async function unmark() {
    setBusy(true);
    try {
      const { error } = await supabase
        .from("posts")
        .update({ status: "approved", post_url: null, posted_at: null })
        .eq("id", post.id);
      if (error) throw error;
      toast.success("Moved back to approved");
      onChanged();
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      locked={busy}
      size="sm"
      icon={IcRocket}
      tone={alreadyPosted ? "info" : "success"}
      eyebrow={alreadyPosted ? "Already live" : "Approved by the client"}
      title={alreadyPosted ? "Posted details" : "Mark as posted"}
      footer={
        <>
          <button disabled={busy} onClick={onEditDetails} className={M_SOFT}>
            <Pencil className="h-4 w-4" /> Edit post
          </button>
          <button disabled={busy} onClick={save} className={pillClass("coral", "md", "flex-1")}>
            <span className="tw-pill-label relative whitespace-nowrap">
              {alreadyPosted ? "Update" : "Mark as posted"}
            </span>
            <PillKnob tone="coral" size="md" icon={Rocket} busy={busy} />
          </button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-[18px] bg-canvas p-2.5 pr-4">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-white">
          <Media post={post} className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[14px] font-semibold text-ink">
            {post.caption?.split("\n")[0] || "Untitled post"}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] capitalize text-slate">
            <PlatformIcon platform={post.platform} className="h-3 w-3" />
            {post.platform === "twitter" ? "X" : post.platform} · {post.post_type}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block">
          <span className={M_LABEL}>When it went live</span>
          <div className="flex gap-2">
            <span className="relative min-w-0 flex-1">
              <CalendarClock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
              <input
                type="datetime-local"
                value={postedAt}
                onChange={(e) => setPostedAt(e.target.value)}
                className={cn(M_FIELD, "h-12 pl-10")}
              />
            </span>
            <button
              type="button"
              onClick={() => setPostedAt(toLocalInputValue(new Date()))}
              className="h-12 rounded-full bg-[#F0EEEA] px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-mist"
            >
              Now
            </button>
          </div>
        </label>

        <label className="block">
          <span className={M_LABEL}>Link to the live post</span>
          <span className="relative block">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
            <input
              type="url"
              value={postUrl}
              onChange={(e) => setPostUrl(e.target.value)}
              placeholder={LINK_PLACEHOLDER[post.platform]}
              className={cn(M_FIELD, "h-12 pl-10")}
            />
          </span>
          <span className="mt-1.5 block text-[12px] text-slate">
            Your client sees a &ldquo;your post is live&rdquo; notice with an Open button.
          </span>
        </label>

        {alreadyPosted && post.posted_at && (
          <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#EAF0FC] px-3.5 py-2.5 text-[13px] text-[#2349A3]">
            <span>
              Live since {formatPostedAt(post.posted_at)} ({postedAgo(post.posted_at)})
            </span>
            {post.post_url && (
              <a
                href={post.post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline"
              >
                Open <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
        {alreadyPosted && (
          <button
            disabled={busy}
            onClick={unmark}
            className="w-full rounded-full py-2 text-center text-[13px] font-medium text-slate transition-colors hover:bg-danger-soft hover:text-danger-ink"
          >
            Not posted yet? Move it back to approved
          </button>
        )}
      </div>
    </Modal>
  );
}
