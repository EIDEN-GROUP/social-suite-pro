import { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  GalleryHorizontal,
  Heart,
  LayoutGrid,
  MessageCircle,
  CircleCheck,
  Play,
  RotateCcw,
  Send,
  Settings,
  Share2,
  SquareStack,
  Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TwinoLogo } from "./logo";
import { Container, Photo, PlatformIcon, type Platform, type Shot } from "./shared";
import { Toast, type ToastData } from "./toast";
import { Doodle } from "./doodle";

type Tab = Platform | "x";
type Format = "carousel" | "reel" | "story";

const TABS: { id: Tab; label: string }[] = [
  { id: "instagram", label: "Instagram" },
  { id: "tiktok", label: "TikTok" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
];
const FORMATS: { id: Format; label: string; icon: typeof Film }[] = [
  { id: "carousel", label: "Carousel", icon: GalleryHorizontal },
  { id: "reel", label: "Reel", icon: Film },
  { id: "story", label: "Story", icon: Smartphone },
];
const SLIDES: Shot[] = ["atelier-portrait", "atelier-window", "atelier-rail", "riad-arch"];
const HANDLE: Record<Tab, string> = {
  instagram: "atelier.nacre",
  tiktok: "@atelier.nacre",
  facebook: "Atelier Nacre",
  linkedin: "Atelier Nacre",
  x: "@ateliernacre",
};

type Note = { initial: string; who: string; when: string; text: string };

export function Workspace() {
  const [tab, setTab] = useState<Tab>("instagram");
  const [format, setFormat] = useState<Format>("carousel");
  const [slide, setSlide] = useState(0);
  const [status, setStatus] = useState<"review" | "approved" | "changes">("review");
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState<Note[]>([
    { initial: "S", who: "Sarah (Client)", when: "2h ago", text: "Can we try a shorter caption?" },
    {
      initial: "M",
      who: "Mehdi (Agency)",
      when: "1h ago",
      text: "Updated! Let me know if it's good now.",
    },
  ]);
  const [toast, setToast] = useState<ToastData | null>(null);

  // Footer links switch the demo to a platform or a format.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<Tab>).detail;
      if (TABS.some((t) => t.id === id)) setTab(id);
    };
    const onFormat = (e: Event) => {
      const id = (e as CustomEvent<Format>).detail;
      if (FORMATS.some((f) => f.id === id)) setFormat(id);
    };
    window.addEventListener("tw-platform", on);
    window.addEventListener("tw-format", onFormat);
    return () => {
      window.removeEventListener("tw-platform", on);
      window.removeEventListener("tw-format", onFormat);
    };
  }, []);
  const closeToast = useCallback(() => setToast(null), []);

  const approve = () => {
    setStatus("approved");
    setWriting(false);
    setToast({ id: Date.now(), text: "Post approved", undo: () => setStatus("review") });
  };
  const sendChanges = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const before = notes;
    setNotes((n) => [...n, { initial: "Y", who: "You (Client)", when: "now", text }]);
    setStatus("changes");
    setWriting(false);
    setDraft("");
    setToast({
      id: Date.now(),
      text: "Changes requested",
      undo: () => {
        setNotes(before);
        setStatus("review");
      },
    });
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText("https://twino.ma/review/atelier-nacre-summer");
    } catch {
      /* clipboard may be blocked; the toast still confirms */
    }
    setToast({ id: Date.now(), text: "Review link copied" });
  };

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
            It works: switch platforms and formats, page through the carousel, approve or ask for
            changes.
          </p>
        </div>

        {/* Platform chips drive the window below */}
        <div className="relative mt-8 [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)]">
          <div className="flex gap-2 overflow-x-auto px-6 pb-1 sm:justify-center">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setTab(t.id)}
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
          className="relative mt-8 rounded-[28px] bg-coral-soft px-3 pb-3 pt-3 sm:px-8 sm:pb-8 sm:pt-10 xl:px-14 xl:pr-28"
        >
          <Doodle kind="sparks" className="-left-3 -top-6 hidden h-14 w-14 lg:block" />
          <Doodle kind="loop" className="bottom-3 left-10 hidden h-10 w-36 xl:block" delay={500} />
          {/* App window */}
          <div className="relative rounded-[20px] border border-mist bg-white shadow-[var(--shadow-floating)]">
            <div className="grid grid-cols-1 md:grid-cols-[170px_minmax(0,1fr)]">
              {/* Sidebar (illustrative) */}
              <aside
                aria-hidden
                className="hidden rounded-l-[20px] border-r border-mist bg-[#fbfaf8] p-4 md:block"
              >
                <span className="text-[20px]">
                  <TwinoLogo />
                </span>
                <div className="mt-5 flex items-center justify-between rounded-[10px] border border-mist bg-white px-2.5 py-2 text-[13px] font-medium">
                  Summer Campaign <ChevronDown className="h-3.5 w-3.5 text-slate" />
                </div>
                <ul className="mt-4 space-y-1 text-[13px]">
                  {[
                    { icon: LayoutGrid, label: "Content", active: true },
                    { icon: MessageCircle, label: "Comments", badge: notes.length },
                    { icon: CircleCheck, label: "Approvals" },
                    { icon: Share2, label: "Share" },
                    { icon: Settings, label: "Settings" },
                  ].map((n) => (
                    <li
                      key={n.label}
                      className={cn(
                        "flex items-center gap-2.5 rounded-[8px] px-2.5 py-2",
                        n.active ? "bg-coral-soft font-semibold text-coral-text" : "text-ink-2",
                      )}
                    >
                      <n.icon className="h-4 w-4" />
                      <span className="flex-1">{n.label}</span>
                      {n.badge ? (
                        <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral-strong px-1 text-[11px] font-semibold text-white">
                          {n.badge}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </aside>

              <div className="min-w-0">
                {/* Platform tabs */}
                <div className="flex items-center gap-2 border-b border-mist px-3 py-2">
                  <div
                    role="tablist"
                    aria-label="Platform"
                    className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
                  >
                    {TABS.map((t) => (
                      <button
                        key={t.id}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        className={cn(
                          "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] transition-colors duration-150",
                          tab === t.id
                            ? "border border-mist bg-white font-semibold text-ink shadow-[0_1px_2px_rgba(34,34,34,0.06)]"
                            : "text-ink-2 hover:bg-canvas",
                        )}
                      >
                        <PlatformIcon platform={t.id} className="h-3.5 w-3.5" />
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] border border-mist px-3 text-[13px] font-semibold hover:bg-canvas"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden /> Share
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_210px] xl:grid-cols-[minmax(0,1fr)_250px]">
                  <div className="min-w-0 border-mist p-4 lg:border-r">
                    {/* Formats */}
                    <div role="radiogroup" aria-label="Format" className="flex flex-wrap gap-1.5">
                      {FORMATS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          role="radio"
                          aria-checked={format === f.id}
                          onClick={() => setFormat(f.id)}
                          className={cn(
                            "inline-flex h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] transition-colors duration-150",
                            format === f.id
                              ? "bg-coral-soft font-semibold text-coral-text"
                              : "text-ink-2 hover:bg-canvas",
                          )}
                        >
                          <f.icon className="h-3.5 w-3.5" aria-hidden />
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start">
                      <Preview format={format} slide={slide} setSlide={setSlide} status={status} />
                      <div key={tab} className="tw-fade-in min-w-0">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform={tab} className="h-[18px] w-[18px]" />
                          <span className="text-[13px] font-semibold">{HANDLE[tab]}</span>
                        </div>
                        <p className="mt-3 text-[13px] leading-relaxed text-ink">
                          Summer drop is here. New pieces, bold colours, same energy.
                        </p>
                        <p className="mt-1 text-[13px] text-[#00376B]">#SummerDrop #AtelierNacre</p>
                        <div className="mt-4 flex items-center gap-3 text-ink">
                          <Heart className="h-[18px] w-[18px]" aria-hidden />
                          <MessageCircle className="h-[18px] w-[18px]" aria-hidden />
                          <Send className="h-[18px] w-[18px]" aria-hidden />
                          <Bookmark className="ml-auto h-[18px] w-[18px]" aria-hidden />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Review panel */}
                  <div className="relative z-10 flex flex-col border-t border-mist p-4 lg:border-t-0 xl:-mr-20 xl:-mt-2 xl:mb-6 xl:self-start xl:rounded-[18px] xl:border xl:border-mist xl:bg-white xl:p-5 xl:shadow-[var(--shadow-floating)]">
                    <p className="text-sm font-semibold">Review</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate">
                      {notes.length} comments
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-coral" />
                    </p>
                    <ul className="mt-3 space-y-3" aria-live="polite">
                      {notes.map((n, i) => (
                        <li key={i} className="flex gap-2">
                          <span
                            className={cn(
                              "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                              n.initial === "Y" ? "bg-coral-soft text-coral-text" : "bg-canvas",
                            )}
                          >
                            {n.initial}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="font-semibold">{n.who}</span>
                              <span className="shrink-0 text-slate">{n.when}</span>
                            </p>
                            <p className="mt-0.5 text-xs leading-snug text-ink-2">{n.text}</p>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto pt-4">
                      {writing ? (
                        <form onSubmit={sendChanges}>
                          <label htmlFor="ws-note" className="sr-only">
                            What should change?
                          </label>
                          <textarea
                            id="ws-note"
                            autoFocus
                            rows={2}
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => e.key === "Escape" && setWriting(false)}
                            placeholder="What should change?"
                            className="w-full resize-none rounded-[10px] border border-mist px-2.5 py-2 text-xs outline-none focus:border-ink"
                          />
                          <div className="mt-2 grid grid-cols-2 gap-1.5">
                            <button
                              type="submit"
                              disabled={!draft.trim()}
                              className="h-9 rounded-[10px] bg-ink text-xs font-semibold text-white disabled:bg-[#eeeeec] disabled:text-[#a3a29e]"
                            >
                              Send
                            </button>
                            <button
                              type="button"
                              onClick={() => setWriting(false)}
                              className="h-9 rounded-[10px] border border-mist text-xs font-semibold hover:bg-canvas"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : status === "review" ? (
                        <div className="grid gap-2">
                          <button
                            type="button"
                            onClick={approve}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-success-ink text-[13px] font-semibold text-white hover:bg-[#0d5533]"
                          >
                            <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setWriting(true)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-mist text-[13px] font-semibold hover:bg-canvas"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Request changes
                          </button>
                        </div>
                      ) : (
                        <div className="grid gap-2">
                          <p
                            className={cn(
                              "inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-semibold",
                              status === "approved"
                                ? "bg-success-soft text-success-ink"
                                : "bg-danger-soft text-danger-ink",
                            )}
                          >
                            {status === "approved" ? (
                              <>
                                <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden /> Approved
                              </>
                            ) : (
                              "Changes requested"
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => setStatus("review")}
                            className="h-10 rounded-[10px] text-xs font-semibold text-ink-2 underline underline-offset-4 hover:text-ink"
                          >
                            Review again
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
      {toast && <Toast key={toast.id} toast={toast} onClose={closeToast} />}
    </section>
  );
}

function Preview({
  format,
  slide,
  setSlide,
  status,
}: {
  format: Format;
  slide: number;
  setSlide: (n: number) => void;
  status: "review" | "approved" | "changes";
}) {
  const badge =
    status === "approved" ? (
      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-semibold text-success-ink">
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> Approved
      </span>
    ) : null;

  if (format === "reel") {
    return (
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[180px] overflow-hidden rounded-[12px] bg-ink">
        <Photo shot="atelier-window" ratio="45" alt="Reel preview" />
        <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink/60 text-white">
          <Play className="h-5 w-5 translate-x-px fill-current" aria-hidden />
        </span>
        <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 font-mono text-xs text-white">
          0:15
        </span>
        {badge}
      </div>
    );
  }
  if (format === "story") {
    return (
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[180px] overflow-hidden rounded-[12px] bg-ink">
        <Photo shot="atelier-portrait" ratio="45" alt="Story preview" />
        <div className="absolute inset-x-2 top-2 flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn("h-0.5 flex-1 rounded-full", i === 0 ? "bg-white" : "bg-white/40")}
            />
          ))}
        </div>
        <SquareStack className="absolute right-2 top-4 h-4 w-4 text-white" aria-hidden />
        {badge}
      </div>
    );
  }
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[12px] bg-canvas">
        <div key={slide} className="tw-fade-in h-full w-full">
          <Photo shot={SLIDES[slide]!} ratio="45" alt={`Carousel slide ${slide + 1} of 4`} />
        </div>
        <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 font-mono text-xs text-white">
          {slide + 1} / 4
        </span>
        <button
          type="button"
          onClick={() => setSlide((slide + 3) % 4)}
          aria-label="Previous slide"
          className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setSlide((slide + 1) % 4)}
          aria-label="Next slide"
          className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        {badge}
      </div>
      <div className="mt-2 flex justify-center gap-1.5" aria-hidden>
        {SLIDES.map((_, i) => (
          <span
            key={i}
            className={cn("h-1.5 w-1.5 rounded-full", i === slide ? "bg-coral" : "bg-mist")}
          />
        ))}
      </div>
    </div>
  );
}
