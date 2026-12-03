import type { ReactNode } from "react";
import { Navbar } from "@/components/twino/navbar";
import { Footer } from "@/components/twino/footer";
import { useSmoothScroll } from "@/components/twino/smooth-scroll";
import { LEGAL, type LegalField } from "@/lib/legal";
import { intlTag, sitePath, useL, useLocale } from "@/lib/i18n";

export type LegalSection = { id: string; title: string; body: ReactNode };

const FIELD_LABEL: Record<LegalField, [string, string]> = {
  legalName: ["company name", "raison sociale"],
  form: ["legal form and capital", "forme juridique et capital"],
  address: ["registered address", "adresse du siège"],
  courtsCity: ["city of the courts", "ville des tribunaux"],
  rc: ["trade register (RC)", "registre du commerce (RC)"],
  ice: ["ICE", "ICE"],
  taxId: ["tax ID (IF)", "identifiant fiscal (IF)"],
  director: ["publication director", "directeur de la publication"],
  cndp: ["CNDP number", "numéro CNDP"],
  email: ["legal contact email", "e-mail de contact juridique"],
};

/** A company detail from LEGAL, or a loud marker while it is still missing. */
export function Fact({ k }: { k: LegalField }) {
  const L = useL();
  const v = LEGAL[k];
  if (v) return <>{v}</>;
  const [en, fr] = FIELD_LABEL[k];
  return (
    <mark className="rounded bg-coral-soft-strong px-1 font-medium text-coral-text">
      [{L(`to complete: ${en}`, `à compléter\u00a0: ${fr}`)}]
    </mark>
  );
}

/** The legal contact email as a link (or its marker). */
export function LegalEmail() {
  return LEGAL.email ? <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : <Fact k="email" />;
}

export function LegalPage({
  title,
  intro,
  sections,
  other,
}: {
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
  other: { label: string; href: string };
}) {
  const L = useL();
  const locale = useLocale();
  useSmoothScroll();
  const updated = new Intl.DateTimeFormat(intlTag(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(LEGAL.updated));

  return (
    <div className="twino min-h-screen overflow-x-clip bg-white text-ink">
      <Navbar />
      <main id="main" className="px-4 pb-10 pt-14 sm:px-6 sm:pt-20">
        <header className="mx-auto max-w-[1120px]">
          <p className="text-[14px] font-medium text-coral-text">
            {L("Legal", "Informations légales")}
          </p>
          <h1 className="mt-3 font-display text-[2.4rem] leading-[1.05] tracking-[-0.035em] sm:text-[3.4rem]">
            {title}
          </h1>
          <p className="mt-4 text-[14px] text-slate">
            {L("Last updated:", "Dernière mise à jour\u00a0:")} {updated}
          </p>
          <div className="mt-6 max-w-[680px] text-[17px] leading-relaxed text-ink-2">{intro}</div>
        </header>

        <div className="mx-auto mt-12 grid max-w-[1120px] gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <nav
            aria-label={L("On this page", "Sur cette page")}
            className="lg:sticky lg:top-28 lg:self-start"
          >
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-slate">
              {L("On this page", "Sur cette page")}
            </p>
            <ol className="mt-3 space-y-0.5 border-l border-mist">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px flex gap-2 border-l border-transparent py-1.5 pl-4 text-[14px] leading-snug text-ink-2 transition-colors hover:border-ink hover:text-ink"
                  >
                    <span className="tabular-nums text-slate">{i + 1}.</span> {s.title}
                  </a>
                </li>
              ))}
            </ol>
            <a
              href={sitePath(locale, other.href)}
              className="mt-6 inline-flex h-10 items-center rounded-full bg-canvas px-4 text-[14px] font-medium text-ink transition-colors hover:bg-mist"
            >
              {other.label} →
            </a>
          </nav>

          <article className="legal-prose max-w-[720px]">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                className="border-t border-mist pb-4 pt-8 first:border-t-0 first:pt-0"
              >
                <h2>
                  <span className="mr-2 tabular-nums text-slate">{i + 1}.</span>
                  {s.title}
                </h2>
                {s.body}
              </section>
            ))}
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
