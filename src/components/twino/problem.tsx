import { Check, CheckCheck, Clock, FileImage, Mail, MessagesSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, Photo, useReducedMotion, useScrollProgress } from "./shared";
import { GhostCta } from "./split-cta";
import { useL } from "@/lib/i18n";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/* What the client thread looks like, one beat per scroll step. */
const THREAD = [
  {
    me: false,
    text: "Can you send the other version?",
    fr: "Vous pouvez m’envoyer l’autre version ?",
    time: "10:24",
    at: 0.05,
  },
  {
    me: true,
    text: "Here it is",
    fr: "La voici",
    file: "summer_v3_FINAL.jpg",
    time: "10:31",
    at: 0.2,
  },
  {
    me: false,
    text: "I approved the old version...",
    fr: "J’avais validé l’ancienne version...",
    time: "11:18",
    at: 0.42,
  },
] as const;

function Phone({ t, done }: { t: number; done: boolean }) {
  const L = useL();
  return (
    <div className="relative w-[280px] rounded-[44px] bg-white p-2.5 shadow-[0_50px_90px_-40px_rgba(34,34,34,0.45),0_0_0_1px_rgba(34,34,34,0.06)] sm:w-[300px]">
      <div className="overflow-hidden rounded-[36px] bg-gradient-to-b from-[#FFE7DE] via-[#FFF6F2] to-[#F6F5F2]">
        {/* status bar */}
        <div className="flex items-center justify-between px-6 pt-4 text-[13px] font-semibold text-ink">
          <span>09:41</span>
          <span className="h-[22px] w-[84px] rounded-full bg-ink" aria-hidden />
          <span className="flex items-end gap-[2px]" aria-hidden>
            {[5, 7, 9, 11].map((h) => (
              <span key={h} className="w-[3px] rounded-sm bg-ink" style={{ height: h }} />
            ))}
          </span>
        </div>

        {/* chat header */}
        <div className="mt-4 flex items-center gap-2.5 px-5">
          <span className="h-10 w-10 overflow-hidden rounded-full">
            <Photo shot="atelier-window" sizes="40px" alt="" />
          </span>
          <div className="leading-tight">
            <p className="text-[15px] font-semibold text-ink">
              {L("Leila, client", "Leila, cliente")}
            </p>
            <p className="text-[12px] text-slate">
              {t > 0.5 && !done ? L("typing…", "écrit…") : L("online", "en ligne")}
            </p>
          </div>
        </div>

        {/* thread */}
        <div className="mt-4 flex min-h-[380px] flex-col gap-2.5 px-4 pb-6">
          <span className="mx-auto rounded-full bg-white/80 px-3 py-0.5 text-[11px] font-medium text-slate">
            {L("Today", "Aujourd’hui")}
          </span>
          {THREAD.map((m) => {
            const shown = t >= m.at;
            return (
              <div
                key={m.text}
                className={cn(
                  "max-w-[86%] rounded-[16px] px-3 py-2 text-[14px] leading-snug text-ink shadow-[0_1px_2px_rgba(34,34,34,0.08)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                  m.me
                    ? "self-end rounded-br-[5px] bg-[#FFDCD1]"
                    : "self-start rounded-bl-[5px] bg-white",
                  shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                  done && "opacity-50",
                )}
              >
                {"file" in m && (
                  <span className="mb-1.5 flex items-center gap-2 rounded-[10px] bg-white/70 px-2 py-1.5 text-[12px] font-medium">
                    <FileImage className="h-4 w-4 text-coral-text" aria-hidden />
                    {m.file}
                  </span>
                )}
                <span className={cn(done && "line-through decoration-slate/60")}>
                  {L(m.text, m.fr)}
                </span>
                <span className="ml-2 inline-flex items-center gap-0.5 align-bottom font-mono text-[10px] text-slate">
                  {m.time}
                  {m.me && <CheckCheck className="h-3 w-3 text-[#53bdeb]" aria-hidden />}
                </span>
              </div>
            );
          })}
          {t > 0.5 && !done && (
            <span
              className="flex w-14 gap-1 self-start rounded-[14px] bg-white px-3 py-2.5"
              aria-hidden
            >
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function Problem() {
  const L = useL();
  const reduced = useReducedMotion();
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  // t runs 0 -> 1 while the stage travels from the lower third to the middle of the screen
  const t = reduced ? 1 : clamp((p - 0.15) / 0.4);
  const count = Math.round(clamp((t - 0.72) / 0.26) * 8);
  const done = count === 8;
  const mail = t >= 0.3;

  return (
    <section
      aria-labelledby="problem-title"
      className="relative overflow-hidden pb-10 pt-20 sm:pt-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-8">
          <div className="max-w-[560px]">
            <h2
              id="problem-title"
              data-reveal="lines"
              className="text-[2.3rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.5rem]"
            >
              <span className="ln">
                <span>{L("Somewhere between", "Entre « Ça me plaît »")}</span>
              </span>
              <span className="ln">
                <span>{L("\u201cLooks good\u201d and", "et « Validé »,")}</span>
              </span>
              <span className="ln">
                <span>{L("\u201cApproved\u201d, campaigns", "vos campagnes")}</span>
              </span>
              <span className="ln">
                <span className="text-coral-text">{L("go to die.", "prennent l’eau.")}</span>
              </span>
            </h2>
            <p data-reveal className="mt-6 max-w-[440px] text-lg leading-relaxed text-ink-2">
              {L(
                "Feedback in WhatsApp, questions by email, files called FINAL_v3. Nobody is sure which version got the yes.",
                "Des retours sur WhatsApp, des questions par e-mail, des fichiers FINAL_v3. Personne ne sait plus quelle version a reçu le oui.",
              )}
            </p>
            <div data-reveal className="mt-8">
              <GhostCta href="#how">
                {L("See how Twino fixes it", "Voir comment Twino règle ça")}
              </GhostCta>
            </div>
          </div>

          {/* Stage */}
          <div
            ref={ref}
            className="relative mx-auto flex w-full max-w-[640px] justify-center py-10 lg:py-16"
          >
            {/* soft rings */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              {[640, 480, 330].map((s) => (
                <span
                  key={s}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#F2E4DE] bg-[#FFF8F5]/40"
                  style={{ width: s, height: s }}
                />
              ))}
            </div>

            <div className="relative transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] lg:-rotate-3">
              <Phone t={t} done={done} />
            </div>

            {/* email, sticking out of the phone on the left */}
            <div
              className={cn(
                "absolute -left-2 top-[46%] hidden w-[215px] items-start gap-3 rounded-[18px] bg-white p-3.5 shadow-[var(--shadow-floating)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)] sm:flex lg:-left-12",
                mail ? "translate-x-0 opacity-100" : "-translate-x-6 opacity-0",
                done && "opacity-60",
              )}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EAF0FC] text-[#2349A3]">
                <Mail className="h-4 w-4" aria-hidden />
              </span>
              <p
                className={cn(
                  "flex-1 text-[14px] leading-snug text-ink",
                  done && "line-through decoration-slate/60",
                )}
              >
                {L("Which post was this again?", "C’était quelle publication, déjà ?")}
              </p>
              <span className="self-end font-mono text-[11px] text-slate">11:07</span>
            </div>

            {/* peach tile, top right */}
            <div className="absolute right-0 top-[4%] hidden w-[150px] rotate-[4deg] rounded-[22px] bg-[#FFD9CC] p-4 shadow-[0_18px_36px_-20px_rgba(212,61,26,0.5)] sm:block lg:right-2">
              <MessagesSquare className="h-6 w-6 text-coral-text" aria-hidden />
              <p className="mt-5 text-[13px] text-ink-2">
                {L("Feedback spread across", "Des retours éparpillés sur")}
              </p>
              <p className="font-heading text-[26px] font-bold leading-tight text-ink">
                {L("3 apps", "3 applis")}
              </p>
            </div>

            {/* waiting tile, bottom left */}
            <div
              className={cn(
                "absolute bottom-[6%] left-[4%] hidden w-[150px] -rotate-[3deg] rounded-[22px] p-4 shadow-[0_18px_36px_-20px_rgba(34,34,34,0.35)] transition-colors duration-500 sm:block",
                done ? "bg-success-soft" : "bg-pending-soft",
              )}
            >
              {done ? (
                <Check className="h-6 w-6 text-success-ink" strokeWidth={2.5} aria-hidden />
              ) : (
                <Clock className="h-6 w-6 text-pending-ink" aria-hidden />
              )}
              <p className="mt-5 text-[13px] text-ink-2">
                {done
                  ? L("Approved", "Validé")
                  : L("Waiting for approval", "En attente de validation")}
              </p>
              <p className="font-heading text-[26px] font-bold leading-tight text-ink">
                {done ? L("Today", "Aujourd’hui") : L("6 days", "6 jours")}
              </p>
            </div>

            {/* campaign card, over the phone edge */}
            <div
              className={cn(
                "absolute -bottom-2 right-0 w-[min(300px,92%)] rounded-[20px] bg-white p-4 shadow-[var(--shadow-floating)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] sm:right-[2%] lg:bottom-[8%]",
                done && "scale-[1.04]",
              )}
            >
              <div className="flex items-center gap-3">
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[12px]">
                  <Photo shot="atelier-portrait" sizes="44px" alt="" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-[15px] font-semibold text-ink">
                    {L("Summer Campaign", "Campagne d’été")}
                  </p>
                  <p className="text-[12px] text-slate">{L("8 posts", "8 publications")}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors duration-300",
                    done ? "bg-success-soft text-success-ink" : "bg-pending-soft text-pending-ink",
                  )}
                >
                  {done ? L("Approved", "Validé") : L("In review", "En validation")}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-success transition-[width] duration-300"
                    style={{ width: `${(count / 8) * 100}%` }}
                  />
                </div>
                <span className="w-12 text-right font-mono text-[13px] tabular-nums text-ink-2">
                  {count} / 8
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
