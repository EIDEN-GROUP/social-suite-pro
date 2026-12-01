import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Check, ChevronLeft, ChevronRight, Lock, Pencil, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Company, Platform as AppPlatform, Post } from "@/lib/types";
import { PhonePreview } from "@/components/PhonePreview";
import { Media } from "@/components/Media";
import { artUrl } from "./art";
import { Container, PlatformIcon, imgUrl, type Platform, type Shot } from "./shared";
import { Toast, type ToastData } from "./toast";

/*
 * The homepage demo is the real Twino approval room: the same PhonePreview
 * the app renders, the same review card and queue, running on demo posts
 * that live only in this page's state.
 */

type Tab = Platform | "x";
type Format = "carousel" | "reel" | "story";
type Status = Post["status"];

const TABS: { id: Tab; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
];
const toApp = (t: Tab): AppPlatform => (t === "x" ? "twitter" : t);

const COMPANY = {
  id: "demo",
  slug: "atelier-nacre",
  name: "Atelier Nacre",
  accent_color: "#FF5A36",
  logo_url: null,
  bio: "Handmade eyewear from Casablanca.",
  username: "ateliernacre",
  profile_pic_url: imgUrl("atelier-portrait-sq") ?? null,
  followers: "12.4k",
  following: 210,
  link: "ateliernacre.ma",
  category: "Eyewear",
  cover_url: imgUrl("demo-cover-wide") ?? null,
} as Company;

const SHOTS: Shot[] = [
  "atelier-window",
  "atlas-table",
  "riad-pool",
  "atelier-rail",
  "surf-rider",
  "riad-arch",
  "atlas-tea",
  "surf-town",
  "riad-tree",
];
const CAPTIONS = [
  "Winter collection drop. Handmade frames, three new colours. #AtelierNacre",
  "Behind the bench: how one pair takes eight days.",
  "Sunlight, salt air and our new round frames.",
  "Every frame starts as a sketch. Swipe to see it come alive.",
  "Out on the coast this weekend. Where are you wearing yours?",
  "Our studio, in one quiet minute.",
  "Tea, light and the new Atlas line.",
  "Last call for the summer edition.",
  "Customer story: Salma's first pair.",
];
const TYPES: Post["post_type"][] = [
  "carousel",
  "post",
  "reel",
  "post",
  "story",
  "reel",
  "post",
  "carousel",
  "post",
];
const START: Status[] = [
  "pending",
  "approved",
  "pending",
  "posted",
  "pending",
  "rejected",
  "approved",
  "pending",
  "posted",
];

function seedPosts(): Post[] {
  const out: Post[] = [];
  (["instagram", "tiktok", "facebook", "linkedin", "twitter"] as AppPlatform[]).forEach((pf, k) => {
    SHOTS.forEach((shot, i) => {
      const status = START[(i + k) % START.length]!;
      out.push({
        id: `${pf}-${i}`,
        company_id: "demo",
        platform: pf,
        post_type: TYPES[i]!,
        media_url: imgUrl(`${shot}-sq`) ?? null,
        media_type: "image",
        extra_media:
          TYPES[i] === "carousel"
            ? [SHOTS[(i + 1) % 9], SHOTS[(i + 2) % 9]].map((s) => imgUrl(`${s}-sq`) ?? "")
            : [],
        caption: CAPTIONS[i]!,
        position: i,
        status,
        client_comment: status === "rejected" ? "Can we try a shorter caption?" : null,
        decided_at: status === "pending" ? null : new Date().toISOString(),
        posted_at: status === "posted" ? new Date().toISOString() : null,
        post_url: null,
        scheduled_at: null,
        created_at: new Date().toISOString(),
      } as unknown as Post);
    });
  });
  return out;
}

const ST: Record<string, { label: string; chip: string; dot: string }> = {
  pending: { label: "Waiting", chip: "bg-pending-soft text-pending-ink", dot: "bg-pending" },
  approved: { label: "Approved", chip: "bg-success-soft text-success-ink", dot: "bg-success" },
  rejected: { label: "Changes", chip: "bg-danger-soft text-danger-ink", dot: "bg-[#D9435F]" },
  posted: { label: "Posted", chip: "bg-[#EAF0FC] text-[#2349A3]", dot: "bg-[#3567D6]" },
};
const CHIPS = ["Adjust crop", "Update copy", "Loved it"];

export function Workspace() {
  const [tab, setTab] = useState<Tab>("instagram");
  const [posts, setPosts] = useState<Post[]>(seedPosts);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<ToastData | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const pf = toApp(tab);
  const list = useMemo(() => posts.filter((p) => p.platform === pf), [posts, pf]);
  const selected =
    list.find((p) => p.id === selectedId) ?? list.find((p) => p.status === "pending") ?? list[0]!;
  const idx = list.findIndex((p) => p.id === selected.id);
  const reviewed = posts.filter((p) => p.status !== "pending").length;
  const waiting = list.filter((p) => p.status === "pending").length;
  const st = ST[selected.status] ?? ST.pending!;

  useEffect(() => setNote(selected.client_comment ?? ""), [selected.id, selected.client_comment]);

  // Footer and platform-section links drive the demo.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<Tab>).detail;
      if (TABS.some((t) => t.id === id)) {
        setTab(id);
        setSelectedId(null);
      }
    };
    const onFormat = (e: Event) => {
      const f = (e as CustomEvent<Format>).detail;
      setPosts((all) => {
        const hit = all.find((p) => p.platform === toApp(tab) && p.post_type === f);
        if (hit) setSelectedId(hit.id);
        return all;
      });
    };
    window.addEventListener("tw-platform", on);
    window.addEventListener("tw-format", onFormat);
    return () => {
      window.removeEventListener("tw-platform", on);
      window.removeEventListener("tw-format", onFormat);
    };
  }, [tab]);

  function setStatus(id: string, status: Status, comment: string | null) {
    setPosts((all) =>
      all.map((p) => (p.id === id ? { ...p, status, client_comment: comment } : p)),
    );
  }
  function decide(status: "approved" | "rejected") {
    if (status === "rejected" && !note.trim()) {
      setToast({ id: Date.now(), text: "Add a note to ask for changes" });
      return;
    }
    const before = { status: selected.status, comment: selected.client_comment };
    const id = selected.id;
    setStatus(id, status, note.trim() || null);
    setToast({
      id: Date.now(),
      text: status === "approved" ? "Post approved" : "Changes requested",
      undo: () => setStatus(id, before.status, before.comment),
    });
    const next = list.find((p, i) => i > idx && p.status === "pending");
    if (next) setSelectedId(next.id);
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText("https://twino.ma/c/atelier-nacre");
    } catch {
      /* clipboard may be blocked; the toast still confirms */
    }
    setToast({ id: Date.now(), text: "Review link copied" });
  };
  const room = artUrl("hero-bg");

  return (
    <section id="product" aria-labelledby="product-title" className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-[920px] text-center">
          <h2
            id="product-title"
            data-reveal="lines"
            className="text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
          >
            <span className="ln">
              <span>Everything they need to review.</span>
            </span>
            <span className="ln">
              <span>Nothing they need to learn.</span>
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-relaxed text-ink-2">
            A simple, visual space to present your content, get feedback and collect approvals,
            across all major social platforms.
          </p>
          <p className="mt-3 text-sm text-slate">
            This is the real approval room. Switch platforms, tap a post, approve or ask for
            changes.
          </p>
        </div>

        {/* Platform chips drive the room below */}
        <div className="relative mt-8 [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)]">
          <div className="flex gap-2 overflow-x-auto px-6 pb-1 sm:justify-center">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setSelectedId(null);
                }}
                className={cn(
                  "inline-flex h-12 shrink-0 items-center gap-2 rounded-[14px] px-5 text-[15px] font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.97]",
                  tab === t.id
                    ? "bg-coral-soft-strong text-coral-text"
                    : "bg-canvas text-ink-2 hover:bg-[#eeede9] hover:text-ink",
                )}
              >
                <PlatformIcon platform={t.id} className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tinted stage */}
        <div
          data-reveal="up"
          className="relative mt-8 rounded-[28px] bg-coral-soft p-2 sm:p-6 lg:p-10"
        >
          {/* Browser window around the real room */}
          <div className="overflow-hidden rounded-[22px] border border-mist bg-white shadow-[var(--shadow-floating)]">
            <div className="flex h-11 items-center gap-3 border-b border-[#F0EFEB] bg-[#FCFCFB] px-4">
              <span className="mx-auto inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-canvas px-3 font-mono text-[12px] text-ink-2">
                <Lock className="h-3 w-3 shrink-0" />
                <span className="truncate">twino.ma/c/atelier-nacre</span>
              </span>
            </div>

            {/* Room header */}
            <div className="flex items-center justify-between gap-3 border-b border-[#ECEBE7] px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-coral/40 ring-offset-2">
                  {COMPANY.profile_pic_url && (
                    <img
                      src={COMPANY.profile_pic_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </span>
                <div className="min-w-0 text-left leading-tight">
                  <p className="truncate text-[14px] font-semibold text-ink">{COMPANY.name}</p>
                  <p className="text-[11px] text-slate">Approval room</p>
                </div>
              </div>
              <div className="hidden w-full max-w-[300px] md:block">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-ink">
                    {reviewed} of {posts.length} reviewed
                  </span>
                  <span className="text-slate">{posts.length - reviewed} waiting</span>
                </div>
                <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-canvas">
                  {(["posted", "approved", "rejected"] as const).map((k) => {
                    const n = posts.filter((p) => p.status === k).length;
                    return n ? (
                      <span
                        key={k}
                        className={cn("h-full transition-[width] duration-500", ST[k]!.dot)}
                        style={{ width: `${(n / posts.length) * 100}%` }}
                      />
                    ) : null;
                  })}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#E4E2DD] text-ink-2"
                >
                  <Bell className="h-4 w-4" />
                </span>
                <button
                  type="button"
                  onClick={share}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist"
                >
                  <Share2 className="h-4 w-4" /> Share
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 bg-[#FBFAF8] p-3 sm:p-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              {/* The real phone preview in the coral room */}
              <div className="relative flex min-h-[520px] items-center justify-center overflow-hidden rounded-[20px] bg-[#FFE3D8] p-4 sm:min-h-[600px]">
                {room && (
                  <img
                    src={room}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_60%]"
                  />
                )}
                <div aria-hidden className="absolute inset-0 bg-white/20" />
                <div key={pf} className="animate-device-in relative w-full max-w-[290px]">
                  <PhonePreview
                    platform={pf}
                    company={COMPANY}
                    posts={list}
                    onTap={(p) => setSelectedId(p.id)}
                    frameClassName="max-w-none"
                  />
                </div>
              </div>

              {/* Review card + queue */}
              <div className="relative min-h-[560px] min-w-0 space-y-3 pb-20 text-left md:pb-0">
                {toast && <Toast key={toast.id} toast={toast} onClose={closeToast} inline />}
                <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                  <p className="flex items-center gap-2 font-display text-[1.4rem] leading-tight text-ink">
                    <PlatformIcon platform={tab} className="h-5 w-5" />
                    Review {TABS.find((t) => t.id === tab)?.label}
                  </p>
                  <p className="text-[13px] text-slate">
                    {waiting > 0 ? `${waiting} waiting for your yes` : "All caught up"}
                  </p>
                </div>

                <div
                  key={selected.id}
                  className="animate-platform-in rounded-[20px] border border-[#ECEBE7] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex flex-wrap items-center gap-2 text-[12px] text-slate">
                      <span className="font-semibold text-ink">
                        Post {idx + 1} of {list.length}
                      </span>
                      <span className="capitalize">· {selected.post_type}</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          st.chip,
                        )}
                      >
                        <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />
                        {st.label}
                      </span>
                    </p>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Previous post"
                        disabled={idx <= 0}
                        onClick={() => setSelectedId(list[idx - 1]!.id)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next post"
                        disabled={idx >= list.length - 1}
                        onClick={() => setSelectedId(list[idx + 1]!.id)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-[#E4E2DD] text-ink-2 transition-colors hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-35"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[132px_minmax(0,1fr)]">
                    <div className="aspect-[4/5] overflow-hidden rounded-[14px] bg-canvas">
                      <Media post={selected} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-ink-2">Caption</p>
                      <p className="mt-1 rounded-[12px] bg-canvas p-2.5 text-[13px] leading-snug text-ink">
                        {selected.caption}
                      </p>
                      {selected.status === "posted" ? (
                        <p className="mt-2 rounded-[12px] bg-[#EAF0FC] px-3 py-2 text-[13px] font-semibold text-[#2349A3]">
                          This post is live
                        </p>
                      ) : (
                        <>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {CHIPS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setNote((n) => (n ? `${n}, ${c}` : c))}
                                className="h-7 rounded-full border border-[#E4E2DD] px-2.5 text-[11px] font-medium text-ink-2 transition-colors hover:border-coral hover:bg-coral-soft hover:text-coral-text"
                              >
                                + {c}
                              </button>
                            ))}
                          </div>
                          <label className="sr-only" htmlFor="demo-note">
                            Note for the studio
                          </label>
                          <textarea
                            id="demo-note"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            rows={2}
                            placeholder="Note for your studio"
                            className="mt-2 w-full resize-none rounded-[12px] border border-mist bg-[#FAFAF8] px-3 py-2 text-[13px] text-ink outline-none placeholder:text-slate focus:border-ink focus:bg-white"
                          />
                        </>
                      )}
                    </div>
                  </div>

                  {selected.status !== "posted" && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => decide("rejected")}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#F0EEEA] text-[13px] font-semibold text-ink transition-colors hover:bg-danger-soft hover:text-danger-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="sm:hidden">Changes</span>
                        <span className="hidden sm:inline">Ask for changes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => decide("approved")}
                        className="group inline-flex h-11 flex-[1.3] items-center justify-between rounded-full bg-success-ink pl-4 pr-1 text-[14px] font-semibold text-white transition-colors hover:bg-[#0c5432]"
                      >
                        {selected.status === "approved" ? "Approved" : "Approve"}
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-success-ink transition-transform duration-300 group-hover:rotate-[-8deg]">
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-[20px] border border-[#ECEBE7] bg-white p-3.5">
                  <div className="mb-2.5 flex items-center justify-between px-0.5">
                    <p className="text-[13px] font-semibold text-ink">Queue</p>
                    <div className="flex gap-2.5 text-[11px] text-ink-2">
                      {(["pending", "approved", "rejected", "posted"] as const).map((k) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          <span className={cn("h-1.5 w-1.5 rounded-full", ST[k]!.dot)} />
                          <span className="hidden sm:inline">{ST[k]!.label}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-9 md:grid-cols-5 xl:grid-cols-9">
                    {list.map((p, i) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        aria-label={`Post ${i + 1}, ${ST[p.status]?.label}`}
                        aria-pressed={p.id === selected.id}
                        className={cn(
                          "relative aspect-square overflow-hidden rounded-[10px] transition-transform",
                          p.id === selected.id
                            ? "ring-2 ring-ink ring-offset-2"
                            : "hover:-translate-y-0.5",
                        )}
                      >
                        <Media post={p} className="h-full w-full object-cover" />
                        <span
                          className={cn(
                            "absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full ring-2 ring-white",
                            ST[p.status]?.dot,
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
