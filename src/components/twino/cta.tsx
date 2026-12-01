import { useEffect, useRef, useState } from "react";
import { Check, MessageCircle, Link2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { BrandIcon } from "./brand-icons";
import { Container, Photo, WidePhoto, useInView, useReducedMotion } from "./shared";
import { pillClass, PillKnob } from "./split-cta";

/** TODO(owner): confirm the real inbox before launch. */
export const CONTACT_EMAIL = "hello@twino.ma";

const CHIPS = ["Exact previews", "Comments on the post", "One-tap approval", "One link per client"];

/* 0 sent · 1 client is looking · 2 comment · 3 approved (2.2s per beat) */
const BEATS = [
  { label: "Sent for review", tone: "bg-[#F0EEEA] text-ink-2", time: "11:30" },
  { label: "Client is reviewing", tone: "bg-pending-soft text-pending-ink", time: "11:34" },
  { label: "1 comment", tone: "bg-coral-soft text-coral-text", time: "11:38" },
  { label: "Approved", tone: "bg-success-soft text-success-ink", time: "11:42" },
];
const FINAL = BEATS.length - 1;

function useBeat() {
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
    const id = window.setInterval(() => setI((v) => (v + 1) % (BEATS.length + 1)), 2200);
    return () => clearInterval(id);
  }, [live, reduced]);
  return [ref, Math.min(i, FINAL)] as const;
}

function Stage() {
  const [ref, beat] = useBeat();
  const b = BEATS[beat]!;
  const approved = beat === FINAL;

  return (
    <div
      ref={ref}
      className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-[#FF9C7F] sm:aspect-[16/10] lg:aspect-[2/1]"
    >
      {/* the scene */}
      <ArtSlot
        name="cta-scene"
        alt="Three friends at a coral table, two of them laughing at a phone"
        className="absolute inset-0 object-[60%_50%]"
        fallback={
          <WidePhoto
            name="atelier-nacre"
            alt="Inside a small eyewear shop"
            className="absolute inset-0 object-[60%_50%]"
            sizes="(min-width: 1024px) 1300px, 100vw"
          />
        }
      />

      {/* see-through phone frame over the scene */}
      <div
        aria-hidden
        className="absolute bottom-[-6%] left-[6%] top-[7%] w-[56%] rounded-[clamp(28px,4vw,52px)] border-[clamp(7px,0.9vw,11px)] border-[#1d1d1d] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55),inset_0_0_0_1px_rgba(255,255,255,0.18)] sm:w-[30%] lg:w-[26%]"
      >
        <span className="absolute left-1/2 top-[2.2%] flex h-[clamp(18px,2.2vw,28px)] w-[36%] -translate-x-1/2 items-center justify-end rounded-full bg-[#1d1d1d] pr-[6%]">
          <span className="h-[40%] w-auto aspect-square rounded-full bg-[#2c3a4a]" />
        </span>
        <span className="absolute left-1/2 top-[9%] inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/85 px-2.5 py-1 font-mono text-[10px] text-ink backdrop-blur-sm sm:text-[11px]">
          <Link2 className="h-3 w-3 text-coral-text" /> twino.ma/review/winter
        </span>
      </div>

      {/* client card on the phone edge */}
      <div className="absolute left-[18%] top-[51%] flex items-center gap-2.5 rounded-[16px] bg-white py-2 pl-2 pr-4 shadow-[var(--shadow-floating)] sm:left-[22%] sm:top-[58%] lg:left-[19%]">
        <span className="relative">
          <span className="block h-9 w-9 overflow-hidden rounded-full">
            <Photo shot="atelier-window" sizes="36px" alt="" />
          </span>
          <span
            className={cn(
              "absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-white transition-colors duration-500",
              approved ? "bg-success" : "bg-pending",
            )}
          />
        </span>
        <span className="leading-tight">
          <span className="block text-[13px] font-semibold text-ink">Leila, Atelier Nacre</span>
          <span className="block text-[11px] text-slate">
            {approved ? "Approved all 9 posts" : "Reviewing on her phone"}
          </span>
        </span>
      </div>

      {/* feature chips */}
      <ul className="absolute right-3 top-3 hidden flex-col items-end gap-2 sm:flex lg:right-5 lg:top-5">
        {CHIPS.map((c, k) => (
          <li
            key={c}
            className="studio-float rounded-full bg-white/95 px-4 py-2 text-[14px] font-medium text-ink shadow-[0_6px_18px_-8px_rgba(0,0,0,0.35)] lg:text-[15px]"
            style={{ animationDelay: `${k * -1.4}s`, animationDuration: "7s" }}
          >
            {c}
          </li>
        ))}
      </ul>

      {/* live post card */}
      <div className="absolute bottom-3 right-3 w-[min(330px,calc(100%-24px))] rounded-[20px] bg-white p-4 shadow-[var(--shadow-floating)] lg:bottom-6 lg:right-6">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas">
            <BrandIcon id="instagram" className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold text-ink">Instagram post</p>
            <p className="text-[12px] text-slate">account: @ateliernacre</p>
          </div>
        </div>
        <dl className="mt-3 space-y-2 border-t border-mist pt-3 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate">Status</dt>
            <dd
              key={beat}
              className={cn(
                "tw-arrive inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                b.tone,
              )}
            >
              {approved && <Check className="h-3 w-3" strokeWidth={3} />}
              {beat === 2 && <MessageCircle className="h-3 w-3" />}
              {b.label}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate">Last update</dt>
            <dd className="font-mono tabular-nums text-ink">{b.time}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

const SIZES = ["1 to 5", "6 to 20", "20+"] as const;

/** Set-up request. There is no backend for leads yet, so it opens an email with everything filled in. */
function SetupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agency, setAgency] = useState("");
  const [size, setSize] = useState<(typeof SIZES)[number]>("6 to 20");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr("Add your name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setErr("Enter a work email, like you@agency.com");
    setErr("");
    const body = `Hi Twino,\n\nWe'd like to set up an approval room.\n\nName: ${name.trim()}\nEmail: ${email.trim()}\nAgency: ${agency.trim() || "-"}\nClients: ${size}\n`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `Approval room for ${agency.trim() || name.trim()}`,
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  const slug =
    (agency || name)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "your-agency";
  const brand = agency.trim() || "Your agency";
  const initials = brand
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const field =
    "peer h-12 w-full rounded-[14px] border border-white/10 bg-white/[0.06] px-4 pt-4 text-[15px] text-white outline-none transition-[border-color,background-color] placeholder:text-transparent focus:border-coral focus:bg-white/[0.09]";
  const floatLabel =
    "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[14px] text-white/50 transition-all duration-200 peer-focus:top-3 peer-focus:text-[11px] peer-focus:text-coral peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:text-[11px]";

  return (
    <div className="relative">
      {/* soft coral glow behind the card */}
      <div aria-hidden className="absolute -inset-3 -z-10 rounded-[36px] bg-coral/25 blur-2xl" />
      <div className="overflow-hidden rounded-[28px] bg-ink text-white shadow-[0_40px_80px_-30px_rgba(34,34,34,0.7)]">
        {/* live room preview */}
        <div className="relative border-b border-white/10 bg-gradient-to-br from-[#2b2b2b] to-ink px-5 pb-4 pt-4 sm:px-6">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="ml-2 inline-flex min-w-0 items-center gap-1.5 truncate rounded-full bg-white/[0.07] px-3 py-1 font-mono text-[11px] text-white/70">
              <Link2 className="h-3 w-3 shrink-0 text-coral" />
              <span className="truncate">
                twino.ma/c/<span className="text-white">{slug}</span>
              </span>
            </span>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-coral-strong font-display text-[15px] font-bold ring-2 ring-coral/40 ring-offset-2 ring-offset-ink">
              {initials}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate font-display text-[1.2rem]">{brand}</p>
              <p className="text-[12px] text-white/55">Approval room · {size} clients</p>
            </div>
            <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-semibold text-[#5FD3A2] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5FD3A2]" /> Ready to set up
            </span>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="space-y-3 p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="relative block">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder=" "
                autoComplete="name"
                className={field}
              />
              <span className={floatLabel}>Your name</span>
            </label>
            <label className="relative block">
              <input
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                placeholder=" "
                autoComplete="organization"
                className={field}
              />
              <span className={floatLabel}>Agency</span>
            </label>
          </div>
          <label className="relative block">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder=" "
              autoComplete="email"
              aria-invalid={!!err}
              className={field}
            />
            <span className={floatLabel}>Work email</span>
          </label>

          <div>
            <p className="mb-2 text-[13px] text-white/60">How many clients do you manage?</p>
            <div role="group" aria-label="How many clients" className="grid grid-cols-3 gap-2">
              {SIZES.map((v, k) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={size === v}
                  onClick={() => setSize(v)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-[14px] border py-2.5 text-[13px] font-medium transition-colors",
                    size === v
                      ? "border-coral bg-coral/15 text-white"
                      : "border-white/10 text-white/60 hover:border-white/25 hover:text-white",
                  )}
                >
                  <span className="flex -space-x-1.5" aria-hidden>
                    {Array.from({ length: k + 1 }, (_, j) => (
                      <span
                        key={j}
                        className={cn(
                          "h-4 w-4 rounded-full ring-2 ring-ink",
                          size === v ? ["bg-coral", "bg-[#FFB49E]", "bg-white"][j] : "bg-white/25",
                        )}
                      />
                    ))}
                  </span>
                  {v}
                </button>
              ))}
            </div>
          </div>

          {err && <p className="text-[13px] text-[#FF8A73]">{err}</p>}
          <button type="submit" className={pillClass("coral", "lg", "w-full")}>
            <span className="tw-pill-label relative whitespace-nowrap">Set up my room</span>
            <PillKnob tone="coral" size="lg" />
          </button>
          <p className="text-center text-[12px] text-white/45">
            Opens your email app with these details.
          </p>
        </form>
      </div>
    </div>
  );
}

export function FinalCta() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="pb-10 pt-8 sm:pt-12">
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 pb-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14 lg:pb-10">
          <div>
            <h2
              id="cta-title"
              data-reveal="lines"
              className="text-[2.3rem] font-bold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[3.4rem] lg:text-[4rem]"
            >
              <span className="ln">
                <span>Still approving in WhatsApp?</span>
              </span>
              <span className="ln">
                <span className="text-coral-text">You don&rsquo;t have to.</span>
              </span>
            </h2>
            <ul data-reveal className="mt-6 space-y-2 text-[15px] text-ink-2">
              {[
                "Exact previews for every platform",
                "Clients approve from one link",
                "No account for them, ever",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-coral-soft text-coral-text">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div data-reveal>
            <SetupForm />
          </div>
        </div>
        <div data-reveal="wipe">
          <Stage />
        </div>
      </Container>
    </section>
  );
}
