import { Plus } from "lucide-react";
import { Container } from "./shared";
import { useL } from "@/lib/i18n";

/** Shared with the pricing page, so both always say the same thing. */
export type FaqItem = { q: string; a: string; qFr: string; aFr: string };

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: "What is a client room?",
    a: "One client: their feed preview, posts, comments and a private review link. Clients never need an account.",
    qFr: "Qu’est-ce qu’un espace client ?",
    aFr: "Un client, avec son aperçu du feed, ses publications, ses commentaires et un lien de validation privé. Vos clients n’ont jamais besoin de compte.",
  },
  {
    q: "Do my clients need to install anything?",
    a: "No. They open the link you send, enter the room password and review from their phone or computer.",
    qFr: "Mes clients doivent-ils installer quelque chose ?",
    aFr: "Non. Ils ouvrent le lien que vous leur envoyez, saisissent le mot de passe de l’espace et valident depuis leur téléphone ou leur ordinateur.",
  },
  {
    q: "What happens when I downgrade or my trial ends?",
    a: "Nothing is deleted. Your oldest rooms stay live up to the plan's limit and the newer ones pause until you upgrade or archive a client.",
    qFr: "Et si je passe à une formule inférieure, ou si mon essai se termine ?",
    aFr: "Rien n’est supprimé. Vos espaces les plus anciens restent actifs dans la limite de votre formule ; les plus récents sont mis en pause jusqu’à ce que vous passiez à une formule supérieure ou archiviez un client.",
  },
  {
    q: "Does an archived client count toward my plan?",
    a: "No. Archiving keeps every post and closes the review link, and you can restore it when you have a free room.",
    qFr: "Un client archivé compte-t-il dans ma formule ?",
    aFr: "Non. L’archivage conserve toutes les publications et ferme le lien de validation. Vous pouvez le restaurer dès qu’un espace se libère.",
  },
  {
    q: "How do I pay?",
    a: "Pay by card at checkout through Paddle, or ask Twino for an invoice in MAD to pay by bank transfer, cash or cheque. Prices shown exclude VAT.",
    qFr: "Comment payer ?",
    aFr: "Payez par carte lors de la commande via Paddle, ou demandez une facture en MAD à Twino à régler par virement, espèces ou chèque. Les prix affichés sont HT.",
  },
  {
    q: "Can my team work together?",
    a: "Yes. Solo has one seat; Studio and above have unlimited teammates, with owner, admin and member roles.",
    qFr: "Puis-je travailler avec mon équipe ?",
    aFr: "Oui. Solo compte une place ; Studio et les formules au-dessus ont des membres de l’équipe illimités, avec les rôles propriétaire, admin et membre.",
  },
];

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
