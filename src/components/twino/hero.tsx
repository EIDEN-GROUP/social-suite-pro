import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Recycle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { Doodle } from "./doodle";
import {
  Photo,
  PlatformIcon,
  useInView,
  useReducedMotion,
  type Platform,
  type Shot,
} from "./shared";
import { GhostCta, SplitCta } from "./split-cta";

/* 8s loop. 0 draft · 1-5 each profile gets ticked · 6 comment · 7 approved */
const STEPS = 8;
const STEP_MS = 1000;
const FINAL = 7;

const PROFILES: { shot: Shot; p: Platform | "x" }[] = [
  { shot: "atlas-table", p: "facebook" },
  { shot: "atelier-window", p: "instagram" },
  { shot: "riad-pool", p: "linkedin" },
  { shot: "atlas-tea", p: "x" },
  { shot: "surf-rider", p: "tiktok" },
];

const ORBIT: { p: Platform | "x"; angle: number }[] = [
  { p: "instagram", angle: -48 },
  { p: "tiktok", angle: 8 },
  { p: "facebook", angle: 118 },
  { p: "linkedin", angle: 168 },
  { p: "x", angle: -128 },
];

export function Hero() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const onScreen = useInView(stageRef);
  const playing = onScreen && !reduced;

  useEffect(() => {
    if (reduced) {
      setStep(FINAL);
      return;
    }
    if (!playing) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS), STEP_MS);
    return () => clearInterval(id);
  }, [playing, reduced]);

  const ticked = Math.min(5, step);
  const approved = step >= 7;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative -mt-[68px] overflow-hidden bg-[#FBFAF8] pb-16 pt-[120px] lg:pb-24 lg:pt-[140px]"
    >
      {/* Proof wall: the product's own review board, drifting behind the hero */}
      <ProofWall paused={!playing} />

      <div className="relative mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-4 lg:px-6">
        <div className="relative max-w-[600px]">
          <p className="flex items-center gap-3 text-[14px] text-ink-2">
            <span aria-hidden className="flex -space-x-1.5">
              {(["instagram", "tiktok", "facebook", "linkedin", "x"] as const).map((p) => (
                <span
                  key={p}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(34,34,34,0.25)] ring-2 ring-[#FBFAF8]"
                >
                  <PlatformIcon platform={p} className="h-4 w-4" />
                </span>
              ))}
            </span>
            Reviews for Instagram, TikTok, Facebook, LinkedIn and X
          </p>
          <h1
            id="hero-title"
            data-reveal="lines"
            className="mt-6 text-[2.9rem] font-bold leading-[1] tracking-[-0.045em] text-ink sm:text-[3.75rem] lg:text-[3.6rem] xl:text-[4.3rem]"
          >
            <span className="ln">
              <span>The work is ready.</span>
            </span>
            <span className="ln">
              <span>
                Get it{" "}
                <span className="relative inline-block text-coral-text">
                  approved.
                  <svg
                    aria-hidden
                    viewBox="0 0 300 22"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-[0.22em] w-full text-coral"
                  >
                    <path
                      d="M3 15 C 70 5, 160 4, 297 11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                      pathLength={100}
                      className="tw-draw on"
                      style={{ ["--len" as string]: 100, ["--d" as string]: "700ms" }}
                    />
                  </svg>
                </span>
              </span>
            </span>
          </h1>
          <p className="mt-7 max-w-[480px] text-lg leading-relaxed text-ink-2">
            Your social campaigns, finally out of WhatsApp hell. Present content exactly as it will
            appear. Let clients review, comment and approve, without another login.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <SplitCta href="#product" tone="coral">
              Try Twino
            </SplitCta>
            <GhostCta href="#how">See how it works</GhostCta>
          </div>
          <p className="mt-6 flex items-center gap-2.5 text-[15px] text-ink-2">
            <Check className="h-5 w-5 text-coral-text" strokeWidth={2.5} aria-hidden />
            No client accounts. No endless threads.
          </p>
        </div>

        {/* Stage */}
        <div ref={stageRef} className="relative mx-auto aspect-square w-full max-w-[600px]">
          <Doodle
            kind="arrow"
            className="left-[2%] top-[2%] hidden h-20 w-36 -scale-x-100 rotate-[-12deg] sm:block"
          />
          <Doodle
            kind="loop"
            className="bottom-[-2%] left-[18%] hidden h-10 w-36 sm:block"
            delay={600}
          />

          {/* ring */}
          <div className="absolute inset-[9%] rounded-full bg-[conic-gradient(from_200deg,#FF5A36,#FFB49E,#FFE4DA,#FF8A6B,#FF5A36)] p-[22px] shadow-[0_40px_80px_-40px_rgba(212,61,26,0.6)]">
            <div className="h-full w-full rounded-full bg-[#FFEDE6]" />
          </div>
          <div className="absolute inset-[16%] overflow-hidden rounded-full bg-gradient-to-b from-[#FFDCD1] to-[#FF8A6B]">
            <ArtSlot
              name="hero-person"
              eager
              alt="Agency lead holding a phone"
              className="object-cover object-[50%_20%]"
              fallback={
                <Photo
                  shot="atelier-rail"
                  ratio="45"
                  eager
                  alt="Client reviewing on her phone"
                  className="object-[50%_18%]"
                />
              }
            />
          </div>

          {/* orbiting platforms */}
          <div className={cn("absolute inset-[9%] z-20", !reduced && "tw-orbit")}>
            {ORBIT.map((o) => (
              <span
                key={o.p}
                className="absolute left-1/2 top-1/2"
                style={{
                  transform: `rotate(${o.angle}deg) translate(calc(min(41vw, 246px))) rotate(${-o.angle}deg)`,
                }}
              >
                <span
                  className={cn(
                    "-ml-7 -mt-7 grid h-14 w-14 place-items-center rounded-full bg-white shadow-[var(--shadow-floating)]",
                    !reduced && "tw-orbit-counter",
                  )}
                >
                  <PlatformIcon platform={o.p} className="h-7 w-7" />
                </span>
              </span>
            ))}
          </div>

          {/* Creating card */}
          <div className="absolute left-[-8%] top-[44%] z-10 hidden w-[min(300px,62%)] rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)] sm:block">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-semibold text-ink">Creating</span>
              <span className="inline-flex items-center gap-1 rounded-[8px] bg-canvas px-2 py-1 text-[12px] text-ink-2">
                Winter campaign <ChevronDown className="h-3 w-3" aria-hidden />
              </span>
              <span className="text-[12px] text-slate">for 5 profiles</span>
            </div>
            <div className="mt-3 flex gap-1.5">
              {PROFILES.map((pr, i) => (
                <span key={pr.shot} className="relative">
                  <span
                    className={cn(
                      "block h-10 w-10 overflow-hidden rounded-full ring-2 transition-[box-shadow] duration-300 sm:h-11 sm:w-11",
                      i < ticked ? "ring-success" : "ring-mist",
                    )}
                  >
                    <Photo shot={pr.shot} sizes="44px" alt="" />
                  </span>
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white shadow">
                    <PlatformIcon platform={pr.p} className="h-3 w-3" />
                  </span>
                  {i < ticked && (
                    <span className="tw-stamp absolute -left-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-success-ink text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </span>
                  )}
                </span>
              ))}
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] bg-coral-soft px-2 py-1 text-[12px] font-medium text-coral-text">
              <Recycle className="h-3.5 w-3.5" aria-hidden /> {ticked}/5 ready for review
            </p>
          </div>

          {/* Approval card */}
          <div className="absolute bottom-[2%] right-0 z-10 w-[min(250px,60%)] rounded-[18px] bg-white p-3.5 shadow-[var(--shadow-floating)] sm:right-[-6%]">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 overflow-hidden rounded-full">
                <Photo shot="atelier-portrait" sizes="32px" alt="" />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[12px] font-semibold">Sarah, client</p>
                <p className="text-[11px] text-slate">on Winter campaign</p>
              </div>
            </div>
            <p
              className={cn(
                "mt-2 text-[13px] leading-snug text-ink transition-opacity duration-300",
                step >= 6 ? "opacity-100" : "opacity-40",
              )}
            >
              Love all five. Shipping today?
            </p>
            <div
              className={cn(
                "mt-3 flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors duration-300",
                approved ? "bg-success-soft text-success-ink" : "bg-coral-strong text-white",
              )}
            >
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
              {approved ? "Approved" : "Approve"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const WALL: { shot: Shot; status: "Approved" | "Waiting" | "Changes asked" | "Posted"; p: Platform | "x" }[] = [
  { shot: "atlas-table", status: "Approved", p: "instagram" },
  { shot: "riad-pool", status: "Waiting", p: "facebook" },
  { shot: "surf-rider", status: "Posted", p: "tiktok" },
  { shot: "atelier-window", status: "Approved", p: "instagram" },
  { shot: "atlas-tea", status: "Changes asked", p: "linkedin" },
  { shot: "riad-arch", status: "Approved", p: "x" },
  { shot: "surf-town", status: "Waiting", p: "instagram" },
  { shot: "atelier-rail", status: "Posted", p: "facebook" },
  { shot: "surf-wave", status: "Approved", p: "tiktok" },
  { shot: "riad-tree", status: "Waiting", p: "instagram" },
];
const WALL_TONE = {
  Approved: "bg-success-soft text-success-ink",
  Waiting: "bg-pending-soft text-pending-ink",
  "Changes asked": "bg-danger-soft text-danger-ink",
  Posted: "bg-[#EAF0FC] text-[#2349A3]",
} as const;

/** Rows of post cards with approval states, like the Twino board, softly faded. */
function ProofWall({ paused }: { paused: boolean }) {
  const rows = [0, 3, 6];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_58%,black_74%,black_92%,transparent_100%)] lg:[mask-image:linear-gradient(to_right,transparent_0%,transparent_44%,black_72%,black_100%)]"
    >
      <div className="absolute inset-0 flex -rotate-[4deg] scale-110 flex-col justify-center gap-5 opacity-[0.38] saturate-[0.85] lg:gap-6">
        {rows.map((offset, r) => {
          const items = [...WALL.slice(offset), ...WALL.slice(0, offset)];
          return (
            <div key={r} className="flex w-max gap-5 lg:gap-6">
              <div
                className={cn("flex w-max gap-5 lg:gap-6", !paused && "animate-marquee")}
                style={{
                  animationDuration: `${70 + r * 18}s`,
                  animationDirection: r % 2 ? "reverse" : "normal",
                }}
              >
                {[...items, ...items].map((c, i) => (
                  <div
                    key={i}
                    className="w-[150px] shrink-0 rounded-[18px] border border-[#EEECE7] bg-white p-2 shadow-[0_10px_30px_-18px_rgba(34,34,34,0.25)] lg:w-[170px]"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[12px] bg-canvas">
                      <Photo shot={c.shot} ratio="45" alt="" sizes="170px" />
                      <span className="absolute left-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white/95">
                        <PlatformIcon platform={c.p} className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
                      <span className="h-1.5 w-12 rounded-full bg-mist" />
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          WALL_TONE[c.status],
                        )}
                      >
                        {c.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
