import { useState } from "react";
import { Check } from "lucide-react";
import type { PublicPricing } from "@/lib/pricing.functions";
import { cn } from "@/lib/utils";
import { planFeatures } from "@/lib/plans";
import type { Plan } from "@/lib/workspace";
import { Navbar } from "@/components/twino/navbar";
import { Footer } from "@/components/twino/footer";
import { CONTACT_EMAIL } from "@/components/twino/cta";
import { FAQ_ITEMS } from "@/components/twino/faq";
import { useSmoothScroll } from "@/components/twino/smooth-scroll";
import { FrenchOffer } from "@/components/twino/lang-switch";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { useL, useLocale } from "@/lib/i18n";

type Currency = "MAD" | "EUR";
const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function PricingPage({ data }: { data: PublicPricing }) {
  const { plans, settings } = data;
  const L = useL();
  const locale = useLocale();
  useSmoothScroll();
  const [yearly, setYearly] = useState(false);
  // EUR is what Paddle actually charges; MAD is shown as an estimate only.
  const [cur, setCur] = useState<Currency>("EUR");
  const grid = plans.filter((p) => p.code !== "network");
  const network = plans.find((p) => p.code === "network");
  const price = (p: Plan) => (cur === "MAD" ? p.price_mad : p.price_eur);
  const fmt = (n: number) => (cur === "MAD" ? `${num(n)} MAD` : L(`€${num(n)}`, `${num(n)} €`));
  const extraRoom = cur === "MAD" ? settings?.extra_room_mad : settings?.extra_room_eur;
  const xAccount = cur === "MAD" ? settings?.x_account_mad : settings?.x_account_eur;
  const trialDays = settings?.trial_days ?? 14;

  return (
    <div className="twino min-h-screen overflow-x-clip bg-white text-ink">
      <Navbar />
      <main id="main" className="px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
        <section className="mx-auto max-w-[760px] text-center">
          <h1 className="font-display text-[2.6rem] leading-[1.04] tracking-[-0.035em] sm:text-[3.6rem]">
            {L("Pay per client room, not per click.", "Payez par espace client, pas au clic.")}
          </h1>
          <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-relaxed text-ink-2">
            {L(
              `A room is one client with its own review link. Every new workspace gets ${trialDays} days of Studio, then keeps the Free plan unless you choose another one. No card needed to start.`,
              `Un espace, c’est un client avec son propre lien de validation. Chaque nouvel espace de travail profite de ${trialDays} jours de Studio, puis reste sur la formule Free si vous n’en choisissez pas une autre. Aucune carte bancaire pour commencer.`,
            )}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Toggle
              value={yearly ? "yearly" : "monthly"}
              options={[
                ["monthly", L("Monthly", "Mensuel")],
                ["yearly", L("Yearly · 2 months free", "Annuel · 2 mois offerts")],
              ]}
              onChange={(v) => setYearly(v === "yearly")}
            />
            <Toggle
              value={cur}
              options={[
                ["EUR", "EUR (Paddle)"],
                ["MAD", "MAD (estimate)"],
              ]}
              onChange={(v) => setCur(v as Currency)}
            />
          </div>
        </section>

        <section className="mx-auto mt-12 grid max-w-[1240px] gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {grid.map((p) => {
            const recommended = p.code === "studio";
            const monthly = price(p);
            const shown = yearly ? (monthly * 10) / 12 : monthly;
            return (
              <article
                key={p.code}
                className={cn(
                  "flex flex-col rounded-[28px] p-6 sm:p-7",
                  recommended ? "bg-ink text-white" : "border border-mist bg-white",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-[22px] font-bold tracking-[-0.02em]">
                    {p.name}
                  </h2>
                  {recommended && (
                    <span className="rounded-full bg-coral px-3 py-1 text-[12px] font-semibold text-white">
                      {L("Recommended", "Recommandé")}
                    </span>
                  )}
                </div>
                <p className="mt-5 flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className="font-display text-[2.2rem] leading-none tracking-[-0.03em] 2xl:text-[2.6rem]">
                    {monthly === 0 ? fmt(0) : fmt(shown)}
                  </span>
                  <span className={cn("text-[14px]", recommended ? "text-white/70" : "text-slate")}>
                    {L("/ month", "/ mois")}
                  </span>
                </p>
                <p
                  className={cn(
                    "mt-1.5 min-h-[20px] text-[13px]",
                    recommended ? "text-white/70" : "text-slate",
                  )}
                >
                  {monthly === 0
                    ? L("Free for good", "Gratuit à vie")
                    : yearly
                      ? L(
                          `${fmt(monthly * 10)} billed yearly, excl. VAT`,
                          `${fmt(monthly * 10)} facturés à l’année, HT`,
                        )
                      : L("Billed monthly, excl. VAT", "Facturé au mois, HT")}
                </p>

                <a
                  href={`/auth?mode=signup&plan=${p.code}`}
                  className={pillClass(recommended ? "coral" : "ink", "md", "mt-6 w-full")}
                >
                  <span className="tw-pill-label relative whitespace-nowrap">
                    {p.code === "free"
                      ? L("Start free", "Créer mon espace")
                      : L(`Try ${p.name}`, `Essayer ${p.name}`)}
                  </span>
                  <PillKnob tone={recommended ? "coral" : "ink"} size="md" />
                </a>

                <ul className="mt-7 space-y-3 text-[14px]">
                  {planFeatures(p, locale).map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <Check
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          recommended ? "text-coral" : "text-coral-text",
                        )}
                        strokeWidth={2.5}
                      />
                      <span className={recommended ? "text-white/90" : "text-ink-2"}>{f}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>

        {network && (
          <section className="mx-auto mt-4 flex max-w-[1240px] flex-col gap-5 rounded-[28px] bg-canvas p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-[22px] font-bold tracking-[-0.02em]">
                {network.name}
              </h2>
              <p className="mt-1.5 text-[15px] text-ink-2">
                {L(
                  `${network.rooms}+ client rooms, several brands or offices, your logo everywhere.`,
                  `${network.rooms}+ espaces clients, plusieurs marques ou bureaux, votre logo partout.`,
                )}
                {cur === "MAD" &&
                  L(
                    ` From ${fmt(network.price_mad)} a month, excl. VAT.`,
                    ` À partir de ${fmt(network.price_mad)} par mois, HT.`,
                  )}
              </p>
            </div>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(L("Twino Network plan", "Formule Twino Network"))}`}
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-full border border-ink px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
            >
              {L("Talk to us", "Parlons-en")}
            </a>
          </section>
        )}

        <section className="mx-auto mt-16 grid max-w-[1240px] gap-4 md:grid-cols-3">
          {extraRoom != null && (
            <AddOn
              title={L("Extra client room", "Espace client supplémentaire")}
              price={L(`${fmt(extraRoom)} / month`, `${fmt(extraRoom)} / mois`)}
              body={L(
                "Add rooms one by one on Solo and above, without changing plan.",
                "Ajoutez des espaces un par un dès Solo, sans changer de formule.",
              )}
            />
          )}
          {xAccount != null && (
            <AddOn
              title={L("X (Twitter) publishing", "Publication sur X (Twitter)")}
              price={L(`${fmt(xAccount)} / account / month`, `${fmt(xAccount)} / compte / mois`)}
              body={L(
                "X charges for its posting API, so publishing to X is billed per connected account.",
                "X fait payer son API de publication : la publication sur X est donc facturée par compte connecté.",
              )}
            />
          )}
          {settings?.founding_discount_pct ? (
            <AddOn
              title={L("Founding agencies", "Agences fondatrices")}
              price={L(
                `${settings.founding_discount_pct}% off for 12 months`,
                `${settings.founding_discount_pct} % de remise pendant 12 mois`,
              )}
              body={L(
                "For the first agencies that join. Ask us when you choose a plan.",
                "Pour les premières agences qui nous rejoignent. Parlez-nous-en en choisissant votre formule.",
              )}
            />
          ) : null}
        </section>

        <section className="mx-auto mt-20 max-w-[820px]">
          <h2 className="font-display text-[2rem] tracking-[-0.03em]">
            {L("Questions", "Vos questions")}
          </h2>
          <dl className="mt-6 divide-y divide-mist border-y border-mist">
            {FAQ_ITEMS.map((item) => (
              <div key={item.q} className="py-5">
                <dt className="text-[16px] font-semibold text-ink">{L(item.q, item.qFr)}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
                  {L(item.a, item.aFr)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <Footer />
      <FrenchOffer />
    </div>
  );
}

function Toggle({
  value,
  options,
  onChange,
}: {
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}) {
  return (
    <div role="radiogroup" className="inline-flex rounded-full bg-canvas p-1">
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "h-10 rounded-full px-4 text-[14px] font-semibold transition-colors",
            value === v
              ? "bg-white text-ink shadow-[var(--shadow-card)]"
              : "text-ink-2 hover:text-ink",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function AddOn({ title, price, body }: { title: string; price: string; body: string }) {
  return (
    <div className="rounded-[24px] border border-mist p-6">
      <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-slate">{title}</p>
      <p className="mt-2 font-heading text-[20px] font-bold tracking-[-0.02em] text-ink">{price}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{body}</p>
    </div>
  );
}
