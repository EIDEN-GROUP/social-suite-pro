import { useState } from "react";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import {
  Check,
  ExternalLink,
  ImagePlus,
  MessageSquareText,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ChoiceChips, M_DANGER, M_FIELD, M_LABEL, M_SOFT, Modal } from "@/components/admin/Modal";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Post, PostType } from "@/lib/types";
import { POST_TYPES } from "@/lib/types";
import { safeStorageName, splitBySize, MAX_UPLOAD_MB } from "@/lib/utils";
import { X } from "lucide-react";

interface Props {
  post: Post;
  mode: "admin" | "client";
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
  /** Client mode only - performs the approve/reject via the server fn. */
  onDecide?: (status: "approved" | "rejected", comment: string) => Promise<void>;
}

export function PostDialog({ post, mode, open, onClose, onChanged, onDecide }: Props) {
  const [caption, setCaption] = useState(post.caption ?? "");
  const [comment, setComment] = useState(post.client_comment ?? "");
  const [type, setType] = useState<PostType>(post.post_type);
  const [extra, setExtra] = useState<string[]>(post.extra_media ?? []);
  const [mediaUrl, setMediaUrl] = useState(post.media_url);
  const [mediaType, setMediaType] = useState(post.media_type);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  // ---- Client actions -------------------------------------------------------
  async function decide(status: "approved" | "rejected") {
    if (post.status === "posted") return toast.error("This post is already published");
    if (status === "rejected" && !comment.trim()) return toast.error("Add a comment to reject");
    setBusy(true);
    try {
      if (onDecide) {
        await onDecide(status, comment);
      } else {
        const { error } = await supabase
          .from("posts")
          .update({ status, client_comment: comment || null, decided_at: new Date().toISOString() })
          .eq("id", post.id);
        if (error) throw error;
      }
      toast.success(status === "approved" ? "Approved" : "Rejected with comment");
      onChanged();
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // ---- Admin actions --------------------------------------------------------
  async function saveAdmin() {
    setBusy(true);
    try {
      const { error } = await supabase
        .from("posts")
        .update({ caption, post_type: type, extra_media: extra })
        .eq("id", post.id);
      if (error) throw error;
      toast.success("Saved");
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function addCarouselMedia(fileList: FileList) {
    const { ok: files, tooBig } = splitBySize(Array.from(fileList));
    if (tooBig.length) toast.error(`Skipped ${tooBig.length} file(s) over ${MAX_UPLOAD_MB} MB.`);
    if (files.length === 0) return;
    setBusy(true);
    try {
      const added: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const path = `${post.company_id}/${post.platform}/${post.id}/${Date.now()}-${i}-${safeStorageName(file.name)}`;
        const { error: upErr } = await supabase.storage.from("media").upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("media").getPublicUrl(path);
        added.push(data.publicUrl);
      }
      const next = [...extra, ...added];
      setExtra(next);
      const { error } = await supabase
        .from("posts")
        .update({ extra_media: next, post_type: "carousel" })
        .eq("id", post.id);
      if (error) throw error;
      setType("carousel");
      toast.success("Added to carousel");
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Swap the post's primary image/video in place - no need to delete and re-add.
  async function replaceMedia(file: File) {
    const { tooBig } = splitBySize([file]);
    if (tooBig.length) return toast.error(`File is over the ${MAX_UPLOAD_MB} MB limit.`);
    setBusy(true);
    try {
      const path = `${post.company_id}/${post.platform}/${post.id}/${Date.now()}-${safeStorageName(file.name)}`;
      const { error: upErr } = await supabase.storage.from("media").upload(path, file);
      if (upErr) throw upErr;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      const newType = file.type.startsWith("video") ? "video" : "image";
      const { error } = await supabase
        .from("posts")
        .update({ media_url: url, media_type: newType })
        .eq("id", post.id);
      if (error) throw error;
      setMediaUrl(url);
      setMediaType(newType);
      toast.success("Media replaced");
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function removeExtra(url: string) {
    setExtra((cur) => cur.filter((u) => u !== url));
  }

  async function remove() {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    onChanged();
    onClose();
  }

  const st = STATUS[post.status] ?? STATUS.pending;

  return (
    <Modal
      onClose={onClose}
      locked={busy}
      size="md"
      title={mode === "client" ? "Review this post" : "Edit post"}
      eyebrow={
        <span className="inline-flex items-center gap-2">
          <PlatformIcon platform={post.platform} className="h-3.5 w-3.5" />
          <span className="capitalize">{post.platform === "twitter" ? "X" : post.platform}</span>
          <span aria-hidden>·</span>
          <span className="capitalize">{type}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", st.cls)}>
            {st.label}
          </span>
        </span>
      }
      footer={
        mode === "client" ? (
          <>
            <button
              disabled={busy || !comment.trim()}
              onClick={() => decide("rejected")}
              className={cn(M_SOFT, "flex-1")}
              title={!comment.trim() ? "Add a comment first" : undefined}
            >
              <MessageSquareText className="h-4 w-4" /> Ask for changes
            </button>
            <button
              disabled={busy}
              onClick={() => decide("approved")}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-success-ink px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#0c5432] disabled:opacity-50"
            >
              <Check className="h-4 w-4" strokeWidth={3} /> Approve
            </button>
          </>
        ) : (
          <>
            <button disabled={busy} onClick={remove} className={M_DANGER}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
            <span className="flex-1" />
            <button onClick={onClose} className={M_SOFT}>
              Close
            </button>
            <button disabled={busy} onClick={saveAdmin} className={pillClass("ink", "md")}>
              <span className="tw-pill-label relative whitespace-nowrap">Save</span>
              <PillKnob tone="ink" size="md" icon={Check} busy={busy} />
            </button>
          </>
        )
      }
    >
      {mediaUrl && (
        <div className="relative overflow-hidden rounded-[20px] bg-canvas">
          {mediaType === "video" ? (
            <video src={mediaUrl} className="max-h-[42vh] w-full object-contain" controls playsInline />
          ) : (
            <img src={mediaUrl} alt="" className="max-h-[42vh] w-full object-contain" />
          )}
          {mode === "admin" && (
            <label className="absolute bottom-3 right-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[13px] font-semibold text-ink shadow-[var(--shadow-card)] transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-ink hover:bg-white">
              <input
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && replaceMedia(e.target.files[0])}
              />
              <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} />
              {busy ? "Uploading…" : "Replace"}
            </label>
          )}
        </div>
      )}
      {extra.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {extra.map((u) => (
            <div key={u} className="relative shrink-0">
              <img src={u} alt="" className="h-16 w-16 rounded-[12px] object-cover" />
              {mode === "admin" && (
                <button
                  onClick={() => removeExtra(u)}
                  aria-label="Remove from carousel"
                  className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white text-ink-2 shadow-[var(--shadow-card)] hover:text-danger-ink"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-4">
        {mode === "admin" ? (
          <>
            <div>
              <span className={M_LABEL}>Post type</span>
              <ChoiceChips
                label="Post type"
                value={type}
                onChange={setType}
                options={POST_TYPES.map((t) => ({ id: t.id, label: t.label }))}
              />
            </div>
            <label className="block">
              <span className={M_LABEL}>Caption</span>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={4}
                className={cn(M_FIELD, "resize-none py-3")}
                placeholder="Write the caption the client will see"
              />
            </label>
            <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-mist text-[14px] font-medium text-ink-2 transition-colors focus-within:border-coral hover:border-coral/50 hover:bg-cream hover:text-ink">
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                className="sr-only"
                onChange={(e) => e.target.files && addCarouselMedia(e.target.files)}
              />
              <ImagePlus className="h-4 w-4" aria-hidden /> Add carousel media
            </label>
          </>
        ) : (
          post.caption && (
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink">{post.caption}</p>
          )
        )}

        <label className="block">
          <span className={M_LABEL}>
            {mode === "client" ? "Comment for the studio" : "Client comment"}
          </span>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            readOnly={mode === "admin"}
            rows={3}
            className={cn(M_FIELD, "resize-none py-3")}
            placeholder={mode === "client" ? "Optional, required to ask for changes" : "No comment yet"}
          />
        </label>

        {(post.posted_at || post.decided_at || post.post_url) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[14px] bg-canvas px-3.5 py-2.5 text-[12px] text-ink-2">
            {post.posted_at && <span>Posted {new Date(post.posted_at).toLocaleString()}</span>}
            {!post.posted_at && post.decided_at && (
              <span>Decided {new Date(post.decided_at).toLocaleString()}</span>
            )}
            {post.post_url && (
              <a
                href={post.post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-ink underline-offset-2 hover:underline"
              >
                <ExternalLink className="h-3 w-3 shrink-0" /> View live post
              </a>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Waiting", cls: "bg-pending-soft text-pending-ink" },
  approved: { label: "Approved", cls: "bg-success-soft text-success-ink" },
  rejected: { label: "Changes asked", cls: "bg-danger-soft text-danger-ink" },
  posted: { label: "Posted", cls: "bg-[#EAF0FC] text-[#2349A3]" },
};
