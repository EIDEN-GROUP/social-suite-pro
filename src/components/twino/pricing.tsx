import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Plan } from "@/lib/workspace";
import type { PublicPricing } from "@/lib/pricing.functions";
import { Container } from "./shared";
import { CONTACT_EMAIL } from "./cta";
import { sitePath, useL, useLocale, type Locale } from "@/lib/i18n";

const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* Card geometry: a folder tab is cut out of the top-right corner. */
const R = 28; // corner radius
const TAB_W = 136;
const TAB_H = 54;

/**
 * Card silhouette with the top-right tab cut out, built from two rounded
 * rectangles and a concave fillet so it works on any background.
 */
function Shape({ fill, grow = 0 }: { fill: string; grow?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute" style={{ inset: -grow }}>
      {/* left block, full height */}
      <div
        className="absolute bottom-0 left-0 top-0"
        style={{ right: TAB_W, background: fill, borderRadius: R }}
      />
      {/* lower block, full width */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{ top: TAB_H, background: fill, borderRadius: R }}
      />
      {/* fill under the left block's rounded top-right corner */}
      <div
        className="absolute"
        style={{ right: TAB_W - R, top: TAB_H, width: R * 2, height: R, background: fill }}
      />
      {/* concave fillet where the tab meets the card */}
      <div
        className="absolute"
        style={{
          right: TAB_W - R,
          top: TAB_H - R,
          width: R,
          height: R,
          background: `radial-gradient(circle at 100% 0, transparent ${R - 0.5}px, ${fill} ${R}px)`,
        }}
      />
    </div>
  );
}

type Row = { label: string; on: boolean };

/** The same rows for every plan, so the cards line up and compare. */
function rows(p: Plan, locale: Locale): Row[] {
  if (locale === "fr")
    return [
      { label: `${p.rooms} ${p.rooms === 1 ? "espace client" : "espaces clients"}`, on: true },
      {
        label:
          p.members == null
            ? "Équipe illimitée"
            : `${p.members} ${p.members === 1 ? "membre d’équipe" : "membres d’équipe"}`,
        on: true,
      },
      {
        label:
          p.review_posts_month != null
            ? `${p.review_posts_month} publications en validation par mois`
            : "Publications en validation illimitées",
        on: true,
      },
      { label: "Liens de validation, sans compte client", on: true },
      { label: "Programmation et publication", on: p.publishing },
      { label: "Statistiques", on: p.analytics },
      { label: "Validation en deux étapes", on: p.two_step },
      { label: "Rapport client mensuel", on: p.client_report },
      { label: "Votre logo sur les liens de validation", on: p.white_label },
      { label: "Espaces supplémentaires", on: p.extra_rooms_allowed },
    ];
  return [
    { label: `${p.rooms} client room${p.rooms === 1 ? "" : "s"}`, on: true },
    { label: p.members == null ? "Unlimited team" : `${p.members} team seat`, on: true },
    {
      label:
        p.review_posts_month != null
          ? `${p.review_posts_month} posts in review a month`
          : "Unlimited posts in review",
      on: true,
    },
    { label: "Review links, no client account", on: true },
    { label: "Schedule and publish", on: p.publishing },
    { label: "Analytics", on: p.analytics },
    { label: "Two-step approval", on: p.two_step },
    { label: "Monthly client report", on: p.client_report },
    { label: "Your logo on review links", on: p.white_label },
    { label: "Add extra rooms", on: p.extra_rooms_allowed },
  ];
}

/** Each plan gets its own paper colour; Studio stays dark as the focal card. */
export const PLAN_META: Record<
  string,
  {
    tab: string;
    tabFr: string;
    dot: string;
    fill: string;
    accent: string;
    blurb: string;
    blurbFr: string;
  }
> = {
  free: {
    tab: "Free for good",
    tabFr: "Gratuit à vie",
    dot: "bg-[#3F78D1]",
    fill: "#E4EEFB",
    accent: "#2F64B8",
    blurb: "Try Twino with one client. Review links carry a small “Reviewed with Twino” note.",
    blurbFr:
      "Essayez Twino avec un client. Les liens de validation portent une petite mention « Validé avec Twino ».",
  },
  solo: {
    tab: "Freelancers",
    tabFr: "Freelances",
    dot: "bg-pending",
    fill: "#FFF0C4",
    accent: "var(--color-pending-ink)",
    blurb: "One person, up to three clients: approve, schedule and publish from one place.",
    blurbFr:
      "Une personne, jusqu’à trois clients : validez, programmez et publiez au même endroit.",
  },
  studio: {
    tab: "Recommended",
    tabFr: "Recommandé",
    dot: "bg-coral",
    fill: "#232322",
    accent: "var(--color-coral-strong)",
    blurb: "Bring the whole team. A teammate checks each post before the client sees it.",
    blurbFr:
      "Toute l’équipe à bord. Un membre de l’équipe relit chaque publication avant votre client.",
  },
  agency: {
    tab: "White label",
    tabFr: "Marque blanche",
    dot: "bg-success",
    fill: "#D8F1E2",
    accent: "var(--color-success-ink)",
    blurb: "Your agency's logo and colour on every review link, for up to 25 clients.",
    blurbFr:
      "Le logo et la couleur de votre agence sur chaque lien de validation, jusqu’à 25 clients.",
  },
};

export function Pricing({ pricing }: { pricing: PublicPricing | null }) {
  const L = useL();
  const locale = useLocale();
  const plans = useMemo(
    () => (pricing?.plans ?? []).filter((p) => p.public).sort((a, b) => a.sort - b.sort),
    [pricing],
  );
  const [yearly, setYearly] = useState(true);
  const grid = plans.filter((p) => p.code !== "network");
  const network = plans.find((p) => p.code === "network");
  if (!grid.length) return null;
  const trial = pricing?.settings?.trial_days ?? 14;
  const extraRoom = pricing?.settings?.extra_room_eur ?? 7;

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="py-10 sm:py-16">
      <Container>
        <div data-reveal="up">
          {/* header */}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="pricing-title"
                className="font-display text-[2.8rem] font-medium leading-none tracking-[-0.04em] text-ink sm:text-[3.6rem]"
              >
                {L("Pricing", "Tarifs")}
              </h2>
              <p className="mt-3 max-w-[440px] text-[15px] text-ink-2">
                {L(
                  `Pay per client room. Every workspace starts with ${trial} days of Studio, no card needed.`,
                  `Vous payez par espace client. Chaque espace de travail démarre avec ${trial} jours de Studio, sans carte bancaire.`,
                )}
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label={L("Billing period", "Période de facturation")}
              className="inline-flex w-fit rounded-full bg-white p-1.5 shadow-[0_1px_2px_rgba(34,34,34,0.06)]"
            >
              {(
                [
                  [true, L("Annual", "Annuel")],
                  [false, L("Monthly", "Mensuel")],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={String(v)}
                  type="button"
                  role="radio"
                  aria-checked={yearly === v}
                  onClick={() => setYearly(v)}
                  className={cn(
                    "h-11 rounded-full px-6 text-[15px] font-medium transition-colors duration-200",
                    yearly === v ? "bg-ink text-white" : "text-ink hover:bg-canvas",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* cards */}
          <div className="tw-plans mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {grid.map((p, i) => (
              <PlanCard
                key={p.code}
                plan={p}
                yearly={yearly}
                hot={p.code === "studio"}
                delay={i * 110}
              />
            ))}
          </div>

          {/* network + add-on */}
          <div className="mt-5 flex flex-col gap-4 rounded-[28px] bg-canvas p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="min-w-0 flex-1">
              <p className="text-[18px] font-semibold text-ink">
                {network
                  ? L(
                      `${network.name}: ${network.rooms}+ client rooms`,
                      `${network.name} : ${network.rooms}+ espaces clients`,
                    )
                  : L("More clients?", "Plus de clients ?")}
              </p>
              <p className="mt-1 text-[14px] text-ink-2">
                {network &&
                  L(
                    `From €${num(network.price_eur)} a month (≈ ${num(network.price_mad)} MAD). `,
                    `À partir de ${num(network.price_eur)} € par mois (≈ ${num(network.price_mad)} MAD). `,
                  )}
                {L(
                  `Extra rooms are €${extraRoom} a month each on Solo and above. Prices exclude VAT; MAD shown is an estimate.`,
                  `Espace supplémentaire : ${extraRoom} € par mois, dès Solo. Prix HT ; le MAD affiché est une estimation.`,
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(L("Twino Network plan", "Formule Twino Network"))}`}
                className="inline-flex h-12 items-center rounded-full border border-ink/15 bg-white px-6 text-[15px] font-medium text-ink transition-colors hover:border-ink"
              >
                {L("Talk to us", "Parlons-en")}
              </a>
              <a
                href={sitePath(locale, "/pricing")}
                className="inline-flex h-12 items-center gap-1.5 px-2 text-[15px] font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink"
              >
                {L("Full comparison", "Comparatif complet")}{" "}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Counts from the previous value to the new one when the period changes. */
function useTween(target: number, ms = 520) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target;
      setV(target);
      return;
    }
    let raf = 0;
    let t0: number | null = null;
    const step = (t: number) => {
      if (t0 === null) t0 = t;
      const k = Math.max(0, Math.min(1, (t - t0) / ms));
      const e = 1 - Math.pow(1 - k, 3);
      const cur = start + (target - start) * e;
      from.current = cur;
      setV(cur);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function PlanCard({
  plan: p,
  yearly,
  hot,
  delay,
}: {
  plan: Plan;
  yearly: boolean;
  hot: boolean;
  delay: number;
}) {
  const L = useL();
  const locale = useLocale();
  const meta = PLAN_META[p.code] ?? {
    tab: p.name,
    tabFr: p.name,
    dot: "bg-slate",
    fill: "#F6F5F2",
    accent: "var(--color-ink)",
    blurb: "",
    blurbFr: "",
  };
  const paid = p.price_mad > 0;
  // Paddle charges EUR (MAD is not a Paddle currency); MAD stays as an estimate.
  const perMonth = yearly && paid ? (p.price_eur * 10) / 12 : p.price_eur;
  const madEstimate = yearly && paid ? (p.price_mad * 10) / 12 : p.price_mad;
  // Yearly = 10 months for 12, so the saving is 2/12 ≈ 17%.
  const tabLabel = hot && yearly ? L("Save 17%", "2 mois offerts") : L(meta.tab, meta.tabFr);
  const shown = useTween(perMonth);

  return (
    <article
      data-reveal="up"
      style={{ ["--d" as string]: `${delay}ms`, ["--accent" as string]: meta.accent }}
      className={cn("tw-plan group relative flex min-w-0", hot && "-m-[7px] p-[7px]")}
    >
      {/* hatched coral frame behind the highlighted card */}
      {hot && <div aria-hidden className="tw-hatch absolute inset-0 rounded-[34px]" />}

      <div className="relative flex w-full flex-col px-5 pb-6 sm:px-6" style={{ paddingTop: 18 }}>
        <Shape fill={meta.fill} />

        {/* the tab */}
        <span
          className={cn(
            "absolute right-0 top-0 z-[1] flex items-center justify-end gap-2 pr-5 text-[13px] font-medium whitespace-nowrap",
            hot ? "text-ink" : "text-ink-2",
          )}
          style={{ width: TAB_W, height: TAB_H }}
        >
          {tabLabel}
          <span className="relative flex h-2 w-2">
            {hot && (
              <span className={cn("tw-ping absolute inset-0 rounded-full", meta.dot)} aria-hidden />
            )}
            <span className={cn("relative h-2 w-2 rounded-full", meta.dot)} />
          </span>
        </span>

        <div className={cn("relative flex flex-1 flex-col", hot ? "text-white" : "text-ink")}>
          <h3
            className="flex items-center text-[24px] font-medium tracking-[-0.02em]"
            style={{ minHeight: TAB_H - 18, paddingRight: TAB_W - 16 }}
          >
            {p.name}
          </h3>

          {/* price */}
          <div className="mt-7 flex flex-wrap items-end gap-x-3 gap-y-2">
            {yearly && paid && (
              <span
                className={cn(
                  "font-display text-[1.9rem] leading-none tracking-[-0.04em] line-through decoration-2",
                  hot ? "text-white/30" : "text-ink/25",
                )}
              >
                {num(p.price_eur)} €
              </span>
            )}
            <span
              className={cn(
                "font-display text-[3.2rem] font-medium leading-none tracking-[-0.05em] tabular-nums",
                hot && "text-coral",
              )}
            >
              {paid ? `€${num(shown)}` : "0"}
            </span>
            <span
              className={cn(
                "basis-full text-[13px] leading-snug",
                hot ? "text-white/60" : "text-slate",
              )}
            >
              {L("EUR / month via Paddle", "EUR / mois via Paddle")} ·{" "}
              {paid
                ? yearly
                  ? L(
                      `€${num(p.price_eur * 10)} billed yearly`,
                      `${num(p.price_eur * 10)} € facturés à l’année`,
                    )
                  : L("billed monthly", "facturé au mois")
                : L("no card needed", "sans carte bancaire")}
            </span>
            {paid && (
              <span
                className={cn("basis-full text-[12px]", hot ? "text-white/45" : "text-slate/70")}
              >
                {L(`≈ ${num(madEstimate)} MAD / month`, `≈ ${num(madEstimate)} MAD / mois`)}
              </span>
            )}
          </div>

          <p
            className={cn(
              "mt-5 min-h-[72px] text-[14px] leading-relaxed",
              hot ? "text-white/70" : "text-ink-2",
            )}
          >
            {L(meta.blurb, meta.blurbFr)}
          </p>

          <div
            aria-hidden
            className={cn(
              "my-6 h-px bg-[length:8px_1px] bg-repeat-x",
              hot
                ? "bg-[linear-gradient(90deg,rgba(255,255,255,0.35)_2px,transparent_2px)]"
                : "bg-[linear-gradient(90deg,rgba(34,34,34,0.25)_2px,transparent_2px)]",
            )}
          />

          <ul className="flex-1 space-y-3.5">
            {rows(p, locale).map((r) => (
              <li key={r.label} className="flex items-center gap-2.5 text-[14px]">
                {r.on ? (
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                  </span>
                ) : (
                  <span className="grid h-6 w-6 shrink-0 place-items-center">
                    <X
                      className={cn("h-4 w-4", hot ? "text-white/40" : "text-ink/35")}
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </span>
                )}
                <span
                  className={
                    r.on ? (hot ? "text-white" : "text-ink") : hot ? "text-white/40" : "text-ink/45"
                  }
                >
                  <span className="sr-only">
                    {r.on ? L("Included: ", "Inclus : ") : L("Not included: ", "Non inclus : ")}
                  </span>
                  {r.label}
                </span>
              </li>
            ))}
          </ul>

          <a href={`/auth?mode=signup&plan=${p.code}`} className="tw-plan-cta mt-8">
            <span>
              {paid
                ? L(`Start ${p.name}`, `Choisir ${p.name}`)
                : L("Start free", "Créer mon espace")}
            </span>
            <span className="tw-plan-knob" aria-hidden>
              <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
            </span>
          </a>
        </div>
      </div>
    </article>
  );
}
