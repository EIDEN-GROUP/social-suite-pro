import { useState } from "react";
import { ArrowRight, Bell, Calendar, CheckCheck, Home, Plus, User } from "lucide-react";
import { TwinoLogo } from "./logo";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { Doodle } from "./doodle";
import { CONTACT_EMAIL } from "./cta";
import { Container, Photo, PlatformIcon, type Shot } from "./shared";

/* The real Twino studio, as the agency sees it on a phone. */
type St = "pending" | "approved" | "rejected" | "posted";
const CLIENTS: { name: string; shot: Shot; waiting: number }[] = [
  { name: "Maison Atlas", shot: "atlas-tea", waiting: 4 },
  { name: "Atelier Nacre", shot: "atelier-portrait", waiting: 3 },
  { name: "Riad Zitoun", shot: "riad-pool", waiting: 1 },
];
const FEED: { shot: Shot; client: string; what: string; status: St; when: string }[] = [
  { shot: "atelier-rail", client: "Atelier Nacre", what: "Carousel · Instagram", status: "approved", when: "2 min ago" },
  { shot: "atlas-table", client: "Maison Atlas", what: "Reel · TikTok", status: "pending", when: "18 min ago" },
  { shot: "riad-arch", client: "Riad Zitoun", what: "Post · Facebook", status: "rejected", when: "1 h ago" },
  { shot: "surf-town", client: "Maison Atlas", what: "Story · Instagram", status: "posted", when: "3 h ago" },
];
const CHIP: Record<St, [string, string]> = {
  pending: ["Waiting", "bg-pending-soft text-pending-ink"],
  approved: ["Approved", "bg-success-soft text-success-ink"],
  rejected: ["Changes", "bg-danger-soft text-danger-ink"],
  posted: ["Posted", "bg-[#EAF0FC] text-[#2349A3]"],
};
type TabId = "home" | "calendar" | "approve" | "profile";

function Phone() {
  const [tab, setTab] = useState<TabId>("home");
  const [feed, setFeed] = useState(FEED);
  const [sheet, setSheet] = useState(false);
  const waiting = CLIENTS.reduce((a, c) => a + c.waiting, 0);
  const ready = feed.filter((f) => f.status === "approved").length;

  const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "calendar", label: "Calendar", icon: Calendar },
    { id: "approve", label: "Approve", icon: CheckCheck },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <div className="relative w-[288px] rounded-[46px] bg-ink p-[10px] shadow-[0_40px_60px_-30px_rgba(34,34,34,0.55),0_18px_30px_-18px_rgba(34,34,34,0.35)] sm:w-[308px]">
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[37px] bg-white">
        {/* status bar */}
        <div className="flex shrink-0 items-center justify-between px-6 pb-1 pt-3 text-[12px] font-semibold">
          <span>9:41</span>
          <span className="h-[22px] w-[84px] rounded-full bg-ink" aria-hidden />
          <span className="flex items-center gap-1" aria-hidden>
            <span className="h-2 w-3 rounded-[2px] bg-ink" />
            <span className="h-2.5 w-5 rounded-[3px] border-[1.5px] border-ink" />
          </span>
        </div>

        {/* studio header */}
        <div className="flex shrink-0 items-center justify-between px-4 py-2">
          <span className="text-[19px]">
            <TwinoLogo />
          </span>
          <span className="flex items-center gap-1.5">
            <span className="relative grid h-8 w-8 place-items-center rounded-full border border-mist text-ink-2">
              <Bell className="h-4 w-4" aria-hidden />
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-coral" />
            </span>
            <span className="h-8 w-8 overflow-hidden rounded-full ring-2 ring-coral-soft">
              <Photo shot="atelier-window" sizes="32px" alt="Karim, your account" />
            </span>
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden px-3.5 pt-1">
          {tab === "home" && (
            <div key="home" className="tw-arrive space-y-2.5">
              <p className="font-display text-[17px] leading-tight text-ink">Your content dashboard</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-[14px] border border-[#ECEBE7] p-2.5">
                  <p className="text-[10px] text-slate">Waiting for review</p>
                  <p className="font-display text-[20px] leading-tight text-ink">{waiting}</p>
                </div>
                <div className="rounded-[14px] border border-[#ECEBE7] p-2.5">
                  <p className="text-[10px] text-slate">Approval rate</p>
                  <p className="font-display text-[20px] leading-tight text-ink">88%</p>
                </div>
              </div>
              <div className="rounded-[16px] border border-[#ECEBE7] p-2.5">
                <p className="text-[11px] font-semibold text-ink">Waiting on clients</p>
                <ul className="mt-1.5 space-y-1.5">
                  {CLIENTS.map((c) => (
                    <li key={c.name} className="flex items-center gap-2">
                      <span className="h-6 w-6 overflow-hidden rounded-full">
                        <Photo shot={c.shot} sizes="24px" alt="" />
                      </span>
                      <span className="flex-1 text-[11px] text-ink">{c.name}</span>
                      <span className="rounded-full bg-pending-soft px-1.5 text-[10px] font-semibold text-pending-ink">
                        {c.waiting}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative overflow-hidden rounded-[16px] bg-[#FFE3D8] p-3">
                <p className="max-w-[150px] font-display text-[13px] leading-tight text-ink">
                  Create content your clients approve in one tap
                </p>
                <button
                  type="button"
                  onClick={() => setSheet(true)}
                  className="mt-2 h-7 rounded-full bg-coral-strong px-3 text-[10px] font-semibold text-white"
                >
                  Add a client
                </button>
              </div>
            </div>
          )}

          {tab === "calendar" && (
            <div key="cal" className="tw-arrive">
              <p className="font-display text-[17px] leading-tight text-ink">
                December <span className="text-coral-text">2026</span>
              </p>
              <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[9px] text-slate">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, k) => (
                  <span key={k}>{d}</span>
                ))}
                {Array.from({ length: 31 }, (_, k) => k + 1).map((d) => {
                  const has = [3, 5, 9, 12, 16, 19, 23].includes(d);
                  return (
                    <span
                      key={d}
                      className={cn(
                        "relative grid h-7 place-items-center rounded-[8px] text-[10px] text-ink",
                        d === 1 ? "bg-coral-strong font-semibold text-white" : "bg-canvas",
                      )}
                    >
                      {d}
                      {has && <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-coral" />}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[11px] font-semibold text-ink">Today</p>
              <div className="mt-1 flex items-center gap-2 rounded-[12px] bg-canvas p-1.5">
                <span className="h-8 w-8 overflow-hidden rounded-[8px]">
                  <Photo shot="surf-town" sizes="32px" alt="" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[11px] font-medium text-ink">Maison Atlas story</span>
                  <span className="block text-[9px] text-slate">10:00 · Posted · Instagram</span>
                </span>
              </div>
            </div>
          )}

          {tab === "approve" && (
            <div key="appr" className="tw-arrive">
              <p className="font-display text-[17px] leading-tight text-ink">Latest from clients</p>
              <p className="text-[10px] text-slate">{ready} approved, ready to post</p>
              <ul className="mt-2 space-y-1.5">
                {feed.map((f, k) => (
                  <li key={k} className="flex items-center gap-2 rounded-[12px] border border-[#ECEBE7] p-1.5">
                    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-[8px]">
                      <Photo shot={f.shot} sizes="36px" alt="" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[11px] font-medium text-ink">{f.client}</span>
                      <span className="block truncate text-[9px] text-slate">
                        {f.what} · {f.when}
                      </span>
                    </span>
                    {f.status === "approved" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setFeed((all) => all.map((x, j) => (j === k ? { ...x, status: "posted" } : x)))
                        }
                        className="h-6 shrink-0 rounded-full bg-ink px-2 text-[9px] font-semibold text-white"
                      >
                        Mark posted
                      </button>
                    ) : (
                      <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold", CHIP[f.status][1])}>
                        {CHIP[f.status][0]}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "profile" && (
            <div key="prof" className="tw-arrive text-center">
              <span className="mx-auto mt-3 block h-14 w-14 overflow-hidden rounded-full ring-4 ring-coral-soft">
                <Photo shot="atelier-window" sizes="56px" alt="" />
              </span>
              <p className="mt-2 text-[13px] font-semibold text-ink">Karim Zaki</p>
              <p className="text-[10px] text-slate">Social media manager</p>
              <ul className="mt-3 space-y-1 text-left text-[11px] text-ink">
                {["Clients", "Publishing", "Connect", "Profile settings"].map((l) => (
                  <li key={l} className="rounded-[10px] bg-canvas px-3 py-2">
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* bottom bar with the raised Create */}
        <nav className="grid shrink-0 grid-cols-5 items-end border-t border-[#ECEBE7] bg-white px-1 pb-4">
          {[TABS[0], TABS[1], null, TABS[2], TABS[3]].map((t) =>
            t === null ? (
              <button
                key="create"
                type="button"
                onClick={() => setSheet(true)}
                className="flex flex-col items-center gap-0.5 text-[9px] text-ink-2"
              >
                <span className="-mt-5 grid h-11 w-11 place-items-center rounded-full bg-ink text-white ring-4 ring-white">
                  <Plus className="h-5 w-5" aria-hidden />
                </span>
                Create
              </button>
            ) : (
              <button
                key={t!.id}
                type="button"
                aria-pressed={tab === t!.id}
                onClick={() => setTab(t!.id)}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 pt-2 text-[9px]",
                  tab === t!.id ? "font-semibold text-ink" : "text-ink-2",
                )}
              >
                {(() => {
                  const I = t!.icon;
                  return <I className="h-[18px] w-[18px]" aria-hidden />;
                })()}
                {t!.label}
                {t!.id === "approve" && ready > 0 && (
                  <span className="absolute right-2 top-1 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-coral-strong px-0.5 text-[8px] font-bold text-white">
                    {ready}
                  </span>
                )}
              </button>
            ),
          )}
        </nav>

        {/* Create sheet */}
        {sheet && (
          <div className="absolute inset-0 z-10 flex items-end bg-ink/40" onClick={() => setSheet(false)}>
            <div className="tw-modal w-full rounded-t-[22px] bg-white p-3.5 pb-6" onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-mist" />
              <p className="text-[13px] font-semibold text-ink">Create a workspace</p>
              <div className="mt-2 h-9 rounded-[10px] border border-mist bg-[#FAFAF8] px-2.5 text-[11px] leading-9 text-slate">
                Brand name
              </div>
              <div className="mt-1.5 h-9 rounded-[10px] border border-mist bg-[#FAFAF8] px-2.5 font-mono text-[10px] leading-9 text-slate">
                /c/your-client
              </div>
              <button
                type="button"
                onClick={() => setSheet(false)}
                className="mt-2.5 h-9 w-full rounded-full bg-coral-strong text-[11px] font-semibold text-white"
              >
                Create workspace
              </button>
            </div>
          </div>
        )}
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
