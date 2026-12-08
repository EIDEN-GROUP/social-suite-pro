import { Plus } from "lucide-react";
import { Container } from "./shared";
import { useL } from "@/lib/i18n";
import { FAQ_ITEMS } from "@/lib/faq";

export type { FaqItem } from "@/lib/faq";
export { FAQ_ITEMS } from "@/lib/faq";

export function Faq() {
  const L = useL();
  return (
    <section id="faq" aria-labelledby="faq-title" className="pb-24 pt-8 sm:pb-28">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2
            id="faq-title"
            data-reveal="lines"
            className="text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem]"
          >
            <span className="ln">
              <span>{L("Questions,", "Vos questions,")}</span>
            </span>
            <span className="ln">
              <span className="text-coral-text">{L("answered.", "nos réponses.")}</span>
            </span>
          </h2>
          <p data-reveal className="mt-5 max-w-[360px] text-[16px] leading-relaxed text-ink-2">
            {L(
              "The things agencies ask before they send their first review link.",
              "Ce que les agences demandent avant d’envoyer leur premier lien de validation.",
            )}
          </p>
        </div>
        <div data-reveal="up" className="divide-y divide-mist border-y border-mist">
          {FAQ_ITEMS.map((item, i) => (
            <details key={item.q} className="group" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {L(item.q, item.qFr)}
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas transition-[transform,background-color] duration-300 group-open:rotate-45 group-open:bg-coral-soft group-hover:bg-mist">
                  <Plus className="h-4 w-4" aria-hidden />
                </span>
              </summary>
              <p className="-mt-1 max-w-[620px] pb-6 pr-14 text-[15px] leading-relaxed text-ink-2">
                {L(item.a, item.aFr)}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
