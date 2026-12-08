import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Link2,
  MapPin,
  MessageSquare,
  MousePointerClick,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, Photo, PlatformIcon, StatusBadge, useInView, useReducedMotion } from "./shared";
import { useL } from "@/lib/i18n";

/* ------------------------------------------------------------ loop helper */

/** Steps through 0..n-1 every `ms` while on screen; shows `final` under reduced motion. */
function useLoop(n: number, ms: number, final: number) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useInView(ref);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) {
      setI(final);
      return;
    }
    if (!live) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(id);
  }, [live, reduced, n, ms, final]);
  return [ref, i] as const;
}

function Cursor({ className, press }: { className?: string; press?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-20 h-6 w-6 drop-shadow transition-[left,top,transform] duration-700 ease-[cubic-bezier(.65,0,.35,1)]",
        press && "scale-90",
        className,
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
  );
}

const panel = "rounded-[18px] bg-white shadow-[var(--shadow-floating)]";

/* ------------------------------------------------------------ 2 Feedback */

function FeedbackDemo() {
  // 0 idle, 1 cursor to spot, 2 pin drops, 3 comment typed, 4 reply, 5 resolved
  const L = useL();
  const [ref, i] = useLoop(6, 1400, 5);
  return (
    <div ref={ref} className="relative flex w-full max-w-[460px] items-start gap-3">
      <div className={cn(panel, "relative w-[230px] shrink-0 overflow-hidden p-2")}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[12px]">
          <Photo shot="atelier-portrait" ratio="45" alt="" />
          {i >= 2 && (
            <span
              className={cn(
                "tw-stamp absolute left-[48%] top-[58%] grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-[13px] font-bold text-white shadow-[var(--shadow-floating)]",
                i >= 5 ? "bg-success-ink" : "bg-coral-strong",
              )}
            >
              {i >= 5 ? <Check className="h-4 w-4" strokeWidth={3} /> : 1}
            </span>
          )}
        </div>
        <Cursor
          press={i === 2}
          className={i >= 1 && i <= 2 ? "left-[52%] top-[60%]" : "left-[85%] top-[95%] opacity-0"}
        />
      </div>
      <div className="mt-8 w-full space-y-2">
        {i >= 3 && (
          <div className={cn(panel, "tw-arrive p-3")}>
            <p className="text-[12px]">
              <span className="font-semibold">Nadia</span>{" "}
              <span className="text-slate">
                {L("client · on pin 1", "cliente · sur le repère 1")}
              </span>
            </p>
            <p className="mt-1 text-[13px] leading-snug">
              {L("Can the sunset be a little warmer?", "Le coucher de soleil, un peu plus chaud ?")}
            </p>
          </div>
        )}
        {i >= 4 && (
          <div className={cn(panel, "tw-arrive p-3")}>
            <p className="text-[12px]">
              <span className="font-semibold">Imane</span>{" "}
              <span className="text-slate">{L("agency", "agence")}</span>
            </p>
            <p className="mt-1 text-[13px] leading-snug">
              {L("Done, V2 is up.", "C’est fait, la V2 est en ligne.")}
            </p>
          </div>
        )}
        {i >= 5 && (
          <p className="tw-arrive inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-[12px] font-semibold text-success-ink">
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> {L("Resolved", "Résolu")}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 3 Approval */

function ApprovalDemo() {
  // 0 review, 1 cursor to button, 2 press, 3 approved + toast, 4 hold
  const L = useL();
  const [ref, i] = useLoop(5, 1300, 3);
  const approved = i >= 3;
  return (
    <div ref={ref} className="relative w-full max-w-[340px]">
      <div className={cn(panel, "relative overflow-hidden p-3")}>
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
            <PlatformIcon platform="instagram" className="h-3.5 w-3.5" /> studio.safran
          </span>
          <StatusBadge status={approved ? "approved" : "review"} />
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[10px]">
          <Photo shot="riad-pool" alt="" />
          {approved && (
            <span className="tw-stamp absolute right-3 top-3 rotate-[-8deg] rounded-[8px] border-2 border-success-ink bg-white/90 px-2.5 py-1 font-heading text-[15px] font-bold uppercase tracking-wide text-success-ink">
              {L("Approved", "Validé")}
            </span>
          )}
        </div>
        <p className="px-1 pt-2 text-[12px] text-ink">
          {L("New frames, made for the light.", "Nouvelles montures, faites pour la lumière.")}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1 rounded-[10px] text-[13px] font-semibold text-white transition-[background-color,transform] duration-200",
              approved ? "bg-success-ink" : "bg-coral-strong",
              i === 2 && "scale-95",
            )}
          >
            <Check className="h-4 w-4" strokeWidth={2.5} />{" "}
            {approved ? L("Approved", "Validé") : L("Approve", "Valider")}
          </span>
          <span className="inline-flex h-10 items-center justify-center rounded-[10px] border border-mist text-[13px] font-semibold">
            {L("Request changes", "Demander des modifs")}
          </span>
        </div>
        <Cursor
          press={i === 2}
          className={i === 1 || i === 2 ? "left-[24%] top-[88%]" : "left-[70%] top-[40%] opacity-0"}
        />
      </div>
      {approved && (
        <div className="tw-arrive absolute -bottom-6 left-1/2 flex w-[260px] -translate-x-1/2 items-center gap-2 rounded-[12px] bg-ink px-3 py-2.5 text-[13px] text-white shadow-[var(--shadow-floating)]">
          <Check className="h-4 w-4 text-coral" strokeWidth={2.5} />
          <span className="flex-1">{L("Post approved", "Publication validée")}</span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <Undo2 className="h-3.5 w-3.5" /> {L("Undo", "Annuler")}
          </span>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- 4 Share */

function ShareDemo() {
  // 0 link, 1 cursor to copy, 2 copied, 3 client opens, 4 client reviewing
  const L = useL();
  const [ref, i] = useLoop(5, 1400, 4);
  return (
    <div ref={ref} className="relative flex w-full max-w-[440px] items-end justify-center gap-4">
      <div className={cn(panel, "relative w-[250px] p-4")}>
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <Link2 className="h-4 w-4" /> {L("Share review link", "Partager le lien de validation")}
        </p>
        <div className="mt-3 flex items-center gap-1.5 rounded-[10px] border border-mist py-1 pl-2.5 pr-1">
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-2">
            twino.ma/review/studio-safran
          </span>
          <Copy className="h-4 w-4 shrink-0 text-ink-2" />
        </div>
        <span
          className={cn(
            "mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-semibold text-white transition-colors duration-200",
            i >= 2 ? "bg-success-ink" : "bg-ink",
            i === 1 && "scale-[0.97]",
          )}
        >
          {i >= 2 ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <Copy className="h-4 w-4" />}
          {i >= 2 ? L("Copied", "Copié") : L("Copy link", "Copier le lien")}
        </span>
        <Cursor
          press={i === 1}
          className={i === 1 ? "left-[55%] top-[78%]" : "left-[90%] top-[110%] opacity-0"}
        />
        {i >= 3 && (
          <p className="tw-arrive mt-3 flex items-center gap-2 text-[12px] text-ink-2">
            <span className="h-2 w-2 rounded-full bg-success" />{" "}
            {L("Leila opened it on her phone", "Leila l’a ouvert sur son téléphone")}
          </p>
        )}
      </div>
      <div
        className={cn(
          "w-[130px] rounded-[24px] bg-ink p-[5px] shadow-[var(--shadow-floating)] transition-[opacity,transform] duration-500",
          i >= 3 ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
        )}
      >
        <div className="overflow-hidden rounded-[19px] bg-white">
          <p className="px-2 py-1.5 text-[10px] font-semibold">studio.safran · 3 posts</p>
          <div className="aspect-square">
            <Photo shot="riad-arch" sizes="120px" alt="" />
          </div>
          <div className="p-1.5">
            <span
              className={cn(
                "block rounded-[6px] py-1 text-center text-[10px] font-semibold text-white transition-colors duration-300",
                i >= 4 ? "bg-success-ink" : "bg-coral-strong",
              )}
            >
              {i >= 4 ? L("Approved", "Validé") : L("Approve", "Valider")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- cards */

type Tone = "coral" | "blue" | "green" | "amber";
const FRAME: Record<Tone, string> = {
  coral: "bg-[#FFC9BA]",
  blue: "bg-[#C9D8F6]",
  green: "bg-[#BFE5D2]",
  amber: "bg-[#F6DFA6]",
};
const ICON: Record<Tone, string> = {
  coral: "bg-coral-soft text-coral-text",
  blue: "bg-[#EAF0FC] text-[#2349A3]",
  green: "bg-success-soft text-success-ink",
  amber: "bg-pending-soft text-pending-ink",
};

type Item = {
  id?: string;
  tag: string;
  tone: Tone;
  line1: string;
  line2: string;
  points: { icon: typeof Eye; text: React.ReactNode }[];
  demo: React.ReactNode;
  doodle: React.ReactNode;
};

const STICK = 92;
const STEP = 22;

function FeatureCard({
  item,
  index,
  innerRef,
}: {
  item: Item;
  index: number;
  innerRef: (el: HTMLDivElement | null) => void;
}) {
  const L = useL();
  const flip = index % 2 === 1;
  return (
    <div className="lg:sticky" style={{ top: STICK + index * STEP }}>
      <article
        ref={innerRef}
        id={item.id}
        className={cn(
          "grid origin-top grid-cols-1 gap-3 rounded-[32px] p-3 will-change-transform lg:min-h-[440px] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
          FRAME[item.tone],
        )}
      >
        <div
          className={cn("flex flex-col rounded-[24px] bg-white p-7 sm:p-9", flip && "lg:order-2")}
        >
          <p className="font-heading text-[12px] font-bold uppercase tracking-[0.14em] text-ink-2">
            {item.tag}
          </p>
          <h3 className="mt-4 text-[2rem] font-bold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[2.3rem]">
            {item.line1}
            <br />
            {item.line2}
          </h3>
          <ul className="mt-7 space-y-3">
            {item.points.map((p, k) => (
              <li key={k} className="flex items-start gap-4">
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-[10px]",
                    ICON[item.tone],
                  )}
                >
                  <p.icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="pt-2 text-[15px] leading-snug text-ink">{p.text}</span>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-6" />
          <a
            href="/auth?mode=signup"
            className="tw-nudge inline-flex h-10 w-fit items-center gap-1.5 text-[16px] font-medium text-ink underline decoration-ink decoration-2 underline-offset-[7px] transition-colors hover:text-coral-text hover:decoration-coral"
          >
            {L("Start free", "Commencer gratuitement")}{" "}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
        <div
          aria-hidden
          className={cn(
            "relative flex min-h-[340px] items-center justify-center px-4 py-8 sm:px-8",
            flip && "lg:order-1",
          )}
        >
          {item.demo}
          {item.doodle}
        </div>
      </article>
    </div>
  );
}

export function Features() {
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const reduced = useReducedMotion();
  const L = useL();

  // As the next card slides over, the one underneath eases back a little.
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (window.innerWidth < 1024) {
          cards.current.forEach((el) => el && (el.style.transform = ""));
          return;
        }
        cards.current.forEach((el, i) => {
          const next = cards.current[i + 1];
          if (!el || !next) return;
          const h = el.offsetHeight;
          const covered = Math.min(
            1,
            Math.max(0, (STICK + i * STEP + h - next.getBoundingClientRect().top) / h),
          );
          el.style.transform = `scale(${1 - covered * 0.05})`;
          el.style.filter = `brightness(${1 - covered * 0.06})`;
        });
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [reduced]);

  const items: Item[] = [
    {
      tag: L("Feedback", "Retours"),
      tone: "blue",
      line1: L("Feedback stays", "Les retours,"),
      line2: L("where it belongs.", "directement sur le post."),
      points: [
        {
          icon: MapPin,
          text: L(
            <>
              Clients <b>point at the exact spot</b>.
            </>,
            <>
              Vos clients <b>pointent l’endroit exact</b>.
            </>,
          ),
        },
        {
          icon: MessageSquare,
          text: L(
            <>
              Agency and client <b>in one thread</b>.
            </>,
            <>
              Agence et client <b>dans un seul fil</b>.
            </>,
          ),
        },
        {
          icon: Check,
          text: L(
            <>
              Mark each note <b>resolved</b> as you fix it.
            </>,
            <>
              Marquez chaque remarque <b>résolue</b> une fois corrigée.
            </>,
          ),
        },
      ],
      demo: <FeedbackDemo />,
      doodle: <></>,
    },
    {
      tag: L("Approval", "Validation"),
      tone: "green",
      line1: L("Approval is", "La validation,"),
      line2: L("one tap away.", "à portée de pouce."),
      points: [
        {
          icon: MousePointerClick,
          text: L(
            <>
              <b>One tap</b> to approve.
            </>,
            <>
              <b>Un seul geste</b> pour valider.
            </>,
          ),
        },
        {
          icon: RotateCcw,
          text: L(
            <>
              Or <b>request changes</b> with a note.
            </>,
            <>
              Ou <b>demandez des modifications</b> avec un mot.
            </>,
          ),
        },
        {
          icon: Undo2,
          text: L(
            <>
              <b>Change your mind</b> until it goes live.
            </>,
            <>
              <b>Changez d’avis</b> jusqu’à la mise en ligne.
            </>,
          ),
        },
      ],
      demo: <ApprovalDemo />,
      doodle: <></>,
    },
    {
      id: "share",
      tag: L("Share", "Partage"),
      tone: "amber",
      line1: L("Your clients don’t", "Vos clients n’ont"),
      line2: L("need an account.", "pas besoin de compte."),
      points: [
        {
          icon: Link2,
          text: L(
            <>
              <b>One link</b> per client.
            </>,
            <>
              <b>Un lien</b> par client.
            </>,
          ),
        },
        {
          icon: ShieldCheck,
          text: L(
            <>
              <b>No sign-up</b>, just a room password.
            </>,
            <>
              <b>Aucune inscription</b>, juste le mot de passe de l’espace.
            </>,
          ),
        },
        {
          icon: Smartphone,
          text: L(
            <>
              Opens on <b>any phone</b>.
            </>,
            <>
              S’ouvre sur <b>n’importe quel téléphone</b>.
            </>,
          ),
        },
      ],
      demo: <ShareDemo />,
      doodle: <></>,
    },
  ];

  return (
    <section id="features" aria-labelledby="features-title" className="pb-20 pt-20 sm:pt-24">
      <Container className="mb-10 text-center sm:mb-12">
        <h2
          id="features-title"
          data-reveal="lines"
          className="mx-auto max-w-[900px] text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
        >
          <span className="ln">
            <span>{L("Everything a sign-off needs.", "Tout ce qu’il faut pour valider.")}</span>
          </span>
          <span className="ln">
            <span className="text-coral-text">{L("Nothing it doesn’t.", "Rien de superflu.")}</span>
          </span>
        </h2>
      </Container>
      <Container className="flex flex-col gap-5 lg:gap-8">
        {items.map((it, i) => (
          <FeatureCard
            key={it.tag}
            item={it}
            index={i}
            innerRef={(el) => {
              cards.current[i] = el;
            }}
          />
        ))}
      </Container>
    </section>
  );
}
