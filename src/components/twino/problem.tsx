import { Check, Mail, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, Photo, Sparks, useReducedMotion, useScrollProgress } from "./shared";

const BUBBLES = [
  { kind: "chat", text: "Can you send the other version?", time: "10:24", offset: "lg:ml-10" },
  { kind: "mail", text: "Which post was this again?", time: "11:07", offset: "" },
  { kind: "chat", text: "I approved the old version...", time: "11:18", offset: "lg:ml-16" },
] as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Problem() {
  const reduced = useReducedMotion();
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  // t runs 0 -> 1 while the panel travels from the lower third to the middle of the screen
  const t = reduced ? 1 : clamp((p - 0.18) / 0.34);
  const arrow = clamp((t - 0.42) / 0.2);
  const count = Math.round(clamp((t - 0.6) / 0.36) * 8);

  return (
    <section aria-labelledby="problem-title" className="pb-6 pt-20 sm:pt-28">
      <Container>
        <h2
          id="problem-title"
          data-reveal="lines"
          className="mx-auto max-w-[1060px] text-center text-[2rem] font-bold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[2.6rem] lg:text-[3rem]"
        >
          <span className="ln">
            <span>Somewhere between &ldquo;Looks good&rdquo;</span>
          </span>
          <span className="ln">
            <span>
              and &ldquo;Approved&rdquo;, campaigns <span className="text-coral">go to die.</span>
            </span>
          </span>
        </h2>

        <div
          ref={ref}
          className="relative mt-12 grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[28px] bg-canvas px-6 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_120px_minmax(0,360px)] lg:gap-4 lg:px-16 lg:py-16"
        >
          <ul className="flex flex-col gap-3" aria-label="Messages from a typical approval">
            {BUBBLES.map((b, i) => {
              const shown = t > i * 0.14;
              const done = count >= (i + 1) * 2.6;
              return (
                <li
                  key={b.text}
                  className={cn(
                    "relative flex w-[280px] max-w-full items-start gap-3 rounded-[16px] bg-white p-3.5 shadow-[var(--shadow-card)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                    b.offset,
                    shown ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0",
                    done && "opacity-60",
                  )}
                >
                  {b.kind === "chat" ? (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
                      <MessageCircle className="h-4 w-4" aria-hidden />
                    </span>
                  ) : (
                    <span className="grid h-8 w-8 shrink-0 place-items-center text-[#3567D6]">
                      <Mail className="h-5 w-5" aria-hidden />
                    </span>
                  )}
                  <p
                    className={cn(
                      "flex-1 text-[15px] leading-snug text-ink",
                      done && "line-through decoration-slate/50",
                    )}
                  >
                    {b.text}
                  </p>
                  <span className="self-end font-mono text-xs text-slate">{b.time}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-success-ink text-white transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)]",
                      done ? "scale-100" : "scale-0",
                    )}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </li>
              );
            })}
          </ul>

          {/* Coral arrow, drawn by scroll */}
          <svg
            viewBox="0 0 120 60"
            aria-hidden
            className="mx-auto hidden h-[60px] w-[120px] text-coral lg:block"
          >
            <path
              d="M6 44 C 34 8, 78 6, 104 30"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={100 - arrow * 100}
            />
            <path
              d="M90 31 L106 32 L103 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={arrow > 0.95 ? 1 : 0}
              className="transition-opacity duration-200"
            />
          </svg>

          <div
            className={cn(
              "rounded-[20px] bg-white p-5 shadow-[var(--shadow-floating)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
              count === 8 ? "lg:scale-[1.03]" : "scale-100",
            )}
          >
            <div className="flex items-center gap-3">
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-[12px]">
                <Photo shot="atelier-portrait" sizes="48px" alt="" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold leading-tight">Summer Campaign</p>
                <p className="text-sm text-slate">8 posts</p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-300",
                  count === 8
                    ? "bg-success-soft text-success-ink"
                    : "bg-pending-soft text-pending-ink",
                )}
              >
                {count === 8 ? "Approved" : "In review"}
              </span>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                <div
                  className="h-full rounded-full bg-success transition-[width] duration-300"
                  style={{ width: `${(count / 8) * 100}%` }}
                />
              </div>
              <span className="w-12 text-right font-mono text-sm tabular-nums text-ink-2">
                {count} / 8
              </span>
            </div>
          </div>

          <Sparks className="absolute right-8 top-6 hidden h-10 w-10 lg:block" />
        </div>
      </Container>
    </section>
  );
}
