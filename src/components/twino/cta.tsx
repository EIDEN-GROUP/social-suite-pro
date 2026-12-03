import { useEffect, useRef, useState } from "react";
import { Building2, Check, ChevronLeft, Link2, Mail, MessageCircle, UserRound } from "lucide-react";
import { TwinoMark } from "./logo";
import { cn } from "@/lib/utils";
import { ArtSlot } from "./art";
import { BrandIcon } from "./brand-icons";
import agencyFace from "@/assets/twino/img/agency-face-sq-sm.webp";
import { Container, Photo, WidePhoto, useInView, useReducedMotion, type Shot } from "./shared";
import { pillClass, PillKnob } from "./split-cta";
import { useL } from "@/lib/i18n";

/** TODO(owner): confirm the real inbox before launch. */
export const CONTACT_EMAIL = "dev@eiden-group.com";

const CHIPS = [
  { en: "Exact previews", fr: "Aperçus fidèles" },
  { en: "Comments on the post", fr: "Commentaires sur le post" },
  { en: "One-tap approval", fr: "Validation d’un geste" },
  { en: "One link per client", fr: "Un lien par client" },
];

/* 0 sent · 1 client is looking · 2 comment · 3 approved (2.2s per beat) */
const BEATS = [
  {
    label: "Sent for review",
    fr: "Envoyé pour validation",
    tone: "bg-[#F0EEEA] text-ink-2",
    time: "11:30",
  },
  {
    label: "Client is reviewing",
    fr: "En cours de relecture",
    tone: "bg-pending-soft text-pending-ink",
    time: "11:34",
  },
  { label: "1 comment", fr: "1 commentaire", tone: "bg-coral-soft text-coral-text", time: "11:38" },
  { label: "Approved", fr: "Validé", tone: "bg-success-soft text-success-ink", time: "11:42" },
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

function Stage({ screen }: { screen?: React.ReactNode }) {
  const L = useL();
  const [ref, beat] = useBeat();
  const b = BEATS[beat]!;
  const approved = beat === FINAL;

  return (
    <div
      ref={ref}
      className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-[#FF9C7F] sm:aspect-[16/10] lg:aspect-[16/9]"
    >
      {/* the scene */}
      <ArtSlot
        name="cta-scene"
        alt={L(
          "Three friends at a coral table, two of them laughing at a phone",
          "Trois amis à une table corail, deux d’entre eux rient devant un téléphone",
        )}
        className="absolute inset-0 object-[60%_50%]"
        fallback={
          <WidePhoto
            name="atelier-nacre"
            alt={L("Inside a small eyewear shop", "Dans une petite boutique de lunettes")}
            className="absolute inset-0 object-[60%_50%]"
            sizes="(min-width: 1024px) 1300px, 100vw"
          />
        }
      />

      {/* see-through phone frame over the scene */}
      <div className="absolute bottom-[-6%] left-[6%] top-[7%] z-10 lg:bottom-[4%] lg:top-[4%] w-[56%] rounded-[clamp(28px,4vw,52px)] border-[clamp(7px,0.9vw,11px)] border-[#1d1d1d] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55),inset_0_0_0_1px_rgba(255,255,255,0.18)] sm:w-[30%] lg:w-[29%] xl:w-[27%]">
        {screen && (
          <div className="absolute inset-0 hidden overflow-hidden rounded-[clamp(20px,3.2vw,42px)] lg:block isolate">
            {screen}
          </div>
        )}
        <span
          aria-hidden
          className="absolute left-1/2 top-[2.2%] z-10 flex h-[clamp(18px,2.2vw,28px)] w-[36%] -translate-x-1/2 items-center justify-end rounded-full bg-[#1d1d1d] pr-[6%]"
        >
          <span className="h-[40%] w-auto aspect-square rounded-full bg-[#2c3a4a]" />
        </span>
        <span
          aria-hidden
          className="absolute left-1/2 top-[9%] inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/85 lg:hidden px-2.5 py-1 font-mono text-[10px] text-ink backdrop-blur-sm sm:text-[11px]"
        >
          <Link2 className="h-3 w-3 text-coral-text" /> twino.ma/review/winter
        </span>
      </div>

      {/* client card on the phone edge */}
      <div className="absolute left-[18%] top-[51%] z-20 flex items-center gap-2.5 rounded-[16px] bg-white py-2 pl-2 pr-4 shadow-[var(--shadow-floating)] sm:left-[22%] sm:top-[58%] lg:left-[37%] lg:top-[64%]">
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
            {approved
              ? L("Approved all 9 posts", "A validé les 9 publications")
              : L("Reviewing on her phone", "Relit sur son téléphone")}
          </span>
        </span>
      </div>

      {/* feature chips */}
      <ul className="absolute right-3 top-3 hidden flex-col items-end gap-2 sm:flex lg:right-5 lg:top-5">
        {CHIPS.map((c, k) => (
          <li
            key={c.en}
            className="studio-float rounded-full bg-white/95 px-4 py-2 text-[14px] font-medium text-ink shadow-[0_6px_18px_-8px_rgba(0,0,0,0.35)] lg:text-[15px]"
            style={{ animationDelay: `${k * -1.4}s`, animationDuration: "7s" }}
          >
            {L(c.en, c.fr)}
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
            <p className="text-[15px] font-semibold text-ink">
              {L("Instagram post", "Publication Instagram")}
            </p>
            <p className="text-[12px] text-slate">
              {L("account: @ateliernacre", "compte : @ateliernacre")}
            </p>
          </div>
        </div>
        <dl className="mt-3 space-y-2 border-t border-mist pt-3 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate">{L("Status", "Statut")}</dt>
            <dd
              key={beat}
              className={cn(
                "tw-arrive inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
                b.tone,
              )}
            >
              {approved && <Check className="h-3 w-3" strokeWidth={3} />}
              {beat === 2 && <MessageCircle className="h-3 w-3" />}
              {L(b.label, b.fr)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate">{L("Last update", "Dernière mise à jour")}</dt>
            <dd className="font-mono tabular-nums text-ink">{b.time}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

const SIZES = ["1 to 5", "6 to 20", "20+"] as const;
const SIZE_FR: Record<(typeof SIZES)[number], string> = {
  "1 to 5": "1 à 5",
  "6 to 20": "6 à 20",
  "20+": "20+",
};

const FLOAT_LABEL =
  "pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 text-[13px] text-slate transition-all duration-200 peer-focus:top-2.5 peer-focus:text-[10px] peer-focus:text-coral-text peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:text-[10px]";

/** Input wrapper with a leading icon, floating label and a check once valid. */
function Field({
  icon: Icon,
  ok,
  label,
  children,
}: {
  icon: typeof Link2;
  ok: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="relative block">
      {children}
      <Icon
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate"
        aria-hidden
      />
      <span className={FLOAT_LABEL}>{label}</span>
      <span
        aria-hidden
        className={cn(
          "absolute right-2.5 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full bg-success-ink text-white transition-[transform,opacity] duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]",
          ok ? "scale-100 opacity-100" : "scale-50 opacity-0",
        )}
      >
        <Check className="h-3 w-3" strokeWidth={3.5} />
      </span>
    </label>
  );
}

/** Set-up request. There is no backend for leads yet, so it opens an email with everything filled in. */
function SetupForm({ glass = false }: { glass?: boolean }) {
  const L = useL();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agency, setAgency] = useState("");
  const [size, setSize] = useState<(typeof SIZES)[number]>("6 to 20");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr(L("Add your name", "Indiquez votre nom"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setErr(
        L(
          "Enter a work email, like you@agency.com",
          "Saisissez un e-mail pro, par exemple vous@agence.com",
        ),
      );
    setErr("");
    const body = L(
      `Hi Twino,\n\nWe'd like to set up an approval room.\n\nName: ${name.trim()}\nEmail: ${email.trim()}\nAgency: ${agency.trim() || "-"}\nClients: ${size}\n`,
      `Bonjour Twino,\n\nNous souhaitons ouvrir un espace de validation.\n\nNom : ${name.trim()}\nE-mail : ${email.trim()}\nAgence : ${agency.trim() || "-"}\nClients : ${SIZE_FR[size]}\n`,
    );
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      L(
        `Approval room for ${agency.trim() || name.trim()}`,
        `Espace de validation pour ${agency.trim() || name.trim()}`,
      ),
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  const slug =
    (agency || name)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || L("your-agency", "votre-agence");
  const brand = agency.trim() || L("Your agency", "Votre agence");
  const initials = brand
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const okName = name.trim().length > 1;
  const okAgency = agency.trim().length > 1;
  const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const done = [okName, okAgency, okEmail].filter(Boolean).length;
  const ready = done === 3;
  const faces: Shot[] = ["atlas-tea", "riad-pool", "surf-wave"];
  const nFaces = SIZES.indexOf(size) + 1;

  const field =
    "peer h-11 w-full rounded-[12px] border border-mist bg-[#FAFAF8] pl-9 pr-9 pt-3.5 text-[14px] text-ink outline-none transition-[border-color,background-color] placeholder:text-transparent focus:border-ink focus:bg-white";
  return (
    <div className="relative flex h-full flex-col pt-[52px] xl:pt-[58px]">
      {/* iPhone-style wallpaper */}
      <div
        aria-hidden
        className={cn("absolute inset-0 -z-10", glass && "hidden")}
        style={{
          background:
            "radial-gradient(120% 70% at 0% 0%, #FFB49E 0%, transparent 55%), radial-gradient(90% 60% at 100% 25%, #FF7A5C 0%, transparent 60%), radial-gradient(110% 70% at 30% 100%, #FFD9CC 0%, transparent 60%), linear-gradient(160deg, #FFE3D8, #FFC2AC)",
        }}
      />
      {/* status bar around the notch */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 flex h-[46px] items-center justify-between px-6 text-[11px] font-semibold text-ink"
      >
        <span>9:41</span>
        <span className="flex items-center gap-1">
          <span className="flex items-end gap-[1.5px]">
            {[4, 6, 8, 10].map((h) => (
              <span key={h} className="w-[2.5px] rounded-sm bg-ink" style={{ height: h }} />
            ))}
          </span>
          <span className="relative ml-0.5 h-[10px] w-[20px] rounded-[3px] border border-ink/70 p-[1.5px]">
            <span className="block h-full w-[75%] rounded-[1.5px] bg-ink" />
          </span>
        </span>
      </div>

      {/* app bar */}
      <div className="flex items-center justify-between px-4 pb-2.5">
        <span
          aria-hidden
          className="grid h-7 w-7 place-items-center rounded-full bg-white/60 text-ink-2 backdrop-blur-sm"
        >
          <ChevronLeft className="h-4 w-4" />
        </span>
        <span
          className={cn(
            "text-[13px] font-semibold",
            glass ? "rounded-full bg-white/80 px-2.5 py-0.5 text-ink" : "text-ink",
          )}
        >
          {L("New room", "Nouvel espace")}
        </span>
        <TwinoMark className="h-6 w-6" />
      </div>

      <div
        className={cn(
          "mx-2.5 mb-2 flex flex-1 flex-col rounded-[26px] px-3 pb-3 pt-3 xl:px-3.5",
          glass ? "justify-end" : "bg-white/55 backdrop-blur-xl",
        )}
      >
        {/* the room, filling in as they type */}
        <div className="rounded-[16px] bg-white/80 p-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full font-display text-[13px] font-bold text-white transition-colors duration-300",
                okAgency ? "bg-coral-strong" : "bg-coral-soft",
              )}
            >
              {okAgency ? (
                initials
              ) : (
                <img src={agencyFace} alt="" className="h-full w-full object-cover" />
              )}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate font-display text-[1rem] text-ink">{brand}</p>
              <p className="flex items-center gap-1 truncate font-mono text-[10px] text-slate">
                <Link2 className="h-2.5 w-2.5 shrink-0 text-coral-text" />
                twino.ma/c/<span className="text-ink">{slug}</span>
              </p>
            </div>
            <span
              className="flex shrink-0 -space-x-1.5"
              aria-label={L(`${size} clients`, `${SIZE_FR[size]} clients`)}
            >
              {faces.slice(0, nFaces).map((f) => (
                <span
                  key={f}
                  className="tw-arrive block h-6 w-6 overflow-hidden rounded-full ring-2 ring-white"
                >
                  <Photo shot={f} sizes="24px" alt="" />
                </span>
              ))}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="flex h-1.5 flex-1 gap-1">
              {[0, 1, 2].map((k) => (
                <span key={k} className="h-full flex-1 overflow-hidden rounded-full bg-canvas">
                  <span
                    className="block h-full rounded-full bg-success transition-[width] duration-500"
                    style={{ width: k < done ? "100%" : "0%" }}
                  />
                </span>
              ))}
            </span>
            <span className="text-[10px] font-semibold tabular-nums text-ink-2">
              {L(`${done} of 3 ready`, `${done} sur 3 remplis`)}
            </span>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-2">
          <Field icon={UserRound} ok={okName} label={L("Your name", "Votre nom")}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder=" "
              autoComplete="name"
              className={field}
            />
          </Field>
          <Field icon={Building2} ok={okAgency} label={L("Agency", "Agence")}>
            <input
              value={agency}
              onChange={(e) => setAgency(e.target.value)}
              placeholder=" "
              autoComplete="organization"
              className={field}
            />
          </Field>
          <Field icon={Mail} ok={okEmail} label={L("Work email", "E-mail pro")}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder=" "
              autoComplete="email"
              aria-invalid={!!err}
              className={field}
            />
          </Field>
          <div
            role="group"
            aria-label={L("How many clients", "Combien de clients")}
            className="grid grid-cols-3 gap-1 rounded-full bg-white/50 p-1"
          >
            {SIZES.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={size === v}
                onClick={() => setSize(v)}
                className={cn(
                  "h-8 rounded-full text-[11px] font-medium transition-colors",
                  size === v
                    ? "bg-white text-ink shadow-[0_2px_8px_-3px_rgba(34,34,34,0.3)]"
                    : "text-ink-2",
                )}
              >
                {L(v, SIZE_FR[v])}
              </button>
            ))}
          </div>
          {err && <p className="text-[12px] text-danger-ink">{err}</p>}
          <button
            type="submit"
            className={pillClass(
              "coral",
              "md",
              cn(
                "mt-1 w-full transition-shadow duration-500",
                ready && "shadow-[0_12px_28px_-10px_rgba(212,61,26,0.9)]",
              ),
            )}
          >
            <span className="tw-pill-label relative whitespace-nowrap">
              {ready
                ? L("Set up my room", "Créer mon espace")
                : L("Fill in to set up", "Remplissez pour commencer")}
            </span>
            <PillKnob tone="coral" size="md" />
          </button>
          <p
            className={cn(
              "text-center text-[10px] text-ink-2",
              glass && "mx-auto rounded-full bg-white/80 px-2.5 py-0.5",
            )}
          >
            {L(
              "Opens your email app with these details.",
              "Ouvre votre messagerie avec ces informations.",
            )}
          </p>
        </form>
      </div>
      <span aria-hidden className="mx-auto mb-2 h-1 w-24 shrink-0 rounded-full bg-ink" />
    </div>
  );
}

export function FinalCta() {
  const L = useL();
  return (
    <section id="cta" aria-labelledby="cta-title" className="pb-10 pt-8 sm:pt-12">
      <Container>
        <div className="grid grid-cols-1 items-end gap-6 pb-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-12 lg:pb-10">
          <h2
            id="cta-title"
            data-reveal="lines"
            className="text-[2.3rem] font-bold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[3.4rem] lg:text-[4rem]"
          >
            <span className="ln">
              <span>
                {L("Still approving in WhatsApp?", "Encore des validations sur WhatsApp ?")}
              </span>
            </span>
            <span className="ln">
              <span className="text-coral-text">{L("You don’t have to.", "Plus besoin.")}</span>
            </span>
          </h2>
          <ul data-reveal className="space-y-2 text-[15px] text-ink-2">
            {[
              L("Exact previews for every platform", "Des aperçus fidèles pour chaque réseau"),
              L("Clients approve from one link", "Vos clients valident depuis un seul lien"),
              L("No account for them, ever", "Aucun compte à créer pour eux, jamais"),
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
        <div data-reveal="wipe">
          <Stage screen={<SetupForm glass />} />
        </div>
        {/* phones and tablets: the frame is too narrow, so the form sits under the photo */}
        <div className="relative mx-auto mt-4 max-w-[400px] overflow-hidden rounded-[40px] border-[8px] border-[#1d1d1d] isolate shadow-[var(--shadow-floating)] lg:hidden">
          <span
            aria-hidden
            className="absolute left-1/2 top-2.5 h-6 w-28 -translate-x-1/2 rounded-full bg-[#1d1d1d]"
          />
          <SetupForm />
        </div>
      </Container>
    </section>
  );
}
