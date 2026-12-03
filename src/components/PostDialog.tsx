import { useEffect, useMemo, useState } from "react";
import { CommentThreads, PinLayer, useComments, usePinState } from "@/components/comments/Pins";
import { studioCommentsApi } from "@/components/comments/studioApi";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { Check, ExternalLink, ImagePlus, MessageSquareText, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChoiceChips, M_DANGER, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { IconBox } from "@/components/admin/IconBox";
import { IcApproved, IcEdit, IcTrash } from "@/components/admin/StudioIcons";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Post, PostType } from "@/lib/types";
import { POST_TYPES } from "@/lib/types";
import { safeStorageName, splitBySize, MAX_UPLOAD_MB } from "@/lib/utils";
import { X } from "lucide-react";
import { useWorkspace } from "@/lib/workspace";
import { hasFeature, toastError } from "@/components/admin/PlanGate";
import { intlTag, useL, useLocale } from "@/lib/i18n";

/** French names for the post formats (the ids stay as they are in the database). */
const POST_TYPE_FR: Record<PostType, string> = {
  post: "Publication",
  reel: "Reel",
  story: "Story",
  carousel: "Carrousel",
};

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
  const L = useL();
  const locale = useLocale();
  const [caption, setCaption] = useState(post.caption ?? "");
  const [comment, setComment] = useState(post.client_comment ?? "");
  const [type, setType] = useState<PostType>(post.post_type);
  const [extra, setExtra] = useState<string[]>(post.extra_media ?? []);
  const [mediaUrl, setMediaUrl] = useState(post.media_url);
  const [mediaType, setMediaType] = useState(post.media_type);
  const [busy, setBusy] = useState(false);
  const [teamOk, setTeamOk] = useState<string | null>(post.team_approved_at ?? null);
  const ws = useWorkspace();
  const twoStep =
    mode === "admin" &&
    !!ws?.org.two_step &&
    hasFeature(ws, "two_step") &&
    post.status === "pending";
  const commentsApi = useMemo(
    () => (mode === "admin" ? studioCommentsApi(post.company_id) : undefined),
    [mode, post.company_id],
  );
  const cm = useComments(commentsApi, post.id);
  const pins = usePinState();
  const pinned = cm.comments
    .filter((c) => !c.parent_id)
    .map((c, i) => ({ c, n: i + 1 }))
    .filter(({ c }) => c.x != null && c.y != null && c.media_index === 0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  // ---- Client actions -------------------------------------------------------
  async function decide(status: "approved" | "rejected") {
    if (post.status === "posted")
      return toast.error(
        L("This post is already published", "Cette publication est déjà en ligne"),
      );
    if (status === "rejected" && !comment.trim())
      return toast.error(
        L("Add a comment to reject", "Ajoutez un commentaire pour demander des modifications"),
      );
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
      toast.success(
        status === "approved"
          ? L("Approved", "Validé")
          : L("Rejected with comment", "Modifications demandées"),
      );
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
      toast.success(L("Saved", "Enregistré"));
      onChanged();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  /** Two-step approval: a teammate clears the post so the client can see it. */
  async function teamApprove(on: boolean) {
    setBusy(true);
    const at = on ? new Date().toISOString() : null;
    const { error } = await supabase
      .from("posts")
      .update({ team_approved_at: at, team_approved_by: on ? (ws?.userId ?? null) : null })
      .eq("id", post.id);
    setBusy(false);
    if (error) return toastError(error);
    setTeamOk(at);
    toast.success(
      on
        ? L(
            "Cleared. The client can review it now.",
            "C’est bon. Le client peut maintenant la relire.",
          )
        : L("Hidden from the client again.", "De nouveau masquée pour le client."),
    );
    onChanged();
  }

  async function addCarouselMedia(fileList: FileList) {
    const { ok: files, tooBig } = splitBySize(Array.from(fileList));
    if (tooBig.length)
      toast.error(
        tooBig.length === 1
          ? L(
              `Skipped 1 file over ${MAX_UPLOAD_MB} MB.`,
              `1 fichier de plus de ${MAX_UPLOAD_MB} Mo ignoré.`,
            )
          : L(
              `Skipped ${tooBig.length} files over ${MAX_UPLOAD_MB} MB.`,
              `${tooBig.length} fichiers de plus de ${MAX_UPLOAD_MB} Mo ignorés.`,
            ),
      );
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
      toast.success(L("Added to carousel", "Ajouté au carrousel"));
      onChanged();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  // Swap the post's primary image/video in place - no need to delete and re-add.
  async function replaceMedia(file: File) {
    const { tooBig } = splitBySize([file]);
    if (tooBig.length)
      return toast.error(
        L(
          `File is over the ${MAX_UPLOAD_MB} MB limit.`,
          `Le fichier dépasse la limite de ${MAX_UPLOAD_MB} Mo.`,
        ),
      );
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
      toast.success(L("Media replaced", "Média remplacé"));
      onChanged();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  }

  function removeExtra(url: string) {
    setExtra((cur) => cur.filter((u) => u !== url));
  }

  async function remove() {
    if (!confirm(L("Delete this post?", "Supprimer cette publication ?"))) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return toastError(error);
    toast.success(L("Deleted", "Supprimée"));
    onChanged();
    onClose();
  }

  const st = STATUS[post.status] ?? STATUS.pending;

  const actions =
    mode === "client" ? (
      <>
        <button
          disabled={busy || !comment.trim()}
          onClick={() => decide("rejected")}
          className={cn(M_SOFT, "flex-1")}
          title={
            !comment.trim() ? L("Add a comment first", "Ajoutez d’abord un commentaire") : undefined
          }
        >
          <MessageSquareText className="h-4 w-4" />{" "}
          {L("Ask for changes", "Demander des modifications")}
        </button>
        <button
          disabled={busy}
          onClick={() => decide("approved")}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-success-ink px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#0c5432] disabled:opacity-50"
        >
          <Check className="h-4 w-4" strokeWidth={3} /> {L("Approve", "Valider")}
        </button>
      </>
    ) : (
      <>
        <button
          disabled={busy}
          onClick={remove}
          className={M_DANGER}
          title={L("Delete post", "Supprimer la publication")}
        >
          <IcTrash className="h-5 w-5" />
        </button>
        <span className="flex-1" />
        {twoStep ? (
          <button
            disabled={busy}
            onClick={() => teamApprove(!teamOk)}
            className={M_SOFT}
            title={
              teamOk
                ? L("Hide it from the client again", "La masquer de nouveau pour le client")
                : L("Let the client see and decide", "Laisser le client la voir et décider")
            }
          >
            {teamOk
              ? L("Undo clear", "Annuler l’envoi")
              : L("Clear for client", "Envoyer au client")}
          </button>
        ) : (
          <button onClick={onClose} className={M_SOFT}>
            {L("Close", "Fermer")}
          </button>
        )}
        <button disabled={busy} onClick={saveAdmin} className={pillClass("ink", "md")}>
          <span className="tw-pill-label relative whitespace-nowrap">
            {L("Save", "Enregistrer")}
          </span>
          <PillKnob tone="ink" size="md" icon={Check} busy={busy} />
        </button>
      </>
    );

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-5"
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === "client"
          ? L("Review this post", "Relire cette publication")
          : L("Edit post", "Modifier la publication")
      }
    >
      {/* the post, blurred, as the backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-ink">
        {mediaUrl && mediaType !== "video" && (
          <img
            src={mediaUrl}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-50 blur-3xl"
          />
        )}
        <div className="absolute inset-0 bg-ink/45" />
      </div>

      <div className="tw-modal relative flex max-h-[94vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.7)] sm:rounded-[28px] md:flex-row">
        {/* media at its real format */}
        <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden bg-[#111] md:min-w-0 md:flex-1">
          {mediaUrl && mediaType !== "video" && (
            <img
              aria-hidden
              src={mediaUrl}
              alt=""
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl"
            />
          )}
          {mediaUrl ? (
            <div className="relative max-h-full max-w-full">
              {mediaType === "video" ? (
                <video
                  src={mediaUrl}
                  className="relative block max-h-[46vh] max-w-full object-contain md:max-h-[94vh]"
                  controls
                  playsInline
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt=""
                  className="relative block max-h-[46vh] max-w-full object-contain md:max-h-[94vh]"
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
            <p className="text-sm text-white/50">{L("No media", "Aucun média")}</p>
          )}
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold capitalize text-ink backdrop-blur-sm">
            <PlatformIcon platform={post.platform} className="h-3.5 w-3.5" />
            {L(type, POST_TYPE_FR[type])}
          </span>
          {mode === "admin" && (
            <label className="absolute bottom-4 left-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-white/90 px-4 text-[13px] font-semibold text-ink backdrop-blur-sm transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-white hover:bg-white">
              <input
                type="file"
                accept="image/*,video/*"
                className="sr-only"
                onChange={(e) => e.target.files?.[0] && replaceMedia(e.target.files[0])}
              />
              <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
              {busy ? L("Uploading…", "Envoi…") : L("Replace media", "Remplacer le média")}
            </label>
          )}
          {extra.length > 0 && (
            <div className="absolute bottom-4 right-4 flex max-w-[55%] gap-1.5 overflow-x-auto rounded-[14px] bg-white/85 p-1.5 backdrop-blur-sm">
              {extra.map((u) => (
                <div key={u} className="relative shrink-0">
                  <img src={u} alt="" className="h-11 w-11 rounded-[9px] object-cover" />
                  {mode === "admin" && (
                    <button
                      onClick={() => removeExtra(u)}
                      aria-label={L("Remove from carousel", "Retirer du carrousel")}
                      className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-white text-ink-2 shadow hover:text-danger-ink"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* details */}
        <div className="flex min-h-0 w-full flex-col md:w-[400px] md:shrink-0">
          <div className="flex items-center gap-3 border-b border-[#F0EFEB] px-5 py-4">
            <IconBox icon={mode === "client" ? IcApproved : IcEdit} tone="coral" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-display text-[1.25rem] text-ink">
                {mode === "client"
                  ? L("Review this post", "Relire cette publication")
                  : L("Edit post", "Modifier la publication")}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-slate">
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", st.cls)}>
                  {L(st.label, st.fr)}
                </span>
                {twoStep && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      teamOk ? "bg-success-soft text-success-ink" : "bg-canvas text-ink-2",
                    )}
                  >
                    {teamOk
                      ? L("Client can see it", "Visible par le client")
                      : L("Waiting for team", "En attente de l’équipe")}
                  </span>
                )}
                <span className="capitalize">
                  {post.platform === "twitter" ? "X" : post.platform}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label={L("Close", "Fermer")}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:bg-mist hover:text-ink"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {mode === "admin" ? (
              <>
                <div>
                  <span className={M_LABEL}>{L("Format", "Format")}</span>
                  <ChoiceChips
                    label={L("Post type", "Type de publication")}
                    value={type}
                    onChange={setType}
                    options={POST_TYPES.map((t) => ({
                      id: t.id,
                      label: L(t.label, POST_TYPE_FR[t.id]),
                    }))}
                  />
                </div>
                <label className="block">
                  <span className={M_LABEL}>{L("Caption", "Légende")}</span>
                  <textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    rows={5}
                    className={cn(M_FIELD, "resize-none py-3")}
                    placeholder={L(
                      "Write the caption the client will see",
                      "Rédigez la légende que verra le client",
                    )}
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
                  <ImagePlus className="h-4 w-4" aria-hidden />{" "}
                  {L("Add carousel media", "Ajouter des médias au carrousel")}
                </label>
              </>
            ) : (
              post.caption && (
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink">
                  {post.caption}
                </p>
              )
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
                mediaIndex={0}
                placing={pins.placing}
                setPlacing={pins.setPlacing}
                draft={pins.draft}
                clearDraft={pins.clearDraft}
              />
            )}

            {mode === "admin" ? (
              <div>
                <span className={M_LABEL}>{L("Client note", "Note du client")}</span>
                {comment ? (
                  <div className="rounded-[18px] rounded-bl-[6px] bg-coral-soft px-3.5 py-2.5 text-[14px] leading-snug text-ink">
                    {comment}
                  </div>
                ) : (
                  <p className="rounded-[14px] bg-canvas px-3.5 py-2.5 text-[13px] text-slate">
                    {L("No note from the client yet.", "Pas encore de note du client.")}
                  </p>
                )}
              </div>
            ) : (
              <label className="block">
                <span className={M_LABEL}>
                  {L("Comment for the studio", "Commentaire pour l’agence")}
                </span>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  className={cn(M_FIELD, "resize-none py-3")}
                  placeholder={L(
                    "Optional, required to ask for changes",
                    "Facultatif, obligatoire pour demander des modifications",
                  )}
                />
              </label>
            )}

            {(post.posted_at || post.decided_at || post.post_url) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[14px] bg-canvas px-3.5 py-2.5 text-[12px] text-ink-2">
                {post.posted_at && (
                  <span>
                    {L("Posted", "Publiée le")}{" "}
                    {new Date(post.posted_at).toLocaleString(intlTag(locale))}
                  </span>
                )}
                {!post.posted_at && post.decided_at && (
                  <span>
                    {L("Decided", "Décision le")}{" "}
                    {new Date(post.decided_at).toLocaleString(intlTag(locale))}
                  </span>
                )}
                {post.post_url && (
                  <a
                    href={post.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-ink underline-offset-2 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />{" "}
                    {L("View live post", "Voir la publication en ligne")}
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EFEB] bg-[#FCFCFB] px-5 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
            {actions}
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS: Record<string, { label: string; fr: string; cls: string }> = {
  pending: { label: "Waiting", fr: "En attente", cls: "bg-pending-soft text-pending-ink" },
  approved: { label: "Approved", fr: "Validé", cls: "bg-success-soft text-success-ink" },
  rejected: {
    label: "Changes asked",
    fr: "Modifications demandées",
    cls: "bg-danger-soft text-danger-ink",
  },
  posted: { label: "Posted", fr: "Publié", cls: "bg-[#EAF0FC] text-[#2349A3]" },
};
