import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Recycle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import {
  Photo,
  PlatformIcon,
  useInView,
  useReducedMotion,
  type Platform,
  type Shot,
} from "./shared";
import { GhostCta, SplitCta } from "./split-cta";
import { useL } from "@/lib/i18n";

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
  const L = useL();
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
      className="relative -mt-[68px] overflow-hidden bg-white pb-24 pt-[120px] lg:pb-28 lg:pt-[140px]"
    >
      {/* A quiet ticker of real-looking review moments along the bottom edge */}
      <ReviewTicker paused={!playing} />

      <div className="relative mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-14 px-4 sm:px-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] xl:gap-4 lg:px-6">
        <div className="relative max-w-[600px]">
          <p className="flex items-center gap-3 text-[14px] text-ink-2">
            <span aria-hidden className="flex -space-x-1.5">
              {(["instagram", "tiktok", "facebook", "linkedin", "x"] as const).map((p) => (
                <span
                  key={p}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-[0_2px_8px_-2px_rgba(34,34,34,0.25)] ring-2 ring-white"
                >
                  <PlatformIcon platform={p} className="h-4 w-4" />
                </span>
              ))}
            </span>
            {L(
              "Reviews for Instagram, TikTok, Facebook, LinkedIn and X",
              "Validation pour Instagram, TikTok, Facebook, LinkedIn et X",
            )}
          </p>
          <h1
            id="hero-title"
            data-reveal="lines"
            className="mt-6 text-[2.9rem] font-bold leading-[1] tracking-[-0.045em] text-ink sm:text-[3.75rem] lg:text-[3.6rem] xl:text-[4.3rem]"
          >
            <span className="ln">
              <span>{L("The work is ready.", "Le contenu est prêt.")}</span>
            </span>
            <span className="ln">
              <span>
                {L("Get it", "Faites-le")}{" "}
                <span className="relative inline-block text-coral-text">
                  {L("approved.", "valider.")}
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
            {L(
              "Your social campaigns, finally out of WhatsApp hell. Present content exactly as it will appear. Let clients review, comment and approve, without an account.",
              "Fini les validations perdues dans WhatsApp. Montrez chaque publication telle qu’elle sera en ligne ; vos clients commentent et valident, sans créer de compte.",
            )}
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <SplitCta href="/auth?mode=signup" tone="coral">
              {L("Start free", "Commencer gratuitement")}
            </SplitCta>
            <GhostCta href="#how">{L("See how it works", "Voir comment ça marche")}</GhostCta>
          </div>
          <p className="mt-6 flex items-center gap-2.5 text-[15px] text-ink-2">
            <Check className="h-5 w-5 text-coral-text" strokeWidth={2.5} aria-hidden />
            {L(
              "No client accounts. No endless threads.",
              "Pas de compte client. Pas de fils sans fin.",
            )}
          </p>
        </div>

        {/* Stage */}
        <div
          ref={stageRef}
          className="relative mx-auto aspect-square w-full max-w-[600px] xl:max-w-[520px] 2xl:max-w-[600px]"
        >
          {/* ring */}
          <div className="absolute inset-[9%] rounded-full bg-[conic-gradient(from_200deg,#FF5A36,#FFB49E,#FFE4DA,#FF8A6B,#FF5A36)] p-[22px] shadow-[0_40px_80px_-40px_rgba(212,61,26,0.6)]">
            <div className="h-full w-full rounded-full bg-[#FFEDE6]" />
          </div>
          <div className="absolute inset-[16%] overflow-hidden rounded-full bg-gradient-to-b from-[#FFDCD1] to-[#FF8A6B]">
            <ArtSlot
              name="hero-person"
              eager
              alt={L("Agency lead holding a phone", "Responsable d’agence, téléphone en main")}
              className="object-cover object-[50%_20%]"
              fallback={
                <Photo
                  shot="atelier-rail"
                  ratio="45"
                  eager
                  alt={L(
                    "Client reviewing on her phone",
                    "Cliente qui valide depuis son téléphone",
                  )}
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
                  transform: `rotate(${o.angle}deg) translate(calc(min(41vw, 246px, 21.5vw + 60px))) rotate(${-o.angle}deg)`,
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
              <span className="font-semibold text-ink">{L("Creating", "Création")}</span>
              <span className="inline-flex items-center gap-1 rounded-[8px] bg-canvas px-2 py-1 text-[12px] text-ink-2">
                {L("Winter campaign", "Campagne d’hiver")}{" "}
                <ChevronDown className="h-3 w-3" aria-hidden />
              </span>
              <span className="text-[12px] text-slate">
                {L("for 5 profiles", "pour 5 profils")}
              </span>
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
              <Recycle className="h-3.5 w-3.5" aria-hidden /> {ticked}/5{" "}
              {L("ready for review", "prêts à valider")}
            </p>
          </div>

          {/* Approval card */}
          <div className="absolute bottom-[2%] right-0 z-10 w-[min(250px,60%)] rounded-[18px] bg-white p-3.5 shadow-[var(--shadow-floating)] sm:right-[-6%] xl:right-[-1%] 2xl:right-[-6%]">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 overflow-hidden rounded-full">
                <Photo shot="atelier-portrait" sizes="32px" alt="" />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[12px] font-semibold">{L("Sarah, client", "Sarah, cliente")}</p>
                <p className="text-[11px] text-slate">
                  {L("on Winter campaign", "sur Campagne d’hiver")}
                </p>
              </div>
            </div>
            <p
              className={cn(
                "mt-2 text-[13px] leading-snug text-ink transition-opacity duration-300",
                step >= 6 ? "opacity-100" : "opacity-40",
              )}
            >
              {L(
                "Love all five. Shipping today?",
                "Les cinq sont parfaites. On publie aujourd’hui ?",
              )}
            </p>
            <div
              className={cn(
                "mt-3 flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors duration-300",
                approved ? "bg-success-soft text-success-ink" : "bg-coral-strong text-white",
              )}
            >
              <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
              {approved ? L("Approved", "Validé") : L("Approve", "Valider")}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TICKS: {
  p: Platform | "x";
  status: "Approved" | "Waiting" | "Changes asked" | "Posted";
  what: string;
  fr: string;
}[] = [
  {
    p: "instagram",
    status: "Approved",
    what: "Winter campaign · post 3",
    fr: "Campagne d’hiver · publication 3",
  },
  { p: "tiktok", status: "Waiting", what: "Reel · studio tour", fr: "Reel · visite du studio" },
  { p: "linkedin", status: "Posted", what: "Team announcement", fr: "Annonce équipe" },
  {
    p: "facebook",
    status: "Changes asked",
    what: "Carousel · brighter logo",
    fr: "Carrousel · logo plus lumineux",
  },
  {
    p: "instagram",
    status: "Approved",
    what: "Story · new frames",
    fr: "Story · nouvelles montures",
  },
  { p: "x", status: "Waiting", what: "Launch thread", fr: "Thread de lancement" },
  { p: "instagram", status: "Posted", what: "Holiday gift guide", fr: "Guide cadeaux des fêtes" },
  { p: "tiktok", status: "Approved", what: "Behind the scenes", fr: "Coulisses" },
];
const STATUS_FR = {
  Approved: "Validé",
  Waiting: "En attente",
  "Changes asked": "Modifs demandées",
  Posted: "Publié",
} as const;
const TICK_TONE = {
  Approved: "bg-success-soft text-success-ink",
  Waiting: "bg-pending-soft text-pending-ink",
  "Changes asked": "bg-danger-soft text-danger-ink",
  Posted: "bg-[#EAF0FC] text-[#2349A3]",
} as const;

/** One slow row of status chips at the bottom of the hero; light, never behind the text. */
function ReviewTicker({ paused }: { paused: boolean }) {
  const L = useL();
  const row = [...TICKS, ...TICKS];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-5 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
    >
      <div
        className={cn("flex w-max gap-3", !paused && "animate-marquee")}
        style={{ animationDuration: "60s" }}
      >
        {row.map((t, i) => (
          <span
            key={i}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#EEECE7] bg-white py-1.5 pl-1.5 pr-3 text-[13px] text-ink-2 shadow-[0_6px_16px_-12px_rgba(34,34,34,0.3)]"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-canvas">
              <PlatformIcon platform={t.p} className="h-3.5 w-3.5" />
            </span>
            {L(t.what, t.fr)}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                TICK_TONE[t.status],
              )}
            >
              {L(t.status, STATUS_FR[t.status])}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
