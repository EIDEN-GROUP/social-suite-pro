import { ArrowRight, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { Container, Photo, PlatformIcon, type Platform, type Shot } from "./shared";
import { useL } from "@/lib/i18n";

type P = Platform | "x";

/** Jump to the review workspace with this platform selected. */
function open(p: P) {
  window.dispatchEvent(new CustomEvent("tw-platform", { detail: p }));
}

function Tag({ p, label, light = false }: { p: P; label: string; light?: boolean }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 font-heading text-[12px] font-bold uppercase tracking-[0.14em]",
        light ? "text-white" : "text-ink",
      )}
    >
      <span className="grid h-7 w-7 place-items-center rounded-[8px] bg-white shadow-[0_1px_2px_rgba(34,34,34,0.12)]">
        <PlatformIcon platform={p} className="h-4 w-4" />
      </span>
      {label}
    </p>
  );
}

function Go({ p, light = false, short = false }: { p: P; light?: boolean; short?: boolean }) {
  const L = useL();
  return (
    <a
      href="#product"
      onClick={() => open(p)}
      className={cn(
        "tw-nudge mt-3 inline-flex h-10 w-fit items-center gap-1.5 text-[15px] font-medium underline decoration-2 underline-offset-[7px] transition-colors",
        light
          ? "text-white decoration-white/40 hover:decoration-white"
          : "text-ink decoration-mist hover:decoration-ink",
      )}
    >
      {short ? L("Preview", "Aperçu") : L("Preview in Twino", "Aperçu dans Twino")}{" "}
      <ArrowRight className="h-4 w-4" aria-hidden />
    </a>
  );
}

const FEED: Shot[] = [
  "atelier-portrait",
  "atelier-window",
  "atelier-rail",
  "atlas-table",
  "riad-arch",
  "atlas-tea",
  "riad-pool",
  "surf-town",
  "riad-tree",
];

/** Fallback for the intro art: the five platforms as soft clay-like tiles. */
function IconCluster() {
  const tiles: { p: P; cls: string }[] = [
    { p: "instagram", cls: "left-[8%] top-[18%] -rotate-6" },
    { p: "tiktok", cls: "left-[34%] top-[6%] rotate-3" },
    { p: "facebook", cls: "left-[60%] top-[20%] -rotate-3" },
    { p: "linkedin", cls: "left-[20%] top-[55%] rotate-6" },
    { p: "x", cls: "left-[48%] top-[52%] -rotate-6" },
  ];
  return (
    <div className="relative h-full w-full bg-[#EDE2D6]">
      {tiles.map((t) => (
        <span
          key={t.p}
          className={cn(
            "absolute grid h-[30%] w-auto place-items-center rounded-[22%] bg-white shadow-[inset_0_-6px_0_rgba(34,34,34,0.08),0_10px_20px_-10px_rgba(34,34,34,0.35)] [aspect-ratio:1]",
            t.cls,
          )}
        >
          <PlatformIcon platform={t.p} className="h-[38%] w-[38%]" />
        </span>
      ))}
    </div>
  );
}

export function Platforms() {
  const L = useL();
  return (
    <section id="platforms" aria-labelledby="platforms-title" className="pb-24 pt-8">
      <Container className="relative">
        <h2
          id="platforms-title"
          data-reveal="lines"
          className="mx-auto max-w-[900px] text-center text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
        >
          <span className="ln">
            <span>{L("All your platforms,", "Tous vos réseaux,")}</span>
          </span>
          <span className="ln">
            <span>{L("connected in one review.", "une seule validation.")}</span>
          </span>
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
          {/* Instagram: tall left */}
          <article
            data-reveal="up"
            className="group flex flex-col overflow-hidden rounded-[24px] bg-canvas md:row-span-2 lg:col-span-2 lg:row-span-2"
          >
            <div className="relative flex flex-1 items-center bg-coral-soft p-6 lg:p-8">
              <div className="mx-auto grid w-full max-w-[340px] grid-cols-3 gap-[3px] overflow-hidden rounded-[10px] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]">
                {FEED.map((s) => (
                  <div key={s} className="aspect-square bg-white">
                    <Photo shot={s} sizes="100px" alt="" />
                  </div>
                ))}
              </div>
            </div>
            <div className="p-6 lg:p-7">
              <Tag p="instagram" label="Instagram" />
              <h3 className="mt-3 text-[1.45rem] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
                {L(
                  "Feed, Reels, Stories and Carousels, laid out like the profile grid.",
                  "Feed, reels, stories et carrousels, disposés comme sur la grille du profil.",
                )}
              </h3>
              <Go p="instagram" />
            </div>
          </article>

          {/* Intro: wide top right */}
          <article
            data-reveal="up"
            style={{ ["--d" as string]: "80ms" }}
            className="grid grid-cols-1 gap-6 overflow-hidden rounded-[24px] bg-canvas p-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:col-span-2 lg:col-span-4 lg:p-7"
          >
            <div className="flex flex-col">
              <h3 className="text-[1.6rem] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                {L("One link, every platform", "Un lien, tous les réseaux")}
              </h3>
              <p className="mt-4 max-w-[380px] text-[15px] leading-relaxed text-ink-2">
                {L(
                  "Put the whole campaign in one review room. Your client switches between Instagram, TikTok, Facebook, LinkedIn and X without leaving the link you sent.",
                  "Réunissez toute la campagne dans un seul espace client. Votre client passe d’Instagram à TikTok, Facebook, LinkedIn et X sans quitter le lien envoyé.",
                )}
              </p>
              <a
                href="#product"
                className="tw-nudge mt-auto inline-flex h-10 w-fit items-center gap-1.5 text-[15px] font-medium text-ink underline decoration-mist decoration-2 underline-offset-[7px] transition-colors hover:decoration-ink"
              >
                {L("Open the review workspace", "Ouvrir l’espace de validation")}{" "}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
            <div className="group/hub aspect-square overflow-hidden rounded-[18px] bg-[#f9f8f6] sm:aspect-[5/4]">
              <ArtSlot
                name="platforms-hub"
                alt={L(
                  "The Twino app tile surrounded by Instagram, X, Facebook, LinkedIn and TikTok tiles",
                  "L’icône Twino entourée des icônes Instagram, X, Facebook, LinkedIn et TikTok",
                )}
                className="object-contain transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/hub:rotate-[-2deg] group-hover/hub:scale-[1.05]"
                fallback={<IconCluster />}
              />
            </div>
          </article>

          {/* TikTok: dark photo card */}
          <article
            data-reveal="up"
            style={{ ["--d" as string]: "160ms" }}
            className="group relative min-h-[320px] overflow-hidden rounded-[24px] bg-ink lg:col-span-2"
          >
            <Photo
              shot="surf-rider"
              ratio="45"
              alt=""
              className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1b1b1b]/90 via-[#1b1b1b]/40 to-[#1b1b1b]/10" />
            <span className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm">
              <Play className="h-4 w-4 translate-x-px fill-current" aria-hidden />
            </span>
            <div className="relative flex h-full flex-col justify-end p-6">
              <Tag p="tiktok" label="TikTok" light />
              <h3 className="mt-3 text-[1.45rem] font-semibold leading-[1.2] tracking-[-0.02em] text-white">
                {L(
                  "Vertical video with the caption where it really sits.",
                  "La vidéo verticale, avec la légende exactement à sa place.",
                )}
              </h3>
              <Go p="tiktok" light />
            </div>
          </article>

          {/* LinkedIn: tall right */}
          <article
            data-reveal="up"
            style={{ ["--d" as string]: "240ms" }}
            className="group overflow-hidden rounded-[24px] bg-canvas md:row-span-2 lg:col-span-2 lg:row-span-2"
          >
            <div className="bg-[#EAF0FC] p-6">
              <div className="mx-auto max-w-[300px] rounded-[12px] bg-white p-3 shadow-[var(--shadow-card)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-rotate-1">
                <div className="flex items-center gap-2">
                  <span className="h-8 w-8 overflow-hidden rounded-[6px]">
                    <Photo shot="atelier-window" sizes="32px" alt="" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold">Atelier Nacre</p>
                    <p className="text-[11px] text-slate">
                      {L("Fashion studio · Casablanca", "Studio de mode · Casablanca")}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-snug text-ink">
                  {L(
                    "We are hiring a pattern cutter for the spring collection.",
                    "Nous recrutons un modéliste pour la collection de printemps.",
                  )}
                </p>
                <div className="mt-2 aspect-[1.91/1] overflow-hidden rounded-[6px]">
                  <Photo shot="atelier-rail" sizes="300px" alt="" />
                </div>
              </div>
            </div>
            <div className="p-6 lg:p-7">
              <Tag p="linkedin" label="LinkedIn" />
              <h3 className="mt-3 text-[1.45rem] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
                {L(
                  "Company posts with the text first and the crop it really gets.",
                  "Les publications de page, le texte d’abord et l’image recadrée comme en vrai.",
                )}
              </h3>
              <Go p="linkedin" />
            </div>
          </article>

          {/* Facebook: wide bottom, image left */}
          <article
            data-reveal="up"
            style={{ ["--d" as string]: "120ms" }}
            className="group grid grid-cols-1 items-center gap-6 overflow-hidden rounded-[24px] bg-canvas p-6 sm:grid-cols-[200px_minmax(0,1fr)] md:col-span-2 lg:col-span-3 lg:p-7"
          >
            <div className="aspect-square overflow-hidden rounded-[18px] bg-pending-soft p-4">
              <div className="h-full w-full overflow-hidden rounded-[10px] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]">
                <Photo shot="atlas-table" sizes="200px" alt="" />
              </div>
            </div>
            <div>
              <Tag p="facebook" label="Facebook" />
              <h3 className="mt-3 text-[1.45rem] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
                {L(
                  "Page posts and photo albums, with the reactions bar under them.",
                  "Publications de page et albums photo, avec la barre de réactions en dessous.",
                )}
              </h3>
              <Go p="facebook" />
            </div>
          </article>

          {/* X: small photo card */}
          <article
            data-reveal="up"
            style={{ ["--d" as string]: "200ms" }}
            className="group relative min-h-[260px] overflow-hidden rounded-[24px] bg-ink lg:col-span-1"
          >
            <Photo
              shot="atlas-barista"
              alt=""
              className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1b1b1b]/90 via-[#1b1b1b]/35 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <Tag p="x" label="X" light />
              <p className="mt-2 text-[15px] font-medium leading-snug text-white">
                {L("Posts with images, in the timeline.", "Publications avec images, dans le fil.")}
              </p>
              <Go p="x" light short />
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}
