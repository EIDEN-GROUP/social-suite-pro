import { useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Doodle } from "./doodle";
import { Container, Photo, useInView, useReducedMotion } from "./shared";
import { SplitCta } from "./split-cta";

/** TODO(owner): confirm the real inbox before launch. */
export const CONTACT_EMAIL = "hello@twino.ma";

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  "Set up our approval room",
)}&body=${encodeURIComponent("Hi Twino,\n\nWe'd like to set up an approval room for our agency.\n\nAgency:\nNumber of clients:\n")}`;

/* The story, one beat per step (1.2s each):
   0-3  the old way: messages pile up in a chat
   4    the agency sends a Twino review link
   5    the client approves everything
   6-8  the thread folds into one approved campaign card */
const CHAT = [
  { me: false, text: "Which version is the final one?", time: "10:24" },
  { me: true, text: "The one from Tuesday, I think", time: "10:31" },
  { me: false, text: "Can you resend it? I can't find it", time: "11:02" },
  { me: false, text: "I approved the old caption, not this one", time: "11:18" },
];
const STEPS = 10;
const FINAL = 8;

function useStory() {
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) {
      setI(FINAL);
      return;
    }
    if (!live) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % STEPS), 1200);
    return () => clearInterval(id);
  }, [live, reduced]);
  return [ref, i] as const;
}

function Story() {
  const [ref, i] = useStory();
  const folded = i >= 6;

  return (
    <div ref={ref} aria-hidden className="relative mx-auto h-[460px] w-full max-w-[400px]">
      {/* Phone-style chat */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 overflow-hidden rounded-[28px] bg-[#ECE5DD] p-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
          folded ? "scale-[0.92] opacity-40 blur-[2px]" : "scale-100 opacity-100",
        )}
      >
        <div className="flex items-center gap-2.5 rounded-[18px] bg-white/80 px-3 py-2">
          <span className="h-8 w-8 overflow-hidden rounded-full">
            <Photo shot="atelier-window" sizes="32px" alt="" />
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-ink">Leila, Atelier Nacre</p>
            <p className="text-[11px] text-slate">{i < 4 ? "typing…" : "online"}</p>
          </div>
        </div>

        <div className="mt-3 flex min-h-[330px] flex-col gap-2 px-1">
          {CHAT.map((m, k) =>
            i >= k ? (
              <div
                key={k}
                className={cn(
                  "tw-arrive max-w-[82%] rounded-[14px] px-3 py-2 text-[13px] leading-snug text-ink shadow-[0_1px_1px_rgba(0,0,0,0.08)]",
                  m.me
                    ? "self-end rounded-tr-[4px] bg-[#D9FDD3]"
                    : "self-start rounded-tl-[4px] bg-white",
                )}
              >
                {m.text}
                <span className="ml-2 inline-flex items-center gap-0.5 align-bottom font-mono text-[10px] text-slate">
                  {m.time}
                  {m.me && <CheckCheck className="h-3 w-3 text-[#53bdeb]" />}
                </span>
              </div>
            ) : null,
          )}

          {i >= 4 && (
            <div className="tw-arrive max-w-[86%] self-end overflow-hidden rounded-[14px] rounded-tr-[4px] bg-[#D9FDD3] p-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
              <div className="flex items-center gap-2 rounded-[10px] bg-white/80 p-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] bg-coral-strong text-white">
                  <Link2 className="h-4 w-4" />
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-[12px] font-semibold text-ink">Winter campaign · 9 posts</p>
                  <p className="truncate font-mono text-[11px] text-slate">
                    twino.ma/review/winter
                  </p>
                </div>
              </div>
              <p className="px-1.5 pb-0.5 pt-1.5 text-[13px] text-ink">
                Everything is in here, one link.
              </p>
            </div>
          )}

          {i >= 5 && (
            <div className="tw-arrive max-w-[82%] self-start rounded-[14px] rounded-tl-[4px] bg-white px-3 py-2 text-[13px] text-ink shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
              Approved all 9. That was easy.
            </div>
          )}
        </div>
      </div>

      {/* The thread folds into one approved card */}
      <div
        className={cn(
          "absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-[24px] bg-white p-5 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.75)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
          folded
            ? "translate-y-[-50%] scale-100 opacity-100"
            : "translate-y-[-30%] scale-90 opacity-0",
        )}
      >
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 grid-cols-3 gap-[2px] overflow-hidden rounded-[12px]">
            {(
              [
                "atlas-table",
                "atelier-window",
                "riad-pool",
                "atlas-tea",
                "atelier-portrait",
                "riad-arch",
                "surf-town",
                "atelier-rail",
                "surf-wave",
              ] as const
            ).map((s) => (
              <Photo key={s} shot={s} sizes="20px" alt="" />
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-heading text-[18px] font-bold leading-tight text-ink">
              Winter campaign
            </p>
            <p className="text-[13px] text-slate">Approved by Leila · today 11:42</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full rounded-full bg-success transition-[width] duration-1000 ease-[cubic-bezier(.16,1,.3,1)]"
              style={{ width: folded ? "100%" : "0%", transitionDelay: folded ? "250ms" : "0ms" }}
            />
          </div>
          <span className="font-mono text-sm tabular-nums text-ink">9/9</span>
        </div>
        {i >= 7 && (
          <span className="tw-stamp absolute -right-3 -top-4 inline-flex rotate-[-8deg] items-center gap-1.5 rounded-[10px] border-2 border-success-ink bg-white px-3 py-1.5 font-heading text-[15px] font-bold uppercase tracking-wide text-success-ink shadow-[var(--shadow-card)]">
            <Check className="h-4 w-4" strokeWidth={3} /> Approved
          </span>
        )}
      </div>
    </div>
  );
}

export function FinalCta() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="pb-10 pt-8 sm:pt-12">
      <Container>
        <div
          data-reveal="wipe"
          className="relative grid grid-cols-1 items-center gap-12 overflow-hidden rounded-[32px] bg-ink px-7 py-14 sm:px-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-16 lg:py-20"
        >
          {/* coral wash behind the story, so the right side has depth */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-1/2 hidden h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-coral-strong/25 blur-[90px] lg:block"
          />
          <Doodle kind="sparks" tone="coral" className="right-8 top-8 h-14 w-14" />
          <Doodle
            kind="loop"
            tone="coral"
            className="bottom-8 left-[48%] hidden h-10 w-36 lg:block"
            delay={700}
          />

          <div className="relative">
            <h2
              id="cta-title"
              data-reveal="lines"
              className="text-[2.4rem] font-bold leading-[0.98] tracking-[-0.045em] text-white sm:text-[3.6rem] lg:text-[4.2rem]"
            >
              <span className="ln">
                <span>Your clients are still</span>
              </span>
              <span className="ln">
                <span>approving content</span>
              </span>
              <span className="ln">
                <span>in WhatsApp.</span>
              </span>
              <span className="ln">
                <span className="text-coral">You don&rsquo;t have to.</span>
              </span>
            </h2>
            <p className="mt-8 text-lg text-white/85">Give every campaign a room of its own.</p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <SplitCta href={MAILTO} tone="coral">
                Let&rsquo;s set up your approval room
              </SplitCta>
              <p className="text-sm text-white/70">Opens your email app, message ready to send.</p>
            </div>
          </div>

          <div className="relative">
            <Story />
          </div>
        </div>
      </Container>
    </section>
  );
}
