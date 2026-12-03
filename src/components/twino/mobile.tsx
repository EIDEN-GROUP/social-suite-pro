import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCheck, MessageCircle, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import {
  Container,
  Photo,
  PlatformIcon,
  useFitScale,
  useInView,
  useReducedMotion,
  type Shot,
} from "./shared";
import { useL } from "@/lib/i18n";

/* The real Twino studio dashboard at phone width (the /demo/studio page), inside a phone. */
function Phone() {
  const L = useL();
  const [ref, scale] = useFitScale<HTMLDivElement>(390);
  return (
    <div className="relative w-[288px] rounded-[46px] bg-ink p-[10px] shadow-[0_40px_60px_-30px_rgba(34,34,34,0.55),0_18px_30px_-18px_rgba(34,34,34,0.35)] sm:w-[308px]">
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[37px] bg-white">
        <div className="flex shrink-0 items-center justify-between px-6 pb-1 pt-3 text-[12px] font-semibold">
          <span>9:41</span>
          <span className="h-[22px] w-[84px] rounded-full bg-ink" aria-hidden />
          <span className="flex items-center gap-1" aria-hidden>
            <span className="h-2 w-3 rounded-[2px] bg-ink" />
            <span className="h-2.5 w-5 rounded-[3px] border-[1.5px] border-ink" />
          </span>
        </div>
        <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
          <iframe
            src="/demo/studio"
            title={L("Twino studio on a phone", "Le studio Twino sur un téléphone")}
            loading="lazy"
            className="absolute left-0 top-0 origin-top-left border-0"
            style={{ width: 390, height: `${100 / (scale || 1)}%`, transform: `scale(${scale})` }}
          />
        </div>
        <span
          className="pointer-events-none absolute bottom-1.5 left-1/2 z-10 h-1 w-28 -translate-x-1/2 rounded-full bg-ink"
          aria-hidden
        />
      </div>
    </div>
  );
}

/** Twino app tile standing on the plinth (stand-in until the clay art arrives). */
function AppTile() {
  const L = useL();
  return (
    <ArtSlot
      name="app-tile"
      alt={L(
        "Twino coral app icon standing upright",
        "Icône corail de l’appli Twino, posée debout",
      )}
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

const NOTES: { shot: Shot; who: string; text: string; fr: string; tone: "ok" | "note" | "live" }[] =
  [
    {
      shot: "atelier-window",
      who: "Leila, Atelier Nacre",
      text: "Approved 3 posts",
      fr: "3 publications validées",
      tone: "ok",
    },
    {
      shot: "atlas-tea",
      who: "Maison Atlas",
      text: "“Can we brighten the logo?”",
      fr: "« On peut éclaircir le logo ? »",
      tone: "note",
    },
    {
      shot: "riad-pool",
      who: "Riad Zitoun",
      text: "All 9 posts approved",
      fr: "Les 9 publications validées",
      tone: "ok",
    },
    {
      shot: "surf-wave",
      who: "Surf Taghazout",
      text: "Your reel is live on TikTok",
      fr: "Votre reel est en ligne sur TikTok",
      tone: "live",
    },
  ];
const NOTE_ICON = {
  ok: ["bg-success-soft text-success-ink", CheckCheck],
  note: ["bg-coral-soft text-coral-text", MessageCircle],
  live: ["bg-[#EAF0FC] text-[#2349A3]", Send],
} as const;

/** Phone-style alerts sliding in one after another: what the yes feels like on a phone. */
function LiveNotes() {
  const L = useL();
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduced || !live) return;
    const id = window.setInterval(() => setN((v) => v + 1), 2200);
    return () => clearInterval(id);
  }, [live, reduced]);
  // newest first, three on screen
  const shown = reduced
    ? NOTES.slice(0, 3)
    : [0, 1, 2].map((k) => NOTES[(n - k + NOTES.length * 10) % NOTES.length]!);

  return (
    <div ref={ref} aria-hidden className="relative h-[228px]">
      {shown.map((m, k) => {
        const [tone, Icon] = NOTE_ICON[m.tone];
        return (
          <div
            key={reduced ? k : n - k}
            className={cn(
              "absolute inset-x-0 flex items-center gap-3 rounded-[20px] bg-white/85 p-3 pr-4 shadow-[0_12px_30px_-18px_rgba(34,34,34,0.45)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
              k === 0 && !reduced && "tw-note-in",
            )}
            style={{
              top: k * 76,
              transform: `scale(${1 - k * 0.04})`,
              opacity: 1 - k * 0.28,
              zIndex: 3 - k,
            }}
          >
            <span className="relative shrink-0">
              <span className="block h-10 w-10 overflow-hidden rounded-full">
                <Photo shot={m.shot} sizes="40px" alt="" />
              </span>
              <span
                className={cn(
                  "absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full ring-2 ring-white",
                  tone,
                )}
              >
                <Icon className="h-3 w-3" strokeWidth={2.5} />
              </span>
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[14px] font-semibold text-ink">{m.who}</span>
                <span className="shrink-0 text-[11px] text-slate">
                  {k === 0 ? L("now", "maintenant") : L(`${k * 2}m ago`, `il y a ${k * 2} min`)}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-[13px] text-ink-2">
                {L(m.text, m.fr)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Mobile() {
  const L = useL();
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
              <span>{L("Get the yes", "Le oui,")}</span>
            </span>
            <span className="ln">
              <span>{L("from their phone", "du bout du pouce")}</span>
            </span>
          </h2>

          <p data-reveal className="mt-7 max-w-[460px] text-lg leading-relaxed text-ink-2">
            {L(
              "The whole studio fits in your pocket, and your clients review from theirs. No app to install, no account to create.",
              "Tout le studio tient dans votre poche, et vos clients valident depuis la leur. Aucune appli à installer, aucun compte à créer.",
            )}
          </p>
          <div data-reveal className="mt-8 max-w-[440px]">
            <LiveNotes />
          </div>
        </div>

        <div className="relative mx-auto flex items-end justify-center gap-6 lg:justify-end">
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
        href="/auth?mode=signup"
        className="tw-nudge group absolute bottom-6 right-4 hidden w-[340px] items-center gap-4 rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)] transition-transform duration-200 hover:-translate-y-0.5 lg:flex"
      >
        <span className="h-14 w-14 shrink-0 -rotate-12">
          <AppTile />
        </span>
        <span className="flex-1 text-[17px] font-medium leading-snug text-ink">
          {L("Send your first review link", "Envoyez votre premier lien de validation")}
        </span>
        <ArrowRight className="h-6 w-6 text-ink" aria-hidden />
      </a>
    </section>
  );
}
