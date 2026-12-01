import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  BadgeCheck,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Lock,
  LogOut,
  Maximize2,
  Pencil,
  Send,
  Users,
  X,
} from "lucide-react";
import type { Company, Highlight, Platform, Post } from "@/lib/types";
import type { ClientSnapshot } from "@/lib/client.functions";
import { PLATFORMS } from "@/lib/types";
import { PhonePreview } from "@/components/PhonePreview";
import { PostViewer } from "@/components/client/PostViewer";
import { Media } from "@/components/Media";
import { cn } from "@/lib/utils";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { artUrl } from "@/components/twino/art";
import { formatPostedAt, postedAgo } from "@/lib/posted";

type Filter = "all" | "pending" | "approved" | "rejected" | "posted";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Changes" },
  { id: "posted", label: "Posted" },
];

const STATUS: Record<string, { label: string; pill: string }> = {
  pending: {
    label: "Pending",
    pill: "bg-amber-50 text-amber-700 border-amber-200",
  },
  approved: {
    label: "Approved",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  rejected: {
    label: "Changes",
    pill: "bg-rose-50 text-rose-700 border-rose-200",
  },
  posted: { label: "Posted", pill: "bg-sky-50 text-sky-700 border-sky-200" },
};

const QUICK_CHIPS = ["Adjust crop", "Update copy", "Ready to publish", "Loved it"];

interface Props {
  company: Company;
  posts: Post[];
  highlights: Highlight[];
  snapshot?: ClientSnapshot | null;
  onDecide: (post: Post, status: "approved" | "rejected", comment: string) => Promise<void>;
  onLogout: () => void;
}

function formatCount(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

export function ApprovalRoom({ company, posts, highlights, snapshot, onDecide, onLogout }: Props) {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
    () => (filter === "all" ? platformPosts : platformPosts.filter((p) => p.status === filter)),
    [platformPosts, filter],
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
    toast.success("All activity marked as read");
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
      toast.error("Add a note to request changes");
      return;
    }
    setBusy(true);
    const tid = toast.loading(status === "approved" ? "Approving…" : "Sending changes…");
    try {
      await onDecide(selected, status, note);
      toast.success(status === "approved" ? "Approved" : "Changes requested", {
        id: tid,
        duration: 3500,
      });
      setDetailOpen(false);
    } catch (err) {
      toast.error((err as Error).message, { id: tid });
    } finally {
      setBusy(false);
    }
  }

  const reviewed = counts.approved + counts.rejected + counts.posted;
  const total = posts.length || 1;
  const platformLabel = PLATFORMS.find((p) => p.id === platform)?.label ?? platform;
  const platformPending = platformPosts.filter((p) => p.status === "pending").length;
  const logo = company.profile_pic_url;
  const roomBg = artUrl("hero-bg");

  const phone = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3">
      <div
        role="group"
        aria-label="Platform"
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
              aria-label={`${p.label}, ${n} posts`}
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
              <span className={cn("grid h-6 w-6 place-items-center rounded-full", active && "bg-white")}>
                <PlatformIcon platform={p.id} className="h-3.5 w-3.5" />
              </span>
              <span className="hidden 2xl:inline">{p.label}</span>
              <span className={cn("tabular-nums", active ? "text-white/70" : "text-slate")}>{n}</span>
            </button>
          );
        })}
      </div>
      <div
        key={platform}
        className="animate-device-in mx-auto w-full"
        style={{
          maxWidth: "min(calc(100vw - 28px), 360px, calc((100dvh - 330px) * 0.4615 + 24px))",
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
        Tap any post to review it
      </p>
    </div>
  );

  const st = selected ? (ROOM_STATUS[selected.status] ?? ROOM_STATUS.pending) : null;

  return (
    <div className="twino flex h-[100dvh] flex-col overflow-hidden bg-[#FBFAF8] text-ink">
      {/* ---------- Header ---------- */}
      <header className="z-40 h-16 shrink-0 border-b border-[#ECEBE7] bg-white">
        <div className="mx-auto flex h-full max-w-[1560px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-[12px] font-bold uppercase text-white ring-2 ring-coral/40 ring-offset-2">
              {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : company.name.slice(0, 2)}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-semibold text-ink">{company.name}</p>
              <p className="text-[12px] text-slate">Approval room</p>
            </div>
          </div>

          {/* review progress */}
          <div className="hidden min-w-0 flex-1 items-center justify-center md:flex">
            <div className="w-full max-w-[420px]">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-semibold text-ink">
                  {reviewed} of {posts.length} reviewed
                </span>
                <span className="text-slate">
                  {counts.pending > 0 ? `${counts.pending} waiting for you` : "All caught up"}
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
                      title={`${n} ${ROOM_STATUS[k].label.toLowerCase()}`}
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
                <strong className="font-semibold text-ink">{formatCount(snapshot.followers)}</strong>{" "}
                followers
              </span>
            )}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                aria-label="Activity"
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
                    <span className="text-[14px] font-semibold text-ink">What went live</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={unseenPosted.length === 0}
                      className="text-[12px] font-semibold text-coral-text hover:underline disabled:opacity-40"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
                    {postedItems.length === 0 ? (
                      <p className="px-4 py-8 text-center text-[13px] text-slate">Nothing published yet.</p>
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
                              {p.caption ? p.caption.slice(0, 48) : `A ${p.post_type} went live`}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate">
                              {p.posted_at ? postedAgo(p.posted_at) : ""} ·{" "}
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
              <span className="hidden sm:inline">Sign out</span>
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
                mobilePane === id ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]" : "text-ink-2",
              )}
            >
              {id === "phone" ? "Feed preview" : `Review${platformPending ? ` · ${platformPending}` : ""}`}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- Workspace ---------- */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1560px] flex-1 flex-col overflow-hidden lg:flex-row lg:gap-5 lg:p-5">
        {/* Left: the phone in the coral room */}
        <section
          className={cn(
            "relative min-h-0 w-full flex-1 shrink-0 items-center justify-center overflow-hidden bg-[#FFE3D8] px-3 py-3 lg:flex lg:w-[42%] lg:flex-none lg:rounded-[28px]",
            mobilePane === "phone" ? "flex" : "hidden",
          )}
        >
          {roomBg && (
            <img
              src={roomBg}
              alt=""
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_60%] opacity-90"
            />
          )}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-white/25" />
          <div className="relative h-full w-full">{phone}</div>
        </section>

        {/* Right: review */}
        <section
          className={cn(
            "min-h-0 w-full flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:w-[58%] lg:px-1 lg:py-0",
            mobilePane === "review" ? "block" : "hidden lg:block",
          )}
        >
          {/* Title + filters */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2.5 font-display text-[1.8rem] leading-tight tracking-[-0.03em] text-ink">
                <PlatformIcon platform={platform} className="h-6 w-6" />
                Review {platformLabel}
              </h1>
              <p className="mt-0.5 text-[14px] text-slate">
                {platformPending > 0
                  ? `${platformPending} post${platformPending > 1 ? "s" : ""} waiting for your yes`
                  : "Nothing waiting here. Nice work."}
              </p>
            </div>
            <div role="group" aria-label="Show" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-[#EDEBE6] p-1 [scrollbar-width:none]">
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
                      on ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {f.id !== "all" && <span className={cn("h-2 w-2 rounded-full", ROOM_STATUS[f.id]?.bar)} />}
                    {f.id === "pending" ? "Waiting" : f.label}
                    <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", on ? "bg-coral-soft text-coral-text" : "bg-black/5")}>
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
              You&rsquo;ve reviewed every {platformLabel} post. Your studio has been notified.
            </div>
          )}

          {/* Review card */}
          {selected && st ? (
            <div
              key={`studio-${platform}-${selected.id}`}
              className="animate-platform-in overflow-hidden rounded-[24px] border border-[#ECEBE7] bg-white"
            >
              <div className="flex items-center justify-between gap-2 px-5 pb-0 pt-4">
                <div className="flex items-center gap-2 text-[13px] text-slate">
                  <span className="font-semibold text-ink">
                    Post {Math.max(1, selectedIndex + 1)} of {Math.max(1, filtered.length)}
                  </span>
                  <span aria-hidden>·</span>
                  <span className="capitalize">{selected.post_type}</span>
                  <span className={cn("ml-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", st.chip)}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", st.bar)} />
                    {st.label}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    disabled={selectedIndex <= 0}
                    className="grid h-9 w-9 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                    aria-label="Previous post"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    disabled={selectedIndex >= filtered.length - 1}
                    className="grid h-9 w-9 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                    aria-label="Next post"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 p-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
                <button
                  type="button"
                  onClick={() => setDetailOpen(true)}
                  className="group relative mx-auto aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-[20px] bg-canvas xl:max-w-none"
                  aria-label="Open the post full size"
                >
                  <Media post={selected} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-ink opacity-0 shadow-[var(--shadow-card)] transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" /> View full size
                  </span>
                </button>

                <div className="flex min-w-0 flex-col gap-4">
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium text-ink-2">Caption</p>
                    <p className="max-h-44 overflow-y-auto whitespace-pre-line rounded-[16px] bg-canvas p-3.5 text-[14px] leading-relaxed text-ink">
                      {selected.caption || <span className="text-slate">No caption</span>}
                    </p>
                  </div>

                  {selected.scheduled_at && (
                    <p className="flex items-center gap-2 rounded-[14px] bg-[#EAF0FC] px-3.5 py-2.5 text-[13px] text-[#2349A3]">
                      <Clock className="h-4 w-4" /> Planned for {formatPostedAt(selected.scheduled_at)}
                    </p>
                  )}

                  {selected.status === "posted" ? (
                    <div className="rounded-[18px] bg-[#EAF0FC] p-4">
                      <p className="flex items-center gap-2 text-[15px] font-semibold text-[#2349A3]">
                        <BadgeCheck className="h-5 w-5" /> This post is live
                      </p>
                      {selected.posted_at && (
                        <p className="mt-1 text-[13px] text-[#2349A3]/80">
                          {formatPostedAt(selected.posted_at)} · {postedAgo(selected.posted_at)}
                        </p>
                      )}
                      {selected.post_url && (
                        <a
                          href={selected.post_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2349A3] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1b3a85]"
                        >
                          <ExternalLink className="h-4 w-4" /> Open the live post
                        </a>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="client-note" className="mb-1.5 block text-[13px] font-medium text-ink-2">
                        Note for your studio
                      </label>
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {QUICK_CHIPS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNote((n) => (n ? `${n}, ${c}` : c))}
                            className="h-8 rounded-full border border-[#E4E2DD] px-3 text-[12px] font-medium text-ink-2 transition-colors hover:border-coral hover:bg-coral-soft hover:text-coral-text"
                          >
                            + {c}
                          </button>
                        ))}
                      </div>
                      <textarea
                        id="client-note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={3}
                        placeholder="Optional for approval, needed to ask for changes"
                        className="w-full resize-none rounded-[16px] border border-mist bg-[#FAFAF8] px-3.5 py-3 text-[14px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]"
                      />
                    </div>
                  )}

                  {selected.status !== "posted" && (
                    <div className="mt-auto flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide("approved")}
                        className="group inline-flex h-14 min-w-[160px] flex-1 items-center justify-between gap-3 rounded-full bg-success-ink pl-6 pr-1.5 text-[16px] font-semibold text-white shadow-[0_14px_28px_-14px_rgba(17,104,63,0.8)] transition-[background-color,transform] hover:bg-[#0c5432] active:scale-[0.98] disabled:opacity-50"
                      >
                        {selected.status === "approved" ? "Approved" : "Approve"}
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-success-ink transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
                          <Check className="h-5 w-5" strokeWidth={3} />
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide("rejected")}
                        title={!note.trim() ? "Add a note first" : undefined}
                        className="inline-flex h-14 min-w-[160px] flex-1 items-center justify-center gap-2 rounded-full bg-[#F0EEEA] px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-danger-soft hover:text-danger-ink disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" /> Ask for changes
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[12px] text-slate">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {selected.decided_at
                        ? `Last decision ${postedAgo(selected.decided_at)}`
                        : "Waiting for your review"}
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      <Lock className="h-3.5 w-3.5" /> Private to you and your studio
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-[24px] border border-[#ECEBE7] bg-white px-6 py-14 text-center">
              <p className="font-display text-xl text-ink">Nothing to review here</p>
              <p className="mt-1 text-[14px] text-slate">
                No {filter !== "all" ? (ROOM_STATUS[filter]?.label ?? filter).toLowerCase() : ""} {platformLabel} posts right now.
              </p>
            </div>
          )}

          {/* Queue */}
          <div
            key={`queue-${platform}-${filter}`}
            className="animate-platform-in rounded-[24px] border border-[#ECEBE7] bg-white p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[15px] font-semibold text-ink">
                {platformLabel} queue <span className="font-normal text-slate">({filtered.length})</span>
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-ink-2">
                {(["pending", "approved", "rejected", "posted"] as const).map((k) => (
                  <span key={k} className="inline-flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", ROOM_STATUS[k].bar)} /> {ROOM_STATUS[k].label}
                  </span>
                ))}
              </div>
            </div>
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-slate">No posts in this filter.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 xl:grid-cols-8">
                {filtered.map((p, i) => {
                  const ps = ROOM_STATUS[p.status] ?? ROOM_STATUS.pending;
                  const on = selected?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      onDoubleClick={() => {
                        setSelectedId(p.id);
                        setDetailOpen(true);
                      }}
                      aria-label={`Post ${i + 1}, ${ps.label}`}
                      aria-pressed={on}
                      className={cn(
                        "group relative aspect-square overflow-hidden rounded-[14px] transition-[box-shadow,transform] duration-200",
                        on ? "ring-[3px] ring-ink ring-offset-2" : "hover:-translate-y-0.5",
                      )}
                    >
                      <Media post={p} className="h-full w-full object-cover" />
                      <span className="absolute left-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-white/95 px-1 text-[10px] font-bold text-ink">
                        {i + 1}
                      </span>
                      <span className={cn("absolute bottom-1.5 right-1.5 h-3 w-3 rounded-full ring-2 ring-white", ps.bar)} />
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
                  <span className="font-semibold text-ink">Post {Math.max(1, selectedIndex + 1)}</span>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", st.chip)}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", st.bar)} />
                    {st.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-2"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 pb-4">
              <div className="flex items-start gap-3">
                <span className="h-24 w-20 shrink-0 overflow-hidden rounded-[14px] bg-canvas">
                  <Media post={selected} className="h-full w-full object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[12px] capitalize text-slate">
                    <PlatformIcon platform={selected.platform} className="h-3.5 w-3.5" />
                    {selected.post_type}
                  </p>
                  <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-line text-[14px] leading-relaxed text-ink">
                    {selected.caption || <span className="text-slate">No caption</span>}
                  </p>
                </div>
              </div>

              {selected.status !== "posted" && (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
                    {QUICK_CHIPS.map((c) => (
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
                    aria-label="Note for your studio"
                    placeholder="Optional for approval, needed to ask for changes"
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
                  <Send className="h-4 w-4" /> Changes
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("approved")}
                  className="inline-flex h-12 flex-[1.4] items-center justify-center gap-1.5 rounded-full bg-success-ink text-[15px] font-semibold text-white disabled:opacity-50"
                >
                  <Check className="h-4 w-4" strokeWidth={3} /> Approve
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
                    <ExternalLink className="h-4 w-4" /> Open the live post
                  </a>
                ) : (
                  <p className="text-center text-[13px] text-slate">This post is live on {selected.platform}.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const ROOM_STATUS: Record<string, { label: string; chip: string; bar: string }> = {
  pending: { label: "Waiting", chip: "bg-pending-soft text-pending-ink", bar: "bg-pending" },
  approved: { label: "Approved", chip: "bg-success-soft text-success-ink", bar: "bg-success" },
  rejected: { label: "Changes", chip: "bg-danger-soft text-danger-ink", bar: "bg-[#D9435F]" },
  posted: { label: "Posted", chip: "bg-[#EAF0FC] text-[#2349A3]", bar: "bg-[#3567D6]" },
};
