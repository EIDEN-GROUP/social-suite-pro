import { useId, useMemo, useState } from "react";
import { ArrowRight, Check, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/workspace";
import type { PublicPricing } from "@/lib/pricing.functions";
import { Container } from "./shared";
import { CONTACT_EMAIL } from "./cta";

const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const MAX = 60;

type Pick = { plan: Plan; monthly: number; extra: number; from: boolean };

/**
 * Cheapest plan that really fits `rooms` clients (extra rooms included).
 * Ties go to the bigger plan, since it gives more for the same price.
 */
function pickPlan(plans: Plan[], rooms: number, team: boolean, extraRoom: number): Pick | null {
  let best: Pick | null = null;
  for (const p of plans) {
    if (team && p.members === 1) continue;
    let monthly: number;
    let extra = 0;
    let from = false;
    if (p.code === "network") {
      if (rooms <= 25) continue;
      monthly = p.price_mad;
      from = true;
    } else if (rooms <= (p.rooms ?? 0)) {
      monthly = p.price_mad;
    } else if (p.extra_rooms_allowed) {
      extra = rooms - (p.rooms ?? 0);
      monthly = p.price_mad + extra * extraRoom;
    } else continue;
    if (!best || monthly <= best.monthly) best = { plan: p, monthly, extra, from };
  }
  return best;
}

/** One-line reason a plan is for someone: what it adds over the one before. */
const ROLE: Record<string, string> = {
  free: "Try it with one client",
  solo: "Freelancers, solo managers",
  studio: "Small teams, two-step approval",
  agency: "Your brand on every link",
  network: "Groups and multi-brand teams",
};

export function Pricing({ pricing }: { pricing: PublicPricing | null }) {
  const plans = useMemo(
    () => (pricing?.plans ?? []).filter((p) => p.public).sort((a, b) => a.sort - b.sort),
    [pricing],
  );
  const extraRoom = pricing?.settings?.extra_room_mad ?? 79;
  const [rooms, setRooms] = useState(6);
  const [team, setTeam] = useState(true);
  const [yearly, setYearly] = useState(false);
  const sliderId = useId();

  const pick = useMemo(
    () => pickPlan(plans, rooms, team, extraRoom),
    [plans, rooms, team, extraRoom],
  );
  if (!plans.length || !pick) return null;

  const shown = yearly ? (pick.monthly * 10) / 12 : pick.monthly;
  const perClient = pick.monthly ? shown / rooms : 0;
  const fill = ((rooms - 1) / (MAX - 1)) * 100;

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="py-10 sm:py-16">
      <Container>
        <div
          data-reveal="up"
          className="relative overflow-hidden rounded-[32px] bg-ink px-5 py-10 text-white sm:px-10 sm:py-14 lg:px-14 lg:py-16"
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
            {/* ---------------- the counter ---------------- */}
            <div className="flex min-w-0 flex-col">
              <p className="font-mono text-xs uppercase tracking-[0.08em] text-white/55">Pricing</p>
              <h2
                id="pricing-title"
                className="mt-3 max-w-[520px] text-[2rem] font-semibold leading-[1.05] sm:text-[2.5rem] lg:text-[3rem]"
              >
                You pay for the clients you handle. That&rsquo;s it.
              </h2>

              <label
                htmlFor={sliderId}
                className="mt-10 block text-[15px] font-medium text-white/75"
              >
                How many clients do you handle?
              </label>
              <div className="mt-2 flex items-end gap-4">
                <output
                  htmlFor={sliderId}
                  aria-live="polite"
                  className="font-display text-[6.5rem] font-bold leading-[0.85] tracking-[-0.06em] tabular-nums sm:text-[8.5rem]"
                >
                  <span key={rooms} className="tw-tick inline-block">
                    {rooms}
                  </span>
                </output>
                <span className="pb-3 text-[17px] text-white/70">
                  client{rooms === 1 ? "" : "s"}
                  {rooms === MAX ? "+" : ""}
                </span>
              </div>

              <input
                id={sliderId}
                type="range"
                min={1}
                max={MAX}
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
                className="tw-range mt-6 w-full"
                style={{ ["--fill" as string]: `${fill}%` }}
              />
              <div className="mt-2 flex justify-between font-mono text-[11px] text-white/45">
                <span>1</span>
                <span>10</span>
                <span>25</span>
                <span>{MAX}+</span>
              </div>

              <div className="mt-8 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={team}
                  onClick={() => setTeam((t) => !t)}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition-colors",
                    team
                      ? "border-white bg-white text-ink"
                      : "border-white/25 text-white hover:border-white/60",
                  )}
                >
                  <Users className="h-4 w-4" aria-hidden />
                  {team ? "With a team" : "Just me"}
                </button>
                <div
                  role="radiogroup"
                  className="inline-flex rounded-full border border-white/25 p-1"
                >
                  {(
                    [
                      [false, "Monthly"],
                      [true, "Yearly, 2 months free"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={yearly === v}
                      onClick={() => setYearly(v)}
                      className={cn(
                        "h-9 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
                        yearly === v ? "bg-white text-ink" : "text-white/75 hover:text-white",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-auto hidden pt-10 text-[13px] leading-relaxed text-white/50 lg:block">
                Prices in MAD, excluding VAT. Every new workspace starts with 14 days of Studio, no
                card needed.
              </p>
            </div>

            {/* ---------------- the tickets ---------------- */}
            <div className="flex min-w-0 flex-col gap-2.5">
              {plans.map((p) => {
                const on = p.code === pick.plan.code;
                const blocked = team && p.members === 1;
                const tooSmall =
                  p.code !== "network" && !p.extra_rooms_allowed && rooms > (p.rooms ?? 0);
                return (
                  <article
                    key={p.code}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "relative overflow-hidden rounded-[22px] transition-[background-color,color,transform,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                      on
                        ? "bg-coral-strong text-white lg:-translate-x-3"
                        : "bg-white/[0.06] text-white",
                      !on && (blocked || tooSmall) && "opacity-45",
                    )}
                  >
                    <div className="flex items-center gap-4 px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline gap-2.5">
                          <span className="text-[18px] font-semibold">{p.name}</span>
                          <span
                            className={cn(
                              "truncate text-[13px]",
                              on ? "text-white/85" : "text-white/55",
                            )}
                          >
                            {ROLE[p.code] ?? ""}
                          </span>
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-[13px]",
                            on ? "text-white/85" : "text-white/50",
                          )}
                        >
                          {p.code === "network" ? `${p.rooms}+` : p.rooms} client room
                          {p.rooms === 1 ? "" : "s"} ·{" "}
                          {p.members == null ? "unlimited team" : "1 seat"}
                        </p>
                      </div>
                      <p className="shrink-0 text-right font-display tabular-nums">
                        {p.code === "network" && (
                          <span className="mr-1 font-sans text-[12px] opacity-70">from</span>
                        )}
                        <span className="text-[22px] font-bold tracking-[-0.03em]">
                          {num(yearly ? (p.price_mad * 10) / 12 : p.price_mad)}
                        </span>
                        <span className="ml-1 font-sans text-[12px] opacity-70">MAD</span>
                      </p>
                    </div>

                    {/* expanded body of the chosen ticket */}
                    <div
                      className={cn(
                        "grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                        on ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="border-t border-dashed border-white/35 px-5 pb-5 pt-4">
                          <div className="flex flex-wrap items-end justify-between gap-4">
                            <div>
                              <p className="text-[13px] text-white/85">
                                {pick.from ? "From" : "Your month"}
                                {pick.extra > 0 &&
                                  ` · ${p.name} + ${pick.extra} extra room${pick.extra === 1 ? "" : "s"}`}
                              </p>
                              <p className="font-display text-[2.6rem] font-bold leading-none tracking-[-0.04em] tabular-nums">
                                {num(shown)}
                                <span className="ml-1.5 font-sans text-[15px] font-medium">
                                  MAD
                                </span>
                              </p>
                            </div>
                            {pick.monthly > 0 && !pick.from && (
                              <p className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold tabular-nums">
                                {num(perClient)} MAD per client
                              </p>
                            )}
                          </div>
                          <p className="mt-3 text-[13px] text-white/85">
                            {yearly && pick.monthly > 0
                              ? `${num(pick.monthly * 10)} MAD billed once a year.`
                              : pick.monthly > 0
                                ? "Billed monthly, excluding VAT."
                                : "Free for good, with 20 posts in review a month."}
                          </p>
                          <a
                            href={
                              pick.plan.code === "network"
                                ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Twino Network plan")}`
                                : `/auth?mode=signup&plan=${pick.plan.code}`
                            }
                            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
                          >
                            {pick.plan.code === "network"
                              ? "Talk to us"
                              : pick.plan.code === "free"
                                ? "Start free"
                                : `Start with ${pick.plan.name}`}
                            <ArrowRight className="h-4 w-4" aria-hidden />
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-[13px] text-white/60">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-coral" strokeWidth={2.5} aria-hidden />
                  Clients never need an account
                </span>
                <a
                  href="/pricing"
                  className="inline-flex items-center gap-1 font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white"
                >
                  Compare every plan <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              </div>
              <p className="px-1 text-[12px] text-white/45 lg:hidden">
                Prices in MAD, excluding VAT. 14 days of Studio to start, no card needed.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
