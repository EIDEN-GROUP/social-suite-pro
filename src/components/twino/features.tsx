import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Images,
  Layers,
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
import { Doodle } from "./doodle";
import {
  Container,
  Photo,
  PlatformIcon,
  StatusBadge,
  useInView,
  useReducedMotion,
  type Shot,
} from "./shared";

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

/* ------------------------------------------------------------- 1 Preview */

const VIEWS = ["instagram", "tiktok", "linkedin"] as const;
const GRID: Shot[] = [
  "atelier-portrait",
  "atelier-window",
  "atelier-rail",
  "atlas-table",
  "riad-arch",
  "atlas-tea",
];

function PreviewDemo() {
  const [ref, i] = useLoop(3, 2600, 0);
  const v = VIEWS[i]!;
  return (
    <div ref={ref} className="relative w-full max-w-[420px]">
      <div className="mb-3 flex justify-center gap-2">
        {VIEWS.map((p) => (
          <span
            key={p}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors duration-300",
              p === v ? "bg-white text-ink shadow-[var(--shadow-card)]" : "bg-white/50 text-ink-2",
            )}
          >
            <PlatformIcon platform={p} className="h-3.5 w-3.5" />
            {p === "instagram" ? "Instagram" : p === "tiktok" ? "TikTok" : "LinkedIn"}
          </span>
        ))}
      </div>
      <div className={cn(panel, "mx-auto h-[340px] w-[260px] overflow-hidden p-2")}>
        <div key={v} className="tw-arrive h-full">
          {v === "instagram" && (
            <div>
              <div className="flex items-center gap-2 px-1 py-2">
                <span className="h-8 w-8 overflow-hidden rounded-full ring-2 ring-coral">
                  <Photo shot="atelier-window" sizes="32px" alt="" />
                </span>
                <div className="leading-tight">
                  <p className="text-[12px] font-semibold">atelier.nacre</p>
                  <p className="text-[11px] text-slate">64 posts · 12.4k followers</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-[2px] overflow-hidden rounded-[8px]">
                {GRID.map((s, k) => (
                  <div key={s} className="relative aspect-square">
                    <Photo shot={s} sizes="84px" alt="" />
                    {k === 0 && (
                      <span className="absolute inset-0 shadow-[inset_0_0_0_3px_var(--tw-coral)]" />
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-2 px-1 text-[11px] text-slate">
                The coral post is the one in review.
              </p>
            </div>
          )}
          {v === "tiktok" && (
            <div className="relative h-full overflow-hidden rounded-[12px] bg-ink">
              <Photo shot="surf-rider" ratio="45" alt="" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-12 text-white">
                <p className="text-[12px] font-semibold">@atelier.nacre</p>
                <p className="mt-0.5 text-[11px] leading-snug">Summer frames, in motion.</p>
              </div>
            </div>
          )}
          {v === "linkedin" && (
            <div className="p-1">
              <div className="flex items-center gap-2 py-1">
                <span className="h-8 w-8 overflow-hidden rounded-[6px]">
                  <Photo shot="atelier-window" sizes="32px" alt="" />
                </span>
                <div className="leading-tight">
                  <p className="text-[12px] font-semibold">Atelier Nacre</p>
                  <p className="text-[11px] text-slate">Fashion studio · 2h</p>
                </div>
              </div>
              <p className="mt-2 text-[12px] leading-snug">
                We are hiring a pattern cutter for the spring collection.
              </p>
              <div className="mt-2 aspect-[1.91/1] overflow-hidden rounded-[6px]">
                <Photo shot="atelier-rail" sizes="240px" alt="" />
              </div>
              <div className="mt-2 flex justify-around border-t border-mist pt-2 text-[11px] text-slate">
                <span>Like</span>
                <span>Comment</span>
                <span>Share</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 2 Feedback */

function FeedbackDemo() {
  // 0 idle, 1 cursor to spot, 2 pin drops, 3 comment typed, 4 reply, 5 resolved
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
              <span className="text-slate">client · on pin 1</span>
            </p>
            <p className="mt-1 text-[13px] leading-snug">Can the sunset be a little warmer?</p>
          </div>
        )}
        {i >= 4 && (
          <div className={cn(panel, "tw-arrive p-3")}>
            <p className="text-[12px]">
              <span className="font-semibold">Mehdi</span>{" "}
              <span className="text-slate">agency</span>
            </p>
            <p className="mt-1 text-[13px] leading-snug">Done, V2 is up.</p>
          </div>
        )}
        {i >= 5 && (
          <p className="tw-arrive inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-[12px] font-semibold text-success-ink">
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> Resolved
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 3 Approval */

function ApprovalDemo() {
  // 0 review, 1 cursor to button, 2 press, 3 approved + toast, 4 hold
  const [ref, i] = useLoop(5, 1300, 3);
  const approved = i >= 3;
  return (
    <div ref={ref} className="relative w-full max-w-[340px]">
      <div className={cn(panel, "relative overflow-hidden p-3")}>
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
            <PlatformIcon platform="instagram" className="h-3.5 w-3.5" /> riad.zitoun
          </span>
          <StatusBadge status={approved ? "approved" : "review"} />
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[10px]">
          <Photo shot="riad-pool" alt="" />
          {approved && (
            <span className="tw-stamp absolute right-3 top-3 rotate-[-8deg] rounded-[8px] border-2 border-success-ink bg-white/90 px-2.5 py-1 font-heading text-[15px] font-bold uppercase tracking-wide text-success-ink">
              Approved
            </span>
          )}
        </div>
        <p className="px-1 pt-2 text-[12px] text-ink">New frames, made for the light.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1 rounded-[10px] text-[13px] font-semibold text-white transition-[background-color,transform] duration-200",
              approved ? "bg-success-ink" : "bg-coral-strong",
              i === 2 && "scale-95",
            )}
          >
            <Check className="h-4 w-4" strokeWidth={2.5} /> {approved ? "Approved" : "Approve"}
          </span>
          <span className="inline-flex h-10 items-center justify-center rounded-[10px] border border-mist text-[13px] font-semibold">
            Request changes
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
          <span className="flex-1">Post approved</span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <Undo2 className="h-3.5 w-3.5" /> Undo
          </span>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- 4 Share */

function ShareDemo() {
  // 0 link, 1 cursor to copy, 2 copied, 3 client opens, 4 client reviewing
  const [ref, i] = useLoop(5, 1400, 4);
  return (
    <div ref={ref} className="relative flex w-full max-w-[440px] items-end justify-center gap-4">
      <div className={cn(panel, "relative w-[250px] p-4")}>
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <Link2 className="h-4 w-4" /> Share review link
        </p>
        <div className="mt-3 flex items-center gap-1.5 rounded-[10px] border border-mist py-1 pl-2.5 pr-1">
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-2">
            twino.ma/review/riad-zitoun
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
          {i >= 2 ? "Copied" : "Copy link"}
        </span>
        <Cursor
          press={i === 1}
          className={i === 1 ? "left-[55%] top-[78%]" : "left-[90%] top-[110%] opacity-0"}
        />
        {i >= 3 && (
          <p className="tw-arrive mt-3 flex items-center gap-2 text-[12px] text-ink-2">
            <span className="h-2 w-2 rounded-full bg-success" /> Leila opened it on her phone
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
          <p className="px-2 py-1.5 text-[10px] font-semibold">riad.zitoun · 3 posts</p>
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
              {i >= 4 ? "Approved" : "Approve"}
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
  text: string;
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
  const flip = index % 2 === 1;
  return (
    <div className="lg:sticky" style={{ top: STICK + index * STEP }}>
      <article
        ref={innerRef}
        id={item.id}
        className={cn(
          "grid origin-top grid-cols-1 gap-3 rounded-[32px] p-3 will-change-transform lg:min-h-[560px] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]",
          FRAME[item.tone],
        )}
      >
        <div
          className={cn(
            "flex flex-col rounded-[24px] bg-white p-7 sm:p-9 lg:p-11",
            flip && "lg:order-2",
          )}
        >
          <p className="font-heading text-[12px] font-bold uppercase tracking-[0.14em] text-ink-2">
            {item.tag}
          </p>
          <h3 className="mt-4 text-[2rem] font-bold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[2.6rem]">
            {item.line1}
            <br />
            {item.line2}
          </h3>
          <p className="mt-4 max-w-[420px] text-[16px] leading-relaxed text-ink-2">{item.text}</p>
          <ul className="mt-7 space-y-4">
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
          <div className="mt-auto pt-8" />
          <a
            href="#product"
            className="tw-nudge inline-flex h-10 w-fit items-center gap-1.5 text-[16px] font-medium text-ink underline decoration-ink decoration-2 underline-offset-[7px] transition-colors hover:text-coral-text hover:decoration-coral"
          >
            Try Twino <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </div>
        <div
          aria-hidden
          className={cn(
            "relative flex min-h-[420px] items-center justify-center px-4 py-12 sm:px-8",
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
      tag: "Preview",
      tone: "coral",
      line1: "Looks like",
      line2: "the real thing.",
      text: "Realistic previews for Instagram, TikTok, Facebook, LinkedIn and X, including posts, reels, stories and carousels.",
      points: [
        {
          icon: Layers,
          text: (
            <>
              Every platform in its <b>own layout</b>.
            </>
          ),
        },
        {
          icon: Images,
          text: (
            <>
              Posts, reels, stories and <b>carousels</b>.
            </>
          ),
        },
        {
          icon: Eye,
          text: (
            <>
              The client sees <b>exactly what goes live</b>.
            </>
          ),
        },
      ],
      demo: <PreviewDemo />,
      doodle: (
        <>
          <Doodle kind="sparks" className="right-[12%] top-[10%] h-14 w-14" />
          <Doodle kind="squiggle" className="bottom-[8%] left-[10%] h-8 w-32" delay={600} />
        </>
      ),
    },
    {
      tag: "Feedback",
      tone: "blue",
      line1: "Feedback stays",
      line2: "where it belongs.",
      text: "Comments are attached to the content, so feedback is clear, organised and easy to act on.",
      points: [
        {
          icon: MapPin,
          text: (
            <>
              Clients <b>point at the exact spot</b>.
            </>
          ),
        },
        {
          icon: MessageSquare,
          text: (
            <>
              Agency and client <b>in one thread</b>.
            </>
          ),
        },
        {
          icon: Check,
          text: (
            <>
              Mark each note <b>resolved</b> as you fix it.
            </>
          ),
        },
      ],
      demo: <FeedbackDemo />,
      doodle: (
        <>
          <Doodle
            kind="arrow"
            className="left-[8%] top-[8%] h-14 w-24 -scale-x-100 rotate-[20deg]"
          />
          <Doodle kind="burst" className="bottom-[10%] right-[12%] h-12 w-12" delay={600} />
        </>
      ),
    },
    {
      tag: "Approval",
      tone: "green",
      line1: "Approval is",
      line2: "one tap away.",
      text: "Approve or request changes with a single click. Clear decisions, clear status.",
      points: [
        {
          icon: MousePointerClick,
          text: (
            <>
              <b>One tap</b> to approve.
            </>
          ),
        },
        {
          icon: RotateCcw,
          text: (
            <>
              Or <b>request changes</b> with a note.
            </>
          ),
        },
        {
          icon: Undo2,
          text: (
            <>
              <b>Undo</b> if you change your mind.
            </>
          ),
        },
      ],
      demo: <ApprovalDemo />,
      doodle: (
        <>
          <Doodle kind="burst" className="right-[10%] top-[8%] h-14 w-14" />
          <Doodle kind="loop" className="bottom-[6%] left-[8%] h-10 w-36" delay={600} />
        </>
      ),
    },
    {
      id: "share",
      tag: "Share",
      tone: "amber",
      line1: "Your clients don’t",
      line2: "need an account.",
      text: "Send a link and review starts immediately. No sign-up, no passwords, no friction.",
      points: [
        {
          icon: Link2,
          text: (
            <>
              <b>One link</b> per campaign.
            </>
          ),
        },
        {
          icon: ShieldCheck,
          text: (
            <>
              <b>No sign-up</b>, no passwords.
            </>
          ),
        },
        {
          icon: Smartphone,
          text: (
            <>
              Opens on <b>any phone</b>.
            </>
          ),
        },
      ],
      demo: <ShareDemo />,
      doodle: (
        <>
          <Doodle kind="arrow" className="right-[10%] top-[10%] h-14 w-24 rotate-[10deg]" />
          <Doodle
            kind="sparks"
            className="bottom-[10%] left-[10%] h-12 w-12 -scale-x-100"
            delay={600}
          />
        </>
      ),
    },
  ];

  return (
    <section id="features" aria-labelledby="features-title" className="pb-24 pt-24 sm:pt-32">
      <Container className="mb-12 text-center sm:mb-16">
        <h2
          id="features-title"
          data-reveal="lines"
          className="mx-auto max-w-[900px] text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
        >
          <span className="ln">
            <span>Everything a sign-off needs.</span>
          </span>
          <span className="ln">
            <span className="text-coral-text">Nothing it doesn&rsquo;t.</span>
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
