import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CornerDownRight, Crosshair, Loader2, MessageCircle, Send, X } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { PostComment } from "@/lib/client.functions";
import { cn } from "@/lib/utils";
import { useL, useLocale, type Locale } from "@/lib/i18n";

export type { PostComment };

/** Where comments come from: the client room (password) or the studio (Supabase auth). */
export type CommentsApi = {
  me: "client" | "studio";
  list: (postId: string) => Promise<{ comments: PostComment[]; available: boolean }>;
  add: (input: {
    postId: string;
    body: string;
    x?: number | null;
    y?: number | null;
    mediaIndex?: number;
    parentId?: string | null;
  }) => Promise<void>;
  resolve?: (id: string, resolved: boolean) => Promise<void>;
  /** Optional live updates; returns an unsubscribe. */
  subscribe?: (postId: string, onChange: () => void) => () => void;
};

export function useComments(api: CommentsApi | undefined, postId: string) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(!!api);
  const refresh = useCallback(async () => {
    if (!api) return;
    try {
      const r = await api.list(postId);
      setComments(r.comments);
      setAvailable(r.available);
    } catch {
      setAvailable(false);
    } finally {
      setLoading(false);
    }
  }, [api, postId]);

  useEffect(() => {
    setComments([]);
    setLoading(!!api);
    void refresh();
    if (!api?.subscribe) {
      // no realtime on the client side: light polling while the post is open
      const t = window.setInterval(() => void refresh(), 15000);
      return () => clearInterval(t);
    }
    return api.subscribe(postId, () => void refresh());
  }, [api, postId, refresh]);

  return { comments, available, loading, refresh, setComments };
}

/** Numbered pins over a media element. Put it inside a `relative` box sized to the media. */
export function PinLayer({
  pins,
  activeId,
  onSelect,
  placing,
  draft,
  onPlace,
}: {
  pins: { c: PostComment; n: number }[];
  activeId: string | null;
  onSelect: (id: string) => void;
  placing: boolean;
  draft: { x: number; y: number } | null;
  onPlace: (x: number, y: number) => void;
}) {
  const L = useL();
  return (
    <div
      className={cn("absolute inset-0", placing ? "cursor-crosshair" : "pointer-events-none")}
      onClick={(e) => {
        if (!placing) return;
        const r = e.currentTarget.getBoundingClientRect();
        onPlace(
          Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
          Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
        );
      }}
    >
      {placing && !draft && (
        <span className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit rounded-full bg-ink/85 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-sm">
          {L("Click the spot you want to comment on", "Cliquez sur l’endroit à commenter")}
        </span>
      )}
      {pins.map(({ c, n }) => (
        <button
          key={c.id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(c.id);
          }}
          aria-label={
            c.resolved
              ? L(`Comment ${n}, resolved`, `Commentaire ${n}, résolu`)
              : L(`Comment ${n}`, `Commentaire ${n}`)
          }
          title={c.body}
          style={{ left: `${(c.x ?? 0) * 100}%`, top: `${(c.y ?? 0) * 100}%` }}
          className={cn(
            "pointer-events-auto absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full rounded-bl-[4px] border-2 border-white text-[13px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,0,0,0.6)] transition-transform duration-200",
            c.resolved ? "bg-success-ink opacity-80" : "bg-coral-strong",
            activeId === c.id ? "z-10 scale-125 ring-4 ring-white/50" : "hover:scale-110",
          )}
        >
          {c.resolved ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
        </button>
      ))}
      {draft && (
        <span
          style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%` }}
          className="tw-stamp pointer-events-none absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full rounded-bl-[4px] border-2 border-white bg-ink text-[13px] font-bold text-white shadow-[0_8px_20px_-6px_rgba(0,0,0,0.6)]"
        >
          {pins.length + 1}
        </span>
      )}
    </div>
  );
}

/** French for the client-room server errors (they arrive in English); unknown ones pass through. */
const ERRORS_FR: Record<string, string> = {
  "Wrong password, or that workspace doesn't exist.":
    "Mot de passe incorrect, ou cet espace n’existe pas.",
  "This review room is paused. Ask your studio to reopen it.":
    "Cet espace de validation est en pause. Demandez à votre agence de le rouvrir.",
  "Session expired. Please sign in again.": "Votre session a expiré. Reconnectez-vous.",
  "A comment is required when rejecting a post.":
    "Ajoutez un commentaire pour demander des modifications.",
  "That post is not part of this workspace.": "Cette publication ne fait pas partie de cet espace.",
  "This post is already published.": "Cette publication est déjà en ligne.",
  "Comments are not switched on yet for this studio.":
    "Les commentaires ne sont pas encore activés pour cette agence.",
};

export function errorText(message: string, locale: Locale): string {
  return locale === "fr" ? (ERRORS_FR[message] ?? message) : message;
}

/**
 * "2 hours ago" in English (unchanged), « il y a 2 h » / « à l’instant » in French.
 * Shared by the client room views.
 */
export function timeAgo(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (locale !== "fr") {
    try {
      return formatDistanceToNow(d, { addSuffix: true });
    } catch {
      return "";
    }
  }
  const sec = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(sec);
  if (abs < 60) return "à l’instant";
  const rtf = new Intl.RelativeTimeFormat("fr-FR", { style: "short", numeric: "always" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [3600, "minute"],
    [86400, "hour"],
    [604800, "day"],
    [2629800, "week"],
    [31557600, "month"],
  ];
  const sizes: Record<string, number> = {
    minute: 60,
    hour: 3600,
    day: 86400,
    week: 604800,
    month: 2629800,
    year: 31557600,
  };
  const unit = steps.find(([max]) => abs < max)?.[1] ?? "year";
  return rtf.format(Math.round(sec / sizes[unit]), unit);
}

/** Comment threads with replies, a composer, and (studio) resolve toggles. */
export function CommentThreads({
  api,
  postId,
  comments,
  available,
  loading,
  onChanged,
  activeId,
  onSelect,
  mediaIndex,
  placing,
  setPlacing,
  draft,
  clearDraft,
}: {
  api: CommentsApi;
  postId: string;
  comments: PostComment[];
  available: boolean;
  loading: boolean;
  onChanged: () => Promise<void> | void;
  activeId: string | null;
  onSelect: (id: string | null) => void;
  mediaIndex: number;
  placing: boolean;
  setPlacing: (v: boolean) => void;
  draft: { x: number; y: number } | null;
  clearDraft: () => void;
}) {
  const L = useL();
  const locale = useLocale();
  const ago = (iso: string) => timeAgo(iso, locale);
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const roots = comments.filter((c) => !c.parent_id);
  const repliesOf = (id: string) => comments.filter((c) => c.parent_id === id);
  const open = roots.filter((c) => !c.resolved).length;

  useEffect(() => {
    if (draft) box.current?.focus();
  }, [draft]);

  useEffect(() => {
    if (!activeId) return;
    document
      .getElementById(`cm-${activeId}`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeId]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim()) return;
    setBusy("new");
    setErr("");
    try {
      await api.add({
        postId,
        body: text.trim(),
        x: draft?.x ?? null,
        y: draft?.y ?? null,
        mediaIndex,
      });
      setText("");
      clearDraft();
      setPlacing(false);
      await onChanged();
    } catch (x) {
      setErr(errorText((x as Error).message, locale));
    } finally {
      setBusy(null);
    }
  }

  async function sendReply(id: string) {
    const body = reply[id]?.trim();
    if (!body) return;
    setBusy(id);
    setErr("");
    try {
      await api.add({ postId, body, parentId: id, mediaIndex });
      setReply((r) => ({ ...r, [id]: "" }));
      await onChanged();
    } catch (x) {
      setErr(errorText((x as Error).message, locale));
    } finally {
      setBusy(null);
    }
  }

  async function toggle(c: PostComment) {
    if (!api.resolve) return;
    setBusy(`r${c.id}`);
    try {
      await api.resolve(c.id, !c.resolved);
      await onChanged();
    } catch (x) {
      setErr(errorText((x as Error).message, locale));
    } finally {
      setBusy(null);
    }
  }

  if (!available)
    return (
      <p className="rounded-[14px] bg-canvas px-3.5 py-3 text-[13px] text-slate">
        {L(
          "Pinned comments are not switched on yet.",
          "Les commentaires avec repère ne sont pas encore activés.",
        )}
      </p>
    );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <MessageCircle className="h-4 w-4 text-coral-text" /> {L("Comments", "Commentaires")}
          {roots.length > 0 && (
            <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-2">
              {L(`${open} open`, open > 1 ? `${open} ouverts` : `${open} ouvert`)}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            if (placing) {
              setPlacing(false);
              clearDraft();
            } else setPlacing(true);
          }}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors",
            placing
              ? "bg-ink text-white"
              : "bg-coral-soft text-coral-text hover:bg-coral-soft-strong",
          )}
        >
          {placing ? <X className="h-3.5 w-3.5" /> : <Crosshair className="h-3.5 w-3.5" />}
          {placing ? L("Cancel pin", "Annuler le repère") : L("Pin a comment", "Placer un repère")}
        </button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-[14px] bg-canvas" />
          ))}
        </div>
      ) : roots.length === 0 && !draft ? (
        <p className="rounded-[14px] bg-canvas px-3.5 py-3 text-[13px] text-slate">
          {L(
            "No comments yet. Pin one on the exact spot of the post.",
            "Aucun commentaire pour l’instant. Placez un repère à l’endroit précis de la publication.",
          )}
        </p>
      ) : (
        <ol className="space-y-2">
          {roots.map((c, i) => {
            const n = i + 1;
            const on = activeId === c.id;
            const reps = repliesOf(c.id);
            return (
              <li
                key={c.id}
                id={`cm-${c.id}`}
                onClick={() => onSelect(on ? null : c.id)}
                className={cn(
                  "cursor-pointer rounded-[16px] border p-3 transition-colors",
                  on
                    ? "border-coral/40 bg-coral-soft/40"
                    : "border-[#ECEBE7] bg-white hover:border-ink/15",
                  c.resolved && !on && "opacity-70",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full rounded-bl-[3px] text-[11px] font-bold text-white",
                      c.x == null ? "bg-ink/60" : c.resolved ? "bg-success-ink" : "bg-coral-strong",
                    )}
                  >
                    {c.resolved ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : c.x == null ? (
                      "•"
                    ) : (
                      n
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-slate">
                      <span className="font-semibold text-ink">
                        {c.author_name ||
                          (c.author === "client" ? L("Client", "Client") : L("Studio", "Agence"))}
                      </span>
                      {" · "}
                      {c.author === "client" ? L("client", "client") : L("studio", "agence")} ·{" "}
                      {ago(c.created_at)}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 whitespace-pre-line text-[14px] leading-snug text-ink",
                        c.resolved && "line-through decoration-ink/30",
                      )}
                    >
                      {c.body}
                    </p>
                  </div>
                  {api.resolve ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggle(c);
                      }}
                      disabled={busy === `r${c.id}`}
                      title={
                        c.resolved
                          ? L("Reopen", "Rouvrir")
                          : L("Mark resolved", "Marquer comme résolu")
                      }
                      aria-label={
                        c.resolved
                          ? L("Reopen comment", "Rouvrir le commentaire")
                          : L("Mark comment resolved", "Marquer le commentaire comme résolu")
                      }
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-colors",
                        c.resolved
                          ? "border-success-ink bg-success-ink text-white"
                          : "border-[#E4E2DD] text-slate hover:border-success-ink hover:text-success-ink",
                      )}
                    >
                      {busy === `r${c.id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      )}
                    </button>
                  ) : (
                    c.resolved && (
                      <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success-ink">
                        {L("Resolved", "Résolu")}
                      </span>
                    )
                  )}
                </div>

                {reps.length > 0 && (
                  <ul className="ml-8 mt-2 space-y-1.5 border-l-2 border-[#F0EFEB] pl-3">
                    {reps.map((r) => (
                      <li key={r.id} className="text-[13px] leading-snug">
                        <span className="font-semibold text-ink">
                          {r.author_name ||
                            (r.author === "client" ? L("Client", "Client") : L("Studio", "Agence"))}
                        </span>
                        <span className="text-slate"> · {ago(r.created_at)}</span>
                        <p className="whitespace-pre-line text-ink-2">{r.body}</p>
                      </li>
                    ))}
                  </ul>
                )}

                {on && (
                  <div
                    className="ml-8 mt-2 flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-slate" />
                    <input
                      value={reply[c.id] ?? ""}
                      onChange={(e) => setReply((m) => ({ ...m, [c.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && void sendReply(c.id)}
                      placeholder={L("Reply…", "Répondre…")}
                      aria-label={L("Reply", "Répondre")}
                      className="tw-bare h-9 min-w-0 flex-1 rounded-full border border-mist bg-white px-3 text-[13px] text-ink outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      onClick={() => void sendReply(c.id)}
                      disabled={busy === c.id || !reply[c.id]?.trim()}
                      aria-label={L("Send reply", "Envoyer la réponse")}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40"
                    >
                      {busy === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {(placing || draft) && (
        <form
          onSubmit={send}
          className="rounded-[16px] border border-coral/40 bg-coral-soft/30 p-2.5"
        >
          <p className="mb-1.5 px-1 text-[12px] font-medium text-coral-text">
            {draft
              ? L(
                  `Pin ${roots.length + 1} placed. What should change here?`,
                  `Repère ${roots.length + 1} placé. Que faut-il changer ici\u202f?`,
                )
              : L(
                  "Click on the post to place your pin, or just write.",
                  "Cliquez sur la publication pour placer votre repère, ou écrivez directement.",
                )}
          </p>
          <textarea
            ref={box}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send();
            }}
            rows={2}
            placeholder={L("Write your comment", "Écrivez votre commentaire")}
            aria-label={L("Comment", "Commentaire")}
            className="tw-bare w-full resize-none rounded-[12px] border border-mist bg-white px-3 py-2 text-[14px] text-ink outline-none focus:border-ink"
          />
          <div className="mt-2 flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPlacing(false);
                clearDraft();
                setText("");
              }}
              className="h-9 rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:bg-white"
            >
              {L("Cancel", "Annuler")}
            </button>
            <button
              type="submit"
              disabled={busy === "new" || !text.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-coral-strong px-4 text-[13px] font-semibold text-white transition-colors hover:bg-coral-hover disabled:opacity-40"
            >
              {busy === "new" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {L("Post comment", "Envoyer")}
            </button>
          </div>
        </form>
      )}
      {err && <p className="text-[12px] text-danger-ink">{err}</p>}
    </div>
  );
}

/** State helper shared by the two viewers. */
export function usePinState() {
  const [placing, setPlacing] = useState(false);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  return {
    placing,
    setPlacing,
    draft,
    setDraft,
    clearDraft: () => setDraft(null),
    activeId,
    setActiveId,
  };
}
