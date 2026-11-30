import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, RotateCcw, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, useReducedMotion } from "./shared";
import { ArtSlot } from "./art";
import { Toast, type ToastData } from "./toast";

/* ------------------------------------------------ Approval is one tap away */

type St = "approved" | "review" | "changes";
const ST_LABEL: Record<St, string> = {
  approved: "Approved",
  review: "In review",
  changes: "Changes requested",
};

function ApprovalControl({ onToast }: { onToast: (t: ToastData) => void }) {
  const [st, setSt] = useState<St>("approved");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);

  const choose = (next: St) => {
    const prev = st;
    setSt(next);
    setOpen(false);
    if (next !== prev)
      onToast({
        id: Date.now(),
        text: `Marked as ${ST_LABEL[next].toLowerCase()}`,
        undo: () => setSt(prev),
      });
  };

  return (
    <div
      ref={ref}
      className="relative mx-auto w-full max-w-[220px] rounded-[16px] bg-white p-3 shadow-[var(--shadow-floating)]"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-[10px] px-3 text-sm font-semibold transition-colors duration-150",
          st === "approved"
            ? "bg-success-soft text-success-ink"
            : st === "changes"
              ? "bg-danger-soft text-danger-ink"
              : "bg-pending-soft text-pending-ink",
        )}
      >
        <span className="inline-flex items-center gap-2">
          {st === "approved" ? (
            <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          ) : (
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
          )}
          {ST_LABEL[st]}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Status"
          className="tw-menu absolute left-3 right-3 top-[58px] z-20 rounded-[12px] border border-mist bg-white p-1 shadow-[var(--shadow-floating)]"
        >
          {(Object.keys(ST_LABEL) as St[]).map((k) => (
            <li key={k}>
              <button
                type="button"
                role="option"
                aria-selected={st === k}
                onClick={() => choose(k)}
                className="flex h-10 w-full items-center justify-between rounded-[8px] px-2.5 text-sm hover:bg-canvas"
              >
                {ST_LABEL[k]}
                {st === k && <Check className="h-4 w-4 text-coral-text" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => choose("changes")}
        className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-canvas text-sm font-semibold text-ink hover:bg-[#eeede9]"
      >
        <RotateCcw className="h-4 w-4" aria-hidden /> Request changes
      </button>
    </div>
  );
}

/* ----------------------------------------------------------- Share link */

function ShareCard({ onToast }: { onToast: (t: ToastData) => void }) {
  const url = "https://twino.ma/review/atelier-nacre-summer";
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard may be blocked; the state change still confirms */
    }
    setCopied(true);
    onToast({ id: Date.now(), text: "Review link copied" });
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="mx-auto w-full max-w-[250px] rounded-[16px] bg-white p-4 shadow-[var(--shadow-floating)]">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Share2 className="h-4 w-4" aria-hidden /> Share review link
      </p>
      <div className="mt-3 flex items-center gap-1.5 rounded-[10px] border border-mist py-1 pl-2.5 pr-1">
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-2">{url}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy review link"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] text-ink-2 hover:bg-canvas"
        >
          <Copy className="h-4 w-4" />
        </button>
      </div>
      <button
        type="button"
        onClick={copy}
        className={cn(
          "mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] text-sm font-semibold text-white transition-colors",
          copied ? "bg-success-ink" : "bg-ink hover:bg-[#3a3a38]",
        )}
      >
        {copied ? (
          <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        ) : (
          <Copy className="h-4 w-4" aria-hidden />
        )}
        <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------- section */

type Tone = "blue" | "coral" | "green" | "amber";
const TONE: Record<Tone, { bg: string; pill: string; ring: string; accent: string }> = {
  blue: {
    bg: "bg-[#EAF0FC]",
    pill: "bg-[#3567D6]",
    ring: "bg-[#3567D6]/25",
    accent: "text-[#2349A3]",
  },
  coral: {
    bg: "bg-coral-soft",
    pill: "bg-coral-strong",
    ring: "bg-coral/25",
    accent: "text-coral-text",
  },
  green: {
    bg: "bg-success-soft",
    pill: "bg-success-ink",
    ring: "bg-success/25",
    accent: "text-success-ink",
  },
  amber: {
    bg: "bg-pending-soft",
    pill: "bg-pending-ink",
    ring: "bg-pending/30",
    accent: "text-pending-ink",
  },
};

type Item = {
  id?: string;
  tag: string;
  tone: Tone;
  line1: string;
  line2: string;
  text: string;
  art: string;
  widget: React.ReactNode | null;
  alt: string;
};

const STICK = 92; // px from the top where cards pin
const STEP = 22; // each card pins a little lower, so the stack shows its edges

function StackCard({
  item,
  index,
  innerRef,
}: {
  item: Item;
  index: number;
  innerRef: (el: HTMLDivElement | null) => void;
}) {
  const t = TONE[item.tone];
  return (
    <div className="lg:sticky" style={{ top: STICK + index * STEP }}>
      <article
        ref={innerRef}
        id={item.id}
        className={cn(
          "group/card grid origin-top grid-cols-1 gap-8 rounded-[28px] p-6 will-change-transform sm:p-8 lg:min-h-[500px] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10 lg:p-10",
          t.bg,
        )}
      >
        <div className="flex flex-col">
          <span className="inline-flex items-center" aria-hidden>
            <span
              className={cn(
                "relative z-[3] rounded-full px-3.5 py-1.5 font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-white",
                t.pill,
              )}
            >
              {item.tag}
            </span>
            <span className={cn("-ml-3 h-[30px] w-[30px] rounded-full", t.ring)} />
            <span className={cn("-ml-4 h-[30px] w-[30px] rounded-full opacity-60", t.ring)} />
          </span>
          <h3 className="mt-6 text-[2rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[2.6rem] lg:text-[3rem]">
            {item.line1}
            <br />
            <span className={t.accent}>{item.line2}</span>
          </h3>
          <p className="mt-5 max-w-[420px] text-[17px] leading-relaxed text-ink-2">{item.text}</p>
          {item.widget && <div className="mt-8 lg:mt-auto lg:pt-8 [&>*]:mx-0">{item.widget}</div>}
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[#EDE2D6] lg:aspect-auto lg:min-h-[440px]">
          <ArtSlot
            name={item.art}
            alt={item.alt}
            className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/card:scale-[1.03]"
            fallback={null}
          />
        </div>
      </article>
    </div>
  );
}

export function Features() {
  const [toast, setToast] = useState<ToastData | null>(null);
  const close = useCallback(() => setToast(null), []);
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
          const nextTop = next.getBoundingClientRect().top;
          const pinTop = STICK + i * STEP;
          const covered = Math.min(1, Math.max(0, (pinTop + h - nextTop) / h));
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
      tone: "blue",
      line1: "Looks like",
      line2: "the real thing.",
      text: "Realistic previews for Instagram, TikTok, Facebook, LinkedIn and X, including posts, reels, stories and carousels.",
      art: "card-preview",
      alt: "Three clay phones on a plinth, the middle one playing a coral video",
      widget: null,
    },
    {
      tag: "Feedback",
      tone: "coral",
      line1: "Feedback stays",
      line2: "where it belongs.",
      text: "Comments are attached to the content, so feedback is clear, organised and easy to act on.",
      art: "card-feedback",
      alt: "Clay photo frame with two coral pins and a speech bubble tied to one",
      widget: <Thread />,
    },
    {
      tag: "Approval",
      tone: "green",
      line1: "Approval is",
      line2: "one tap away.",
      text: "Approve or request changes with a single click. Clear decisions, clear status.",
      art: "card-approval",
      alt: "Clay toggle switched on with a coral check, beside a coral stamp",
      widget: <ApprovalControl onToast={setToast} />,
    },
    {
      id: "share",
      tag: "Share",
      tone: "amber",
      line1: "Your clients don\u2019t",
      line2: "need an account.",
      text: "Send a link and review starts immediately. No sign-up, no passwords, no friction.",
      art: "card-share",
      alt: "Charcoal and coral clay chain links with a paper plane flying through",
      widget: <ShareCard onToast={setToast} />,
    },
  ];

  return (
    <section id="features" aria-label="Features" className="pb-24">
      <Container className="flex flex-col gap-5 lg:gap-8">
        {items.map((it, i) => (
          <StackCard
            key={it.tag}
            item={it}
            index={i}
            innerRef={(el) => {
              cards.current[i] = el;
            }}
          />
        ))}
      </Container>
      {toast && <Toast key={toast.id} toast={toast} onClose={close} />}
    </section>
  );
}

/** Comment thread for the feedback card; Mehdi's reply arrives after a typing pause. */
function Thread() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      setStep(2);
      return;
    }
    const el = ref.current;
    if (!el) return;
    let timers: number[] = [];
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        timers = [
          window.setTimeout(() => setStep(1), 500),
          window.setTimeout(() => setStep(2), 2000),
        ];
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className="w-full max-w-[300px] space-y-4 rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)]"
    >
      <div className="flex gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-canvas text-xs font-semibold">
          S
        </span>
        <div className="min-w-0">
          <p className="flex items-baseline justify-between gap-2 text-xs">
            <span className="font-semibold">Sarah (Client)</span>
            <span className="text-slate">2h ago</span>
          </p>
          <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
            Can we try a brighter version?
          </p>
        </div>
      </div>
      <div className="flex min-h-[52px] gap-2.5" aria-live="polite">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-coral-soft text-xs font-semibold text-coral-text">
          M
        </span>
        {step < 2 ? (
          <span
            className={cn(
              "tw-typing mt-2.5 inline-flex gap-1 text-slate",
              step === 0 && "opacity-0",
            )}
            aria-label="Mehdi is typing"
          >
            <span />
            <span />
            <span />
          </span>
        ) : (
          <div className="tw-arrive min-w-0">
            <p className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold">Mehdi (Agency)</span>
              <span className="text-slate">1h ago</span>
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
              Done! Here&rsquo;s the updated one.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
