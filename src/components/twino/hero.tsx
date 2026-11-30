import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Eye,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  btn,
  Container,
  Photo,
  PlatformIcon,
  Sparks,
  useFitScale,
  useInView,
  useReducedMotion,
} from "./shared";
import { ArtSlot, Hills } from "./art";
import { SplitCta } from "./split-cta";

/* 8 s loop: when each step starts (ms). */
const STEPS = [0, 1200, 2600, 4200, 5000, 7400] as const;
const LOOP = 8000;
const FINAL = 4;

/* Fixed design size of the composition; it scales down to fit narrower screens. */
const W = 560;
const H = 440;

export function Hero() {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const [fitRef, scale] = useFitScale<HTMLDivElement>(W);
  const stageRef = useRef<HTMLDivElement>(null);
  const onScreen = useInView(stageRef);
  const playing = onScreen && !paused && !reduced;

  useEffect(() => {
    if (reduced) {
      setStep(FINAL);
      return;
    }
    if (!playing) return;
    let timers: number[] = [];
    const run = () => {
      timers = STEPS.map((t, i) => window.setTimeout(() => setStep(i), t));
      timers.push(window.setTimeout(run, LOOP));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, [playing, reduced]);

  const stage = step >= 4 ? 2 : step >= 1 ? 1 : 0; // draft, review, approved
  const approved = step === 4;
  const showSarah = (step >= 1 && step < 5) || approved;
  const showMehdi = (step >= 2 && step < 5) || approved;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative -mt-[62px] overflow-hidden bg-[#3E6B57] pt-[96px]"
    >
      {/* Scene: generated art when present, drawn clay hills until then */}
      <div className="absolute inset-0">
        <ArtSlot
          name="hero-scene"
          eager
          alt=""
          className="object-[28%_30%] lg:object-[50%_35%]"
          fallback={<Hills />}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-b from-transparent via-[#2f5644]/85 via-35% to-[#2a4f3e] lg:h-[55%] lg:via-[#2f5644]/60 lg:via-50%"
        />
      </div>

      <Container className="relative">
        {/* Composition */}
        <div ref={fitRef} className="w-full lg:ml-auto lg:max-w-[540px]">
          <div
            ref={stageRef}
            className="relative mx-auto"
            style={{ width: W * scale, height: H * scale }}
          >
            <div
              className="absolute left-0 top-0 origin-top-left"
              style={{ width: W, height: H, transform: `scale(${scale})` }}
            >
              <StatusRail stage={stage} />

              {/* Reel card, tilted behind */}
              <div className="absolute left-2 top-[124px] h-[228px] w-[146px] -rotate-[7deg] overflow-hidden rounded-[18px] border-4 border-white bg-canvas shadow-[var(--shadow-floating)]">
                <Photo shot="riad-tree" ratio="45" eager alt="Reel cover: New Collection" />
                <span className="absolute left-2 top-2 rounded-full bg-ink/80 px-2 py-0.5 font-mono text-[11px] text-white">
                  0:15
                </span>
                <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink/60 text-white">
                  <Play className="h-4 w-4 translate-x-px fill-current" aria-hidden />
                </span>
                <p className="absolute bottom-3 left-3 font-heading text-[19px] font-bold leading-[0.95] tracking-[-0.02em] text-white">
                  New
                  <br />
                  Collection
                </p>
              </div>

              {/* Instagram post */}
              <div className="absolute left-[138px] top-[86px] w-[228px] rounded-[18px] border border-mist bg-white p-3 shadow-[var(--shadow-floating)]">
                <div className="flex items-center justify-between px-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold">
                    <PlatformIcon platform="instagram" className="h-[18px] w-[18px]" />
                    Instagram
                  </span>
                  <Bookmark className="h-4 w-4 text-ink-2" aria-hidden />
                </div>
                <div className="mt-2.5 flex items-center gap-2 px-0.5">
                  <span className="h-7 w-7 overflow-hidden rounded-full">
                    <Photo shot="atelier-window" sizes="28px" eager alt="" />
                  </span>
                  <div className="flex-1 leading-tight">
                    <p className="text-[12px] font-semibold">atelier.nacre</p>
                    <p className="text-[11px] text-slate">Sponsored</p>
                  </div>
                  <MoreHorizontal className="h-4 w-4 text-ink-2" aria-hidden />
                </div>
                <div className="mt-2.5 aspect-[4/3] overflow-hidden rounded-[6px] bg-canvas">
                  <Photo shot="atelier-portrait" eager sizes="236px" className="object-[50%_20%]" />
                </div>
                <div className="mt-2.5 flex items-center gap-3 px-0.5 text-ink">
                  <Heart className="h-[18px] w-[18px]" aria-hidden />
                  <MessageCircle className="h-[18px] w-[18px]" aria-hidden />
                  <Send className="h-[18px] w-[18px]" aria-hidden />
                  <Bookmark className="ml-auto h-[18px] w-[18px]" aria-hidden />
                </div>
                <p className="mt-2 px-0.5 text-[12px] leading-snug text-ink">
                  <span className="font-semibold">atelier.nacre</span>{" "}
                  {showMehdi
                    ? "Winter drop is here. Same energy."
                    : "Winter drop is here. New pieces, bold colours, same energy."}{" "}
                  <span className="text-[#00376B]">#WinterDrop</span>
                </p>
              </div>

              {/* Comments + approval */}
              <div className="absolute right-0 top-[118px] w-[214px] rounded-[18px] border border-mist bg-white p-4 shadow-[var(--shadow-floating)]">
                <p className="text-[13px] font-semibold">
                  Comments ({Number(showSarah) + Number(showMehdi)})
                </p>
                <div className="mt-3 min-h-[118px] space-y-3">
                  <Comment
                    show={showSarah}
                    initial="S"
                    who="Sarah (Client)"
                    when="2h ago"
                    text="Can we try a shorter caption? Otherwise looks great!"
                  />
                  <Comment
                    show={showMehdi}
                    initial="M"
                    who="Mehdi (Agency)"
                    when="1h ago"
                    text="Done! Updated the caption."
                  />
                </div>
                <div
                  className={cn(
                    "mt-3 flex h-11 items-center justify-between rounded-[12px] px-3 text-sm font-semibold transition-[background-color,color,transform] duration-200",
                    approved ? "bg-success-soft text-success-ink" : "bg-coral-strong text-white",
                    step === 4 && "scale-[0.97]",
                  )}
                  aria-hidden
                >
                  <span className="inline-flex items-center gap-2">
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                    {approved ? "Approved" : "Approve"}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-70" />
                </div>
                {/* Cursor */}
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className={cn(
                    "pointer-events-none absolute bottom-3 left-[46%] h-6 w-6 drop-shadow transition-[opacity,transform] duration-[600ms] ease-[cubic-bezier(.2,0,0,1)]",
                    step === 3 || step === 4
                      ? "translate-x-0 translate-y-0 opacity-100"
                      : "translate-x-16 translate-y-12 opacity-0",
                    step === 4 && "scale-90",
                  )}
                >
                  <path
                    d="M5 3l14 8-6 1.5L10 19z"
                    fill="#222222"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <Sparks className="absolute right-0 top-[64px] h-12 w-12" />
            </div>
          </div>
          {!reduced && (
            <div className="mx-auto flex justify-end" style={{ width: W * scale }}>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex h-10 items-center gap-2 rounded-btn bg-white/70 px-3 text-sm text-ink-2 backdrop-blur-sm hover:bg-white hover:text-ink"
                aria-label={paused ? "Play the approval animation" : "Pause the approval animation"}
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {paused ? "Play" : "Pause"}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 pb-36 pt-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-10 lg:pb-40 lg:pt-10">
          <h1
            id="hero-title"
            data-reveal="lines"
            className="text-[2.75rem] font-bold leading-[1] tracking-[-0.04em] text-white sm:text-[3.75rem] lg:text-[4rem] xl:text-[4.6rem]"
          >
            <span className="ln">
              <span>The work is ready.</span>
            </span>
            <span className="ln">
              <span>
                Get it{" "}
                <span className="relative inline-block">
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
          <div className="lg:pb-2">
            <p className="max-w-[440px] text-lg leading-relaxed text-white/90">
              Your social campaigns, finally out of WhatsApp hell. Present content exactly as it
              will appear. Let clients review, comment and approve, without another login.
            </p>
            <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <SplitCta href="#product" tone="coral">
                Try the simulator
              </SplitCta>
              <a
                href="#how"
                className="tw-nudge inline-flex h-14 items-center justify-center gap-2 rounded-[16px] bg-white px-6 text-[15px] font-semibold text-ink transition-[background-color,transform] duration-150 hover:bg-cream active:scale-[0.98]"
              >
                See how it works <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
            <p className="mt-5 flex items-center gap-2.5 text-[15px] text-white/90">
              <Check className="h-5 w-5 text-[#FFB4A1]" strokeWidth={2.5} aria-hidden />
              No client accounts. No endless threads.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Comment({
  show,
  initial,
  who,
  when,
  text,
}: {
  show: boolean;
  initial: string;
  who: string;
  when: string;
  text: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2 transition-[opacity,transform] duration-200",
        show ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
      )}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-canvas text-[12px] font-semibold text-ink">
        {initial}
      </span>
      <div className="min-w-0">
        <p className="flex items-baseline justify-between gap-2 text-[12px]">
          <span className="font-semibold">{who}</span>
          <span className="shrink-0 text-[11px] text-slate">{when}</span>
        </p>
        <p className="mt-0.5 text-[12px] leading-snug text-ink-2">{text}</p>
      </div>
    </div>
  );
}

function StatusRail({ stage }: { stage: number }) {
  const items = [
    { label: "Draft", icon: Pencil },
    { label: "Review", icon: Eye },
    { label: "Approved", icon: Check },
  ];
  return (
    <ol
      className="absolute left-[150px] right-[36px] top-0 flex items-start justify-between"
      aria-label="Post status"
    >
      {items.map((it, i) => {
        const current = stage === i;
        const done = i === 2 && stage === 2;
        return (
          <li key={it.label} className="relative flex flex-1 items-start last:flex-none">
            <div
              className="flex w-[72px] flex-col items-center"
              aria-current={current ? "step" : undefined}
            >
              <span
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-full border transition-colors duration-300",
                  done
                    ? "border-success bg-success text-white"
                    : current
                      ? "border-ink bg-white text-ink"
                      : "border-mist bg-white text-slate",
                )}
              >
                <it.icon className="h-[18px] w-[18px]" strokeWidth={done ? 3 : 2} aria-hidden />
              </span>
              <span
                className={cn(
                  "mt-1.5 rounded-full px-2 py-0.5 text-[13px] transition-colors duration-300",
                  done
                    ? "bg-success-soft font-semibold text-success-ink"
                    : current
                      ? "font-semibold text-ink"
                      : "text-slate",
                )}
              >
                {it.label}
              </span>
            </div>
            {i < 2 && (
              <span aria-hidden className="mt-5 flex flex-1 items-center px-2 text-slate">
                <span className="h-px flex-1 bg-slate/60" />
                <svg viewBox="0 0 8 8" className="h-2 w-2">
                  <path d="M0 0l8 4-8 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
                </svg>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
