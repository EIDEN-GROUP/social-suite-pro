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
import { LINK_PLACEHOLDER, isValidHttpUrl, toLocalInputValue } from "@/lib/posted";
import { formatDistanceToNow } from "date-fns";
import { fr as frDateLocale } from "date-fns/locale";
import { intlTag, useL, useLocale, type Locale } from "@/lib/i18n";

/** "Tue 6 Oct · 15:20", in the reader's language. */
function formatPostedAt(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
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
  const L = useL();
  const locale = useLocale();
  const alreadyPosted = post.status === "posted";
  const [postUrl, setPostUrl] = useState(post.post_url ?? "");
  const [postedAt, setPostedAt] = useState(() => toLocalInputValue(post.posted_at ?? new Date()));
  const [busy, setBusy] = useState(false);

  async function save() {
    const url = postUrl.trim();
    if (!postedAt)
      return toast.error(
        L("Pick the date and time it went live", "Indiquez la date et l’heure de mise en ligne"),
      );
    if (url && !isValidHttpUrl(url)) {
      return toast.error(
        L(
          "Enter a valid link starting with http(s)://",
          "Saisissez un lien valide qui commence par http(s)://",
        ),
      );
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
      toast.success(
        alreadyPosted
          ? L("Posted details updated", "Détails de mise en ligne mis à jour")
          : L("Marked as posted", "Marquée comme publiée"),
      );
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
      toast.success(L("Moved back to approved", "Repassée en Validé"));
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
      eyebrow={
        alreadyPosted
          ? L("Already live", "Déjà en ligne")
          : L("Approved by the client", "Validé par le client")
      }
      title={
        alreadyPosted
          ? L("Posted details", "Détails de mise en ligne")
          : L("Mark as posted", "Marquer comme publiée")
      }
      footer={
        <>
          <button disabled={busy} onClick={onEditDetails} className={M_SOFT}>
            <Pencil className="h-4 w-4" /> {L("Edit post", "Modifier")}
          </button>
          <button disabled={busy} onClick={save} className={pillClass("coral", "md", "flex-1")}>
            <span className="tw-pill-label relative whitespace-nowrap">
              {alreadyPosted
                ? L("Update", "Mettre à jour")
                : L("Mark as posted", "Marquer publiée")}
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
            {post.caption?.split("\n")[0] || L("Untitled post", "Publication sans titre")}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] capitalize text-slate">
            <PlatformIcon platform={post.platform} className="h-3 w-3" />
            {post.platform === "twitter" ? "X" : post.platform} · {post.post_type}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block">
          <span className={M_LABEL}>{L("When it went live", "Date de mise en ligne")}</span>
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
              {L("Now", "Maintenant")}
            </button>
          </div>
        </label>

        <label className="block">
          <span className={M_LABEL}>
            {L("Link to the live post", "Lien vers la publication en ligne")}
          </span>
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
            {L(
              "Your client sees a “your post is live” notice with an Open button.",
              "Votre client voit l’avis « votre publication est en ligne » avec un bouton Ouvrir.",
            )}
          </span>
        </label>

        {alreadyPosted && post.posted_at && (
          <div className="flex items-center justify-between gap-2 rounded-[14px] bg-[#EAF0FC] px-3.5 py-2.5 text-[13px] text-[#2349A3]">
            <span>
              {L("Live since", "En ligne depuis le")} {formatPostedAt(post.posted_at, locale)} (
              {postedAgo(post.posted_at, locale)})
            </span>
            {post.post_url && (
              <a
                href={post.post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline"
              >
                {L("Open", "Ouvrir")} <ExternalLink className="h-3 w-3" />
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
            {L(
              "Not posted yet? Move it back to approved",
              "Pas encore publiée ? Repasser en Validé",
            )}
          </button>
        )}
      </div>
    </Modal>
  );
}
