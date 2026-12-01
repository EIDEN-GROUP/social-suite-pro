import { useState } from "react";
import { ArrowRight, Bell, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { Doodle } from "./doodle";
import { CONTACT_EMAIL } from "./cta";
import { Container, Photo, PlatformIcon, type Shot } from "./shared";

/* The real client approval room, as it renders on a phone. */
type St = "pending" | "approved" | "rejected" | "posted";
const POSTS: { shot: Shot; caption: string; start: St }[] = [
  { shot: "atelier-portrait", caption: "Winter linen, cut in Casablanca.", start: "approved" },
  { shot: "atelier-window", caption: "The view from the cutting table.", start: "approved" },
  { shot: "atelier-rail", caption: "Fittings by appointment this week.", start: "pending" },
  { shot: "riad-arch", caption: "Our new showroom opens Friday.", start: "pending" },
  { shot: "atlas-tea", caption: "Tea, light and the new Atlas line.", start: "posted" },
  { shot: "surf-town", caption: "Out on the coast this weekend.", start: "pending" },
];
const DOT: Record<St, string> = {
  pending: "bg-pending",
  approved: "bg-success",
  rejected: "bg-[#D9435F]",
  posted: "bg-[#3567D6]",
};
const CHIP: Record<St, [string, string]> = {
  pending: ["Waiting", "bg-pending-soft text-pending-ink"],
  approved: ["Approved", "bg-success-soft text-success-ink"],
  rejected: ["Changes", "bg-danger-soft text-danger-ink"],
  posted: ["Posted", "bg-[#EAF0FC] text-[#2349A3]"],
};

function Phone() {
  const [status, setStatus] = useState<St[]>(POSTS.map((p) => p.start));
  const [pane, setPane] = useState<"feed" | "review">("review");
  const [sel, setSel] = useState(2);
  const [note, setNote] = useState("");
  const waiting = status.filter((s) => s === "pending").length;
  const reviewed = status.length - waiting;
  const post = POSTS[sel]!;
  const st = status[sel]!;

  function decide(next: "approved" | "rejected") {
    setStatus((all) => all.map((s, k) => (k === sel ? next : s)));
    setNote("");
    const after = status.findIndex((s, k) => k !== sel && s === "pending");
    if (after >= 0) setSel(after);
  }

  return (
    <div className="relative w-[288px] rounded-[46px] bg-ink p-[10px] shadow-[0_40px_60px_-30px_rgba(34,34,34,0.55),0_18px_30px_-18px_rgba(34,34,34,0.35)] sm:w-[308px]">
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[37px] bg-[#FBFAF8]">
        {/* status bar */}
        <div className="flex shrink-0 items-center justify-between bg-white px-6 pb-1 pt-3 text-[12px] font-semibold">
          <span>9:41</span>
          <span className="h-[22px] w-[84px] rounded-full bg-ink" aria-hidden />
          <span className="flex items-center gap-1" aria-hidden>
            <span className="h-2 w-3 rounded-[2px] bg-ink" />
            <span className="h-2.5 w-5 rounded-[3px] border-[1.5px] border-ink" />
          </span>
        </div>

        {/* room header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#ECEBE7] bg-white px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 overflow-hidden rounded-full ring-2 ring-coral/40 ring-offset-1">
              <Photo shot="atelier-portrait" sizes="32px" alt="" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-semibold text-ink">Atelier Nacre</span>
              <span className="block text-[10px] text-slate">Approval room</span>
            </span>
          </div>
          <span className="relative grid h-8 w-8 place-items-center rounded-full border border-[#E4E2DD] text-ink-2">
            <Bell className="h-4 w-4" aria-hidden />
            <span className="absolute -right-0.5 -top-0.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-coral-strong px-0.5 text-[8px] font-bold text-white">
              1
            </span>
          </span>
        </div>

        {/* switcher + progress */}
        <div className="shrink-0 bg-white px-3.5 pb-3 pt-2.5">
          <div className="grid grid-cols-2 rounded-full bg-[#EDEBE6] p-0.5 text-[11px] font-semibold">
            {(["feed", "review"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPane(id)}
                aria-pressed={pane === id}
                className={cn(
                  "h-7 rounded-full transition-colors",
                  pane === id ? "bg-white text-ink shadow-[0_2px_8px_-3px_rgba(34,34,34,0.3)]" : "text-ink-2",
                )}
              >
                {id === "feed" ? "Feed preview" : `Review${waiting ? ` · ${waiting}` : ""}`}
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex justify-between text-[10px]">
            <span className="font-semibold text-ink">
              {reviewed} of {POSTS.length} reviewed
            </span>
            <span className="text-slate">{waiting ? `${waiting} waiting for you` : "All caught up"}</span>
          </div>
          <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-canvas">
            {(["posted", "approved", "rejected"] as const).map((k) => {
              const n = status.filter((s) => s === k).length;
              return n ? (
                <span
                  key={k}
                  className={cn("h-full transition-[width] duration-500", DOT[k])}
                  style={{ width: `${(n / POSTS.length) * 100}%` }}
                />
              ) : null;
            })}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden px-3 pt-3">
          {pane === "feed" ? (
            <div key="feed" className="tw-arrive">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                <PlatformIcon platform="instagram" className="h-3.5 w-3.5" /> atelier.nacre
              </p>
              <div className="grid grid-cols-3 gap-0.5 overflow-hidden rounded-[12px]">
                {POSTS.map((p, k) => (
                  <button
                    key={p.shot}
                    type="button"
                    onClick={() => {
                      setSel(k);
                      setPane("review");
                    }}
                    aria-label={`Review post ${k + 1}`}
                    className="relative aspect-square"
                  >
                    <Photo shot={p.shot} sizes="96px" alt="" />
                    <span className={cn("absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full ring-2 ring-white", DOT[status[k]!])} />
                  </button>
                ))}
              </div>
              <p className="mt-3 text-center text-[10px] text-slate">Tap any post to review it</p>
            </div>
          ) : (
            <div key={`r${sel}`} className="tw-arrive overflow-hidden rounded-[18px] border border-[#ECEBE7] bg-white">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="flex items-center gap-1.5 text-[11px] text-slate">
                  <span className="font-semibold text-ink">Post {sel + 1} of {POSTS.length}</span>
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-semibold", CHIP[st][1])}>
                    {CHIP[st][0]}
                  </span>
                </span>
                <PlatformIcon platform="instagram" className="h-3.5 w-3.5" />
              </div>
              <div className="aspect-[4/3] bg-canvas">
                <Photo shot={post.shot} sizes="280px" alt={post.caption} className="object-[50%_25%]" />
              </div>
              <p className="px-3 pt-2 text-[11px] leading-snug text-ink">{post.caption}</p>
              {st === "posted" ? (
                <p className="m-3 rounded-[10px] bg-[#EAF0FC] px-2.5 py-2 text-[11px] font-semibold text-[#2349A3]">
                  This post is live
                </p>
              ) : (
                <>
                  <div className="flex gap-1 px-3 pt-2">
                    {["Adjust crop", "Loved it"].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNote((n) => (n ? `${n}, ${c}` : c))}
                        className={cn(
                          "h-6 rounded-full border px-2 text-[10px] font-medium transition-colors",
                          note.includes(c) ? "border-coral bg-coral-soft text-coral-text" : "border-[#E4E2DD] text-ink-2",
                        )}
                      >
                        + {c}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5 p-3">
                    <button
                      type="button"
                      onClick={() => decide("rejected")}
                      className="h-9 flex-1 rounded-full bg-[#F0EEEA] text-[11px] font-semibold text-ink transition-transform active:scale-95"
                    >
                      Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => decide("approved")}
                      className="inline-flex h-9 flex-[1.4] items-center justify-between rounded-full bg-success-ink pl-3.5 pr-0.5 text-[12px] font-semibold text-white transition-transform active:scale-95"
                    >
                      {st === "approved" ? "Approved" : "Approve"}
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-success-ink">
                        <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
          {waiting === 0 && pane === "review" && (
            <button
              type="button"
              onClick={() => {
                setStatus(POSTS.map((p) => p.start));
                setSel(2);
              }}
              className="mx-auto mt-2 flex h-7 items-center gap-1 rounded-full bg-success-soft px-3 text-[10px] font-semibold text-success-ink"
            >
              <RotateCcw className="h-3 w-3" aria-hidden /> All reviewed, try again
            </button>
          )}
        </div>
        <span className="absolute bottom-1.5 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
      </div>
    </div>
  );
}

/** Twino app tile standing on the plinth (stand-in until the clay art arrives). */
function AppTile() {
  return (
    <ArtSlot
      name="app-tile"
      alt="Twino coral app icon standing upright"
      className="object-contain"
      fallback={
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full drop-shadow-[0_24px_30px_rgba(34,34,34,0.35)]"
          aria-hidden
        >
          <defs>
            <mask id="tile-m" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
              <rect width="120" height="120" fill="#fff" />
              <rect x="19" y="31" width="68" height="68" rx="20" fill="#000" />
            </mask>
          </defs>
          <rect width="120" height="120" rx="28" fill="#FF5A36" />
          <rect x="38" y="21" width="60" height="60" rx="17" fill="#FFFFFF" mask="url(#tile-m)" />
          <rect
            x="23"
            y="35"
            width="60"
            height="60"
            rx="17"
            fill="#FF5A36"
            stroke="#FFFFFF"
            strokeWidth="6.5"
          />
          <circle cx="67.5" cy="49" r="4" fill="#FFFFFF" />
          <g fill="#FFFFFF">
            <rect x="32.5" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="47" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="61.5" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="32.5" y="71" width="11.5" height="11.5" rx="3" />
            <rect x="47" y="71" width="11.5" height="11.5" rx="3" />
            <rect x="61.5" y="71" width="11.5" height="11.5" rx="3" />
          </g>
        </svg>
      }
    />
  );
}

/** Fallback wall: warm plaster with a diagonal sun shadow and a white plinth. */
function Wall() {
  return (
    <div className="absolute inset-0 bg-[#EFEBE5]" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,transparent_52%,rgba(120,100,80,0.16)_52.2%,rgba(120,100,80,0.10)_70%,transparent_70.2%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-[#E6E1D9]" />
      <div className="absolute bottom-[16%] right-[4%] h-[34%] w-[24%] bg-[#F6F3EE] shadow-[-30px_10px_60px_-20px_rgba(120,100,80,0.25)]" />
    </div>
  );
}

export function Mobile() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a work email, like you@agency.com");
      return;
    }
    setError("");
    const body = `Hi Twino,\n\nWe'd like to start sending review links to our clients.\n\nEmail: ${email.trim()}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Get started with Twino")}&body=${encodeURIComponent(body)}`;
  };

  return (
    <section aria-labelledby="mobile-title" className="relative overflow-hidden">
      <div className="absolute inset-0">
        <ArtSlot name="mobile-wall" alt="" className="object-[60%_50%]" fallback={<Wall />} />
      </div>

      <Container className="relative grid min-h-[720px] grid-cols-1 items-center gap-12 py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-24">
        <div>
          <h2
            id="mobile-title"
            data-reveal="lines"
            className="text-[3rem] font-medium leading-[0.98] tracking-[-0.045em] text-ink sm:text-[4.25rem] lg:text-[4.6rem] xl:text-[5.25rem]"
          >
            <span className="ln">
              <span>Get the yes</span>
            </span>
            <span className="ln">
              <span>from their phone</span>
            </span>
          </h2>

          <form onSubmit={start} noValidate className="mt-10 max-w-[520px]">
            <label htmlFor="mobile-email" className="sr-only">
              Your work email
            </label>
            <div
              className={cn(
                "flex items-center gap-2 rounded-full bg-white p-1.5 pl-6 shadow-[0_1px_2px_rgba(34,34,34,0.06)] ring-1 transition-shadow",
                error ? "ring-[#d12e4b]" : "ring-black/5 focus-within:ring-ink",
              )}
            >
              <input
                id="mobile-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your work email"
                aria-invalid={!!error}
                aria-describedby={error ? "mobile-error" : "mobile-help"}
                className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate"
              />
              <button
                type="submit"
                className="h-12 shrink-0 rounded-full bg-ink px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#3a3a38] active:scale-[0.97]"
              >
                Get started
              </button>
            </div>
            {error ? (
              <p id="mobile-error" className="mt-3 pl-6 text-sm text-[#a01d37]">
                {error}
              </p>
            ) : (
              <p id="mobile-help" className="mt-3 pl-6 text-sm text-ink-2">
                Clients open the link on their phone. No app, no account.
              </p>
            )}
          </form>
        </div>

        <div className="relative mx-auto flex items-end justify-center gap-6 lg:justify-end">
          <Doodle kind="arrow" className="-left-4 top-[22%] hidden h-20 w-36 lg:block" />
          <Doodle
            kind="sparks"
            className="right-[2%] top-[-4%] hidden h-14 w-14 md:block"
            delay={500}
          />
          <div data-reveal="up">
            <Phone />
          </div>
          <div
            data-reveal="up"
            style={{ ["--d" as string]: "160ms" }}
            className="hidden w-[150px] -rotate-6 self-end pb-24 md:block lg:w-[170px]"
          >
            <AppTile />
          </div>
        </div>
      </Container>

      {/* Floating card, bottom right */}
      <a
        href="#product"
        className="tw-nudge group absolute bottom-6 right-4 hidden w-[340px] items-center gap-4 rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)] transition-transform duration-200 hover:-translate-y-0.5 lg:flex"
      >
        <span className="h-14 w-14 shrink-0 -rotate-12">
          <AppTile />
        </span>
        <span className="flex-1 text-[17px] font-medium leading-snug text-ink">
          Send your first review link
        </span>
        <ArrowRight className="h-6 w-6 text-ink" aria-hidden />
      </a>
    </section>
  );
}
