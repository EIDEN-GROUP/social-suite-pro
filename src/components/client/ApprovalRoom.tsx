import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Bell, Check, ExternalLink, LogOut, Send, Users, X } from "lucide-react";
import type { Company, Highlight, Platform, Post } from "@/lib/types";
import type { ClientSnapshot } from "@/lib/client.functions";
import { PLATFORMS } from "@/lib/types";
import { PhonePreview } from "@/components/PhonePreview";
import { PostViewer } from "@/components/client/PostViewer";
import { Media } from "@/components/Media";
import { cn } from "@/lib/utils";
import type { CommentsApi } from "@/components/comments/Pins";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { errorText, timeAgo } from "@/components/comments/Pins";
import { postTypeLabel } from "@/components/Media";
import { saveLocale, useL, useLocale, type Locale } from "@/lib/i18n";

type Filter = "all" | "pending" | "approved" | "rejected" | "posted";
type Group = "posts" | "reels" | "stories";
const GROUPS: { id: Group; label: string; fr: string; empty: string }[] = [
  {
    id: "posts",
    label: "Posts",
    fr: "Publications",
    empty: "Aucune publication ici pour l’instant.",
  },
  { id: "reels", label: "Reels", fr: "Reels", empty: "Aucun reel ici pour l’instant." },
  { id: "stories", label: "Stories", fr: "Stories", empty: "Aucune story ici pour l’instant." },
];
const inGroup = (p: Post, g: Group) =>
  g === "posts"
    ? p.post_type === "post" || p.post_type === "carousel"
    : g === "reels"
      ? p.post_type === "reel"
      : p.post_type === "story";

const FILTERS: { id: Filter; label: string; fr: string }[] = [
  { id: "all", label: "All", fr: "Tout" },
  { id: "pending", label: "Pending", fr: "En attente" },
  { id: "approved", label: "Approved", fr: "Validé" },
  { id: "rejected", label: "Changes", fr: "Modifications" },
  { id: "posted", label: "Posted", fr: "Publié" },
];

const QUICK_CHIPS: { en: string; fr: string }[] = [
  { en: "Adjust crop", fr: "Ajuster le cadrage" },
  { en: "Update copy", fr: "Revoir le texte" },
  { en: "Ready to publish", fr: "Prêt à publier" },
  { en: "Loved it", fr: "J’adore" },
];

/**
 * EN/FR switch for the client room (no account, no settings). Shows both
 * languages, the current one in ink; a tap saves the other and reloads.
 */
export function LangSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const other: Locale = locale === "fr" ? "en" : "fr";
  return (
    <button
      type="button"
      lang={other}
      onClick={() => saveLocale(other, { reload: true })}
      aria-label={other === "fr" ? "Afficher en français" : "View in English"}
      title={other === "fr" ? "Afficher en français" : "View in English"}
      className={cn(
        "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-full border border-[#E4E2DD] bg-white px-3 text-[12px] font-semibold text-slate transition-colors hover:text-ink",
        className,
      )}
    >
      <span lang="en" className={cn(locale === "en" && "text-ink")}>
        EN
      </span>
      <span aria-hidden className="text-mist">
        /
      </span>
      <span lang="fr" className={cn(locale === "fr" && "text-ink")}>
        FR
      </span>
    </button>
  );
}

import type { RoomInfo } from "@/lib/client.functions";
interface Props {
  company: Company;
  posts: Post[];
  highlights: Highlight[];
  snapshot?: ClientSnapshot | null;
  onDecide: (post: Post, status: "approved" | "rejected", comment: string) => Promise<void>;
  onLogout: () => void;
  commentsApi?: CommentsApi;
  room?: RoomInfo | null;
  /** Rendered inside a page (homepage demo): fill the parent instead of the viewport. */
  embedded?: boolean;
  /** Switch platform from outside; `n` changes on every request. */
  platformHint?: { platform: Platform; n: number } | null;
}

function formatCount(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

export function ApprovalRoom({
  company,
  posts,
  highlights,
  snapshot,
  onDecide,
  onLogout,
  commentsApi,
  room,
  embedded = false,
  platformHint = null,
}: Props) {
  const L = useL();
  const locale = useLocale();
  const [platform, setPlatform] = useState<Platform>(platformHint?.platform ?? "instagram");
  const [filter, setFilter] = useState<Filter>("all");
  const [group, setGroup] = useState<Group>("posts");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (platformHint) {
      setPlatform(platformHint.platform);
      setSelectedId(null);
    }
  }, [platformHint]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobilePane, setMobilePane] = useState<"phone" | "review">("phone");
  const [detailOpen, setDetailOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0, posted: 0 };
    for (const p of posts) c[p.status] += 1;
    return c;
  }, [posts]);

  const platformCounts = useMemo(() => {
    const m = new Map<Platform, number>();
    for (const p of posts) m.set(p.platform, (m.get(p.platform) ?? 0) + 1);
    return m;
  }, [posts]);

  const platformPosts = useMemo(
    () => posts.filter((p) => p.platform === platform),
    [posts, platform],
  );

  const filtered = useMemo(
    () =>
      platformPosts.filter((p) => inGroup(p, group) && (filter === "all" || p.status === filter)),
    [platformPosts, filter, group],
  );

  const effectiveSelected = useMemo(() => {
    if (selectedId) {
      const found = posts.find((p) => p.id === selectedId);
      if (found && found.platform === platform) return found;
    }
    return filtered[0] ?? platformPosts[0] ?? null;
  }, [selectedId, posts, platform, filtered, platformPosts]);

  const selected = effectiveSelected;
  const selectedIndex = selected ? filtered.findIndex((p) => p.id === selected.id) : -1;

  useEffect(() => {
    setNote(selected?.client_comment ?? "");
  }, [selected?.id, selected?.client_comment]);

  // Default to the first platform that actually has content.
  useEffect(() => {
    if (platformCounts.size > 0 && !platformCounts.has(platform)) {
      setPlatform(([...platformCounts.keys()][0] as Platform) ?? "instagram");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const postedItems = useMemo(
    () =>
      posts
        .filter((p) => p.status === "posted")
        .sort((a, b) => (b.posted_at ?? "").localeCompare(a.posted_at ?? "")),
    [posts],
  );

  const seenKey = `smim-room-seen-${company.id}`;
  const [seenIds, setSeenIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(seenKey);
      setSeenIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setSeenIds([]);
    }
  }, [seenKey]);

  // Close the activity popover on outside click / Escape.
  useEffect(() => {
    if (!bellOpen) return;
    const onDown = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBellOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [bellOpen]);

  const unseenPosted = useMemo(
    () => postedItems.filter((p) => !seenIds.includes(p.id)),
    [postedItems, seenIds],
  );

  function markAllRead() {
    const ids = Array.from(new Set([...seenIds, ...postedItems.map((p) => p.id)]));
    setSeenIds(ids);
    try {
      localStorage.setItem(seenKey, JSON.stringify(ids));
    } catch {
      /* storage unavailable - badge returns next visit */
    }
    setBellOpen(false);
    toast.success(L("All activity marked as read", "Toute l’activité est marquée comme lue"));
  }

  function step(dir: -1 | 1) {
    if (selectedIndex < 0) return;
    const next = selectedIndex + dir;
    if (next < 0 || next >= filtered.length) return;
    setSelectedId(filtered[next].id);
  }

  // Keyboard controls for the desktop viewer.
  useEffect(() => {
    if (!detailOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetailOpen(false);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailOpen, selectedIndex, filtered]);

  async function decide(status: "approved" | "rejected") {
    if (!selected) return;
    if (status === "rejected" && !note.trim()) {
      toast.error(
        L("Add a note to request changes", "Ajoutez une note pour demander des modifications"),
      );
      return;
    }
    setBusy(true);
    const tid = toast.loading(
      status === "approved"
        ? L("Approving…", "Validation…")
        : L("Sending changes…", "Envoi de vos retours…"),
    );
    try {
      await onDecide(selected, status, note);
      toast.success(
        status === "approved"
          ? L("Approved", "Validé")
          : L("Changes requested", "Modifications demandées"),
        {
          id: tid,
          duration: 3500,
        },
      );
      setDetailOpen(false);
    } catch (err) {
      toast.error(errorText((err as Error).message, locale), { id: tid });
    } finally {
      setBusy(false);
    }
  }

  const reviewed = counts.approved + counts.rejected + counts.posted;
  const total = posts.length || 1;
  const platformLabel = PLATFORMS.find((p) => p.id === platform)?.label ?? platform;
  const platformPending = platformPosts.filter((p) => p.status === "pending").length;
  const logo = company.profile_pic_url;

  const phone = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div
        role="group"
        aria-label={L("Platform", "Plateforme")}
        className="flex max-w-full gap-1.5 overflow-x-auto rounded-full bg-white/85 p-1 shadow-[0_8px_24px_-14px_rgba(34,34,34,0.4)] backdrop-blur-sm [scrollbar-width:none]"
      >
        {PLATFORMS.map((p) => {
          const n = platformCounts.get(p.id) ?? 0;
          const active = platform === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              aria-label={L(
                `${p.label}, ${n} posts`,
                n > 1 ? `${p.label}, ${n} publications` : `${p.label}, ${n} publication`,
              )}
              title={p.label}
              onClick={() => {
                setPlatform(p.id);
                setSelectedId(null);
              }}
              className={cn(
                "flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors duration-200",
                active ? "bg-ink text-white" : "text-ink-2 hover:bg-canvas",
                n === 0 && !active && "opacity-50",
              )}
            >
              <span
                className={cn("grid h-6 w-6 place-items-center rounded-full", active && "bg-white")}
              >
                <PlatformIcon platform={p.id} className="h-3.5 w-3.5" />
              </span>
              <span className={cn("hidden", !embedded && "2xl:inline")}>{p.label}</span>
              <span className={cn("tabular-nums", active ? "text-white/70" : "text-slate")}>
                {n}
              </span>
            </button>
          );
        })}
      </div>
      <div
        key={platform}
        className="animate-device-in mx-auto w-full"
        style={{
          maxWidth:
            "min(calc(100vw - 28px), 360px, calc((var(--room-h, 100dvh) - 330px) * 0.4615 + 24px))",
        }}
      >
        <PhonePreview
          platform={platform}
          company={company}
          posts={platformPosts}
          highlights={highlights}
          onTap={(p) => {
            setSelectedId(p.id);
            setDetailOpen(true);
          }}
          frameClassName="max-w-none"
        />
      </div>
      <p className="rounded-full bg-white/80 px-3 py-1 text-[12px] font-medium text-ink-2 backdrop-blur-sm">
        {L("Tap any post to review it", "Touchez une publication pour la relire")}
      </p>
    </div>
  );

  const st = selected ? (ROOM_STATUS[selected.status] ?? ROOM_STATUS.pending) : null;

  return (
    <div
      className={cn(
        "twino flex flex-col bg-[#FBFAF8] text-ink",
        // Desktop: the page scrolls and the phone sticks; phone: a fixed two-tab screen.
        embedded
          ? "h-full overflow-hidden"
          : "h-[100dvh] overflow-hidden lg:h-auto lg:min-h-[100dvh] lg:overflow-visible",
      )}
      // Embedded: size the phone from this frame's height, not the browser window's.
      style={
        embedded
          ? ({ containerType: "size", "--room-h": "calc(100cqh + 70px)" } as React.CSSProperties)
          : undefined
      }
    >
      {/* ---------- Header ---------- */}
      <header
        className={cn(
          "h-16 shrink-0 border-b border-[#ECEBE7] bg-white",
          // No z-index in the homepage demo: as a flex item it would paint over the site's navbar menus.
          !embedded && "z-40 lg:sticky lg:top-0",
        )}
      >
        <div className="mx-auto flex h-full max-w-[1560px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-[12px] font-bold uppercase text-white ring-2 ring-coral/40 ring-offset-2">
              {logo ? (
                <img src={logo} alt="" className="h-full w-full object-cover" />
              ) : (
                company.name.slice(0, 2)
              )}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-semibold text-ink">{company.name}</p>
              <p className="truncate text-[12px] text-slate">
                {L("Approval room", "Espace de validation")}
                {room?.agency && (
                  <>
                    {" "}
                    · {L("by", "par")} {room.agency.name}
                  </>
                )}
                {room?.badge && (
                  <>
                    {" · "}
                    <a
                      href="/?ref=room"
                      target="_blank"
                      rel="noopener"
                      className="font-medium text-ink-2 underline decoration-mist underline-offset-2 hover:text-ink"
                    >
                      {L("Reviewed with Twino", "Validé avec Twino")}
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* review progress */}
          <div className="hidden min-w-0 flex-1 items-center justify-center md:flex">
            <div className="w-full max-w-[420px]">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-semibold text-ink">
                  {L(
                    `${reviewed} of ${posts.length} reviewed`,
                    `${reviewed} sur ${posts.length} ${reviewed > 1 ? "relues" : "relue"}`,
                  )}
                </span>
                <span className="text-slate">
                  {counts.pending > 0
                    ? L(
                        `${counts.pending} waiting for you`,
                        `${counts.pending} en attente de votre avis`,
                      )
                    : L("All caught up", "Tout est à jour")}
                </span>
              </div>
              <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-canvas">
                {(
                  [
                    ["posted", counts.posted],
                    ["approved", counts.approved],
                    ["rejected", counts.rejected],
                  ] as const
                ).map(([k, n]) =>
                  n > 0 ? (
                    <span
                      key={k}
                      title={`${n} ${L(ROOM_STATUS[k].label, ROOM_STATUS[k].fr).toLowerCase()}`}
                      className={cn("h-full transition-[width] duration-700", ROOM_STATUS[k].bar)}
                      style={{ width: `${(n / total) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {snapshot && snapshot.followers != null && (
              <span className="hidden items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-[12px] text-ink-2 xl:inline-flex">
                <Users className="h-3.5 w-3.5" />
                <strong className="font-semibold text-ink">
                  {formatCount(snapshot.followers)}
                </strong>{" "}
                {L("followers", "abonnés")}
              </span>
            )}
            {!embedded && <LangSwitch />}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                aria-label={L("Activity", "Activité")}
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
                className="relative grid h-10 w-10 place-items-center rounded-full border border-[#E4E2DD] bg-white text-ink-2 transition-colors hover:text-ink"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unseenPosted.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral-strong px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unseenPosted.length}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="tw-menu absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-[20px] border border-[#E4E2DC] bg-white shadow-[0_24px_48px_-20px_rgba(34,34,34,0.35)]">
                  <div className="flex items-center justify-between gap-2 border-b border-[#F0EFEB] px-4 py-3">
                    <span className="text-[14px] font-semibold text-ink">
                      {L("What went live", "Ce qui a été publié")}
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={unseenPosted.length === 0}
                      className="text-[12px] font-semibold text-coral-text hover:underline disabled:opacity-40"
                    >
                      {L("Mark all read", "Tout marquer comme lu")}
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
                    {postedItems.length === 0 ? (
                      <p className="px-4 py-8 text-center text-[13px] text-slate">
                        {L("Nothing published yet.", "Rien n’a encore été publié.")}
                      </p>
                    ) : (
                      postedItems.map((p) => (
                        <a
                          key={p.id}
                          href={p.post_url ?? undefined}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 rounded-[12px] p-2 transition-colors hover:bg-canvas"
                        >
                          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-canvas">
                            <Media post={p} className="h-full w-full object-cover" />
                            {!seenIds.includes(p.id) && (
                              <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-coral ring-2 ring-white" />
                            )}
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block truncate text-[13px] font-medium text-ink">
                              {p.caption
                                ? p.caption.slice(0, 48)
                                : L(`A ${p.post_type} went live`, "Nouvelle publication en ligne")}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate">
                              {p.posted_at ? timeAgo(p.posted_at, locale) : ""} ·{" "}
                              {PLATFORMS.find((x) => x.id === p.platform)?.label}
                            </span>
                          </span>
                        </a>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-mist"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{L("Sign out", "Se déconnecter")}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ---------- Mobile segmented switcher ---------- */}
      <div className="flex h-14 shrink-0 items-center border-b border-[#ECEBE7] bg-white px-3.5 lg:hidden">
        <div className="mx-auto grid w-full max-w-sm grid-cols-2 rounded-full bg-[#EDEBE6] p-1">
          {(["phone", "review"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={mobilePane === id}
              onClick={() => setMobilePane(id)}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors",
                mobilePane === id
                  ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                  : "text-ink-2",
              )}
            >
              {id === "phone"
                ? L("Feed preview", "Aperçu du feed")
                : `${L("Review", "Relire")}${platformPending ? ` · ${platformPending}` : ""}`}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- Workspace ---------- */}
      <main
        className={cn(
          "mx-auto flex min-h-0 w-full max-w-[1560px] flex-1 flex-col overflow-hidden lg:flex-row lg:gap-5 lg:p-5",
          !embedded && "lg:items-start lg:overflow-visible",
        )}
      >
        {/* Left: the phone in the coral room */}
        <section
          className={cn(
            "relative min-h-0 w-full flex-1 shrink-0 items-center justify-center overflow-hidden bg-[#FFE3D8] px-3 py-3 lg:flex lg:w-[42%] lg:flex-none lg:rounded-[28px]",
            // Header (64px) + gap (20px) above, 20px below: the phone stays in view while the review scrolls.
            !embedded && "lg:sticky lg:top-[84px] lg:h-[calc(100dvh-104px)]",
            mobilePane === "phone" ? "flex" : "hidden",
          )}
        >
          <div className="relative h-full w-full">{phone}</div>
        </section>

        {/* Right: review */}
        <section
          className={cn(
            "min-h-0 w-full flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:w-[58%] lg:px-1 lg:py-0",
            !embedded && "lg:overflow-visible lg:pb-5",
            mobilePane === "review" ? "block" : "hidden lg:block",
          )}
        >
          {/* Title + filters */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2.5 font-display text-[1.8rem] leading-tight tracking-[-0.03em] text-ink">
                <PlatformIcon platform={platform} className="h-6 w-6" />
                {L("Review", "Relire")} {platformLabel}
              </h1>
              <p className="mt-0.5 text-[14px] text-slate">
                {platformPending > 0
                  ? L(
                      `${platformPending} post${platformPending > 1 ? "s" : ""} waiting for your yes`,
                      platformPending > 1
                        ? `${platformPending} publications attendent votre accord`
                        : "1 publication attend votre accord",
                    )
                  : L("Nothing waiting here. Nice work.", "Rien en attente ici. Merci !")}
              </p>
            </div>
            <div
              role="group"
              aria-label={L("Show", "Afficher")}
              className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-[#EDEBE6] p-1 [scrollbar-width:none]"
            >
              {FILTERS.map((f) => {
                const n =
                  f.id === "all"
                    ? platformPosts.length
                    : platformPosts.filter((p) => p.status === f.id).length;
                const on = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow]",
                      on
                        ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                        : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {f.id !== "all" && (
                      <span className={cn("h-2 w-2 rounded-full", ROOM_STATUS[f.id]?.bar)} />
                    )}
                    {f.id === "pending" ? L("Waiting", "En attente") : L(f.label, f.fr)}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[11px] tabular-nums",
                        on ? "bg-coral-soft text-coral-text" : "bg-black/5",
                      )}
                    >
                      {n}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {platformPending === 0 && platformPosts.length > 0 && filter === "all" && (
            <div className="flex items-center gap-3 rounded-[20px] bg-success-soft px-4 py-3 text-[14px] text-success-ink">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-success-ink text-white">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              {L(
                `You’ve reviewed every ${platformLabel} post. Your studio has been notified.`,
                `Vous avez relu toutes les publications ${platformLabel}. Votre agence a été prévenue.`,
              )}
            </div>
          )}

          {/* Posts grid */}
          <div
            key={`grid-${platform}-${filter}-${group}`}
            className="animate-platform-in rounded-[24px] border border-[#ECEBE7] bg-white p-4 sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label={L("Format", "Format")}
                className="inline-flex gap-1 rounded-full bg-[#EDEBE6] p-1"
              >
                {GROUPS.map((g) => {
                  const n = platformPosts.filter((p) => inGroup(p, g.id)).length;
                  const on = group === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setGroup(g.id)}
                      className={cn(
                        "inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-[background-color,color,box-shadow]",
                        on
                          ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                          : "text-ink-2 hover:text-ink",
                      )}
                    >
                      {L(g.label, g.fr)}
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[12px] tabular-nums",
                          on ? "bg-coral-soft text-coral-text" : "text-slate",
                        )}
                      >
                        {n}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[13px] text-slate">
                {L("Tap a post to review it", "Touchez une publication pour la relire")}
              </p>
            </div>
            {filtered.length === 0 ? (
              <p className="py-12 text-center text-[14px] text-slate">
                {L(
                  `No ${group} here yet.`,
                  GROUPS.find((g) => g.id === group)?.empty ?? "Rien ici pour l’instant.",
                )}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {filtered.map((p, i) => {
                  const ps = ROOM_STATUS[p.status] ?? ROOM_STATUS.pending!;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setDetailOpen(true);
                      }}
                      aria-label={L(`Post ${i + 1}, ${ps.label}`, `Publication ${i + 1}, ${ps.fr}`)}
                      className={cn(
                        "group relative aspect-square overflow-hidden rounded-[18px] ring-2 ring-offset-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-18px_rgba(34,34,34,0.55)]",
                        ps.ring,
                      )}
                    >
                      <Media
                        post={p}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[12px] font-semibold capitalize text-ink">
                        {postTypeLabel(p.post_type, locale)}
                      </span>
                      <span
                        className={cn(
                          "absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                          ps.chip,
                        )}
                      >
                        {L(ps.label, ps.fr)}
                      </span>
                      {p.status === "pending" && (
                        <span className="absolute inset-x-2.5 bottom-2.5 hidden h-9 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white group-hover:flex">
                          {L("Review", "Relire")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ---------- Desktop post viewer (modal) ---------- */}
      {detailOpen && selected && (
        <PostViewer
          commentsApi={commentsApi}
          company={company}
          post={selected}
          index={selectedIndex}
          total={filtered.length}
          note={note}
          onNoteChange={setNote}
          busy={busy}
          onApprove={() => decide("approved")}
          onReject={() => decide("rejected")}
          onClose={() => setDetailOpen(false)}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
      )}

      {/* ---------- Mobile bottom sheet ---------- */}
      {detailOpen && selected && st && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setDetailOpen(false)}>
          <div className="tw-modal-backdrop absolute inset-0 bg-ink/45 backdrop-blur-[3px]" />
          <div
            className="tw-modal absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[28px] bg-white shadow-[0_-12px_40px_-8px_rgba(34,34,34,0.25)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 pb-3 pt-2.5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-mist" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="font-semibold text-ink">
                    {L("Post", "Publication")} {Math.max(1, selectedIndex + 1)}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                      st.chip,
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", st.bar)} />
                    {L(st.label, st.fr)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-2"
                  aria-label={L("Close", "Fermer")}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 pb-4">
              {/* the post at its real format: square, portrait or vertical */}
              <div className="grid place-items-center overflow-hidden rounded-[18px] bg-[#111]">
                <Media
                  post={selected}
                  controls
                  className="block max-h-[52dvh] w-auto max-w-full object-contain"
                />
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[12px] capitalize text-slate">
                  <PlatformIcon platform={selected.platform} className="h-3.5 w-3.5" />
                  {postTypeLabel(selected.post_type, locale)}
                </p>
                <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-line text-[14px] leading-relaxed text-ink">
                  {selected.caption || (
                    <span className="text-slate">{L("No caption", "Sans légende")}</span>
                  )}
                </p>
              </div>

              {selected.status !== "posted" && (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
                    {QUICK_CHIPS.map(({ en, fr }) => L(en, fr)).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNote((n) => (n ? `${n}, ${c}` : c))}
                        className="h-8 shrink-0 rounded-full border border-[#E4E2DD] px-3 text-[12px] font-medium text-ink-2"
                      >
                        + {c}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    aria-label={L("Note for your studio", "Note pour votre agence")}
                    placeholder={L(
                      "Optional for approval, needed to ask for changes",
                      "Facultatif pour valider, obligatoire pour demander des modifications",
                    )}
                    className="w-full resize-none rounded-[16px] border border-mist bg-[#FAFAF8] px-3.5 py-3 text-[15px] text-ink outline-none placeholder:text-slate focus:border-ink focus:bg-white"
                  />
                </>
              )}
            </div>

            {selected.status !== "posted" ? (
              <div className="flex shrink-0 items-center gap-2 border-t border-[#F0EFEB] bg-[#FCFCFB] p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("rejected")}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F0EEEA] text-[14px] font-semibold text-ink disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> {L("Changes", "Modifications")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("approved")}
                  className="inline-flex h-12 flex-[1.4] items-center justify-center gap-1.5 rounded-full bg-success-ink text-[15px] font-semibold text-white disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={3} /> {L("Approve", "Valider")}
                </button>
              </div>
            ) : (
              <div className="shrink-0 border-t border-[#F0EFEB] bg-[#FCFCFB] p-4">
                {selected.post_url ? (
                  <a
                    href={selected.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[#2349A3] text-[14px] font-semibold text-white"
                  >
                    <ExternalLink className="h-4 w-4" />{" "}
                    {L("Open the live post", "Voir la publication en ligne")}
                  </a>
                ) : (
                  <p className="text-center text-[13px] text-slate">
                    {L("This post is live on", "Cette publication est en ligne sur")}{" "}
                    {selected.platform}.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const ROOM_STATUS: Record<
  string,
  { label: string; fr: string; chip: string; bar: string; ring: string }
> = {
  pending: {
    label: "Waiting",
    fr: "En attente",
    chip: "bg-pending-soft text-pending-ink",
    bar: "bg-pending",
    ring: "ring-pending/60",
  },
  approved: {
    label: "Approved",
    fr: "Validé",
    chip: "bg-success-soft text-success-ink",
    bar: "bg-success",
    ring: "ring-success/70",
  },
  rejected: {
    label: "Changes",
    fr: "Modifications",
    chip: "bg-danger-soft text-danger-ink",
    bar: "bg-[#D9435F]",
    ring: "ring-[#D9435F]/60",
  },
  posted: {
    label: "Posted",
    fr: "Publié",
    chip: "bg-[#EAF0FC] text-[#2349A3]",
    bar: "bg-[#3567D6]",
    ring: "ring-[#3567D6]/60",
  },
};
