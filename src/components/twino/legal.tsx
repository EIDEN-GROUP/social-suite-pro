import { Navbar } from "./navbar";
import { Footer } from "./footer";
import { useL } from "@/lib/i18n";

/**
 * Public legal pages required for Paddle live website approval. Seller details
 * mirror EIDEN GROUP's public legal pages; Paddle is the merchant of record for
 * card payments, so payment/tax terms point at Paddle's buyer terms too.
 */

const SELLER = {
  name: "EIDEN GROUP",
  address: "Agadir Bay, Technopole 1, Bloc B101, Agadir 80000, Morocco",
  email: "contact@eiden-group.com",
  support: "dev@eiden-group.com",
  phone: "+212 777 777 428",
};

type Section = { title: string; titleFr: string; body: string[]; bodyFr: string[] };

const TERMS: Section[] = [
  {
    title: "1. Who we are",
    titleFr: "1. Qui nous sommes",
    body: [
      `Twino is a social media review and approval workspace operated by ${SELLER.name}, ${SELLER.address}. Contact: ${SELLER.email}.`,
      "By creating an account or using Twino you accept these terms. If you use Twino for a company, you confirm you can bind that company.",
    ],
    bodyFr: [
      `Twino est un espace de validation et de revue de contenus social media édité par ${SELLER.name}, ${SELLER.address}. Contact : ${SELLER.email}.`,
      "En créant un compte ou en utilisant Twino, vous acceptez ces conditions. Si vous utilisez Twino pour une entreprise, vous confirmez pouvoir l’engager.",
    ],
  },
  {
    title: "2. The service",
    titleFr: "2. Le service",
    body: [
      "Twino lets agencies and teams upload social content, present it to clients in review rooms, collect comments and approvals, and optionally schedule or publish approved posts.",
      "You are responsible for the content you upload, the permissions you have to use it, and the social accounts you connect. Do not use Twino for unlawful, misleading or infringing content.",
    ],
    bodyFr: [
      "Twino permet aux agences et aux équipes de déposer des contenus social media, de les présenter à leurs clients dans des espaces de validation, de recueillir commentaires et validations, puis éventuellement de programmer ou publier les publications validées.",
      "Vous êtes responsable des contenus déposés, des droits d’utilisation et des comptes sociaux connectés. Twino ne doit pas servir à diffuser des contenus illicites, trompeurs ou contrefaisants.",
    ],
  },
  {
    title: "3. Accounts, trials and plans",
    titleFr: "3. Comptes, essais et formules",
    body: [
      "Every new workspace starts with a 14-day Studio trial, without a card. When the trial ends, the workspace continues on the Free plan unless a paid plan is active.",
      "Plan limits (client rooms, team seats, posts in review, storage) are described on the pricing page and enforced by the service. You can change plans at any time from Plan and billing.",
    ],
    bodyFr: [
      "Chaque nouvel espace de travail démarre avec 14 jours d’essai Studio, sans carte bancaire. À la fin de l’essai, l’espace continue sur la formule Free sauf si une formule payante est active.",
      "Les limites de chaque formule (espaces clients, places d’équipe, publications en validation, stockage) sont décrites sur la page Tarifs et appliquées par le service. Vous pouvez changer de formule à tout moment depuis Abonnement et facturation.",
    ],
  },
  {
    title: "4. Prices and payment",
    titleFr: "4. Prix et paiement",
    body: [
      "Card payments are processed by Paddle.com Market Ltd as merchant of record. Card details are entered on Paddle's checkout and never reach Twino. Paddle calculates and remits applicable taxes.",
      "Card prices are shown in EUR; the MAD amount displayed is an estimate. The amount actually charged, including any tax, is confirmed on the Paddle checkout before you pay.",
      "Twino also accepts manual invoicing in MAD on request. Manual invoices are payable by bank transfer, cash or cheque under the terms printed on the invoice.",
      "Subscriptions paid by card renew automatically until cancelled. You can cancel or change your payment method from Manage subscription (Paddle customer portal). A one-time prepaid purchase does not renew.",
    ],
    bodyFr: [
      "Les paiements par carte sont traités par Paddle.com Market Ltd en qualité de marchand officiel. Les données bancaires sont saisies sur le paiement Paddle et ne transitent jamais par Twino. Paddle calcule et reverse les taxes applicables.",
      "Les prix par carte sont affichés en EUR ; le montant en MAD est une estimation. Le montant réellement débité, taxes comprises, est confirmé sur le paiement Paddle avant validation.",
      "Twino accepte aussi la facturation manuelle en MAD sur demande. Les factures manuelles sont réglables par virement, espèces ou chèque selon les mentions de la facture.",
      "Les abonnements payés par carte se renouvellent automatiquement jusqu’à résiliation. Vous pouvez résilier ou changer de moyen de paiement depuis Gérer l’abonnement (portail client Paddle). Un achat prépayé unique ne se renouvelle pas.",
    ],
  },
  {
    title: "5. Cancellation and refunds",
    titleFr: "5. Résiliation et remboursements",
    body: [
      "You can cancel a card subscription at any time from the Paddle portal; access continues until the end of the paid period. Refunds are governed by our Refund Policy.",
      "For manual invoices, cancellation and refunds follow the terms on the invoice and applicable Moroccan law.",
    ],
    bodyFr: [
      "Vous pouvez résilier un abonnement par carte à tout moment depuis le portail Paddle ; l’accès continue jusqu’à la fin de la période payée. Les remboursements sont régis par notre Politique de remboursement.",
      "Pour les factures manuelles, la résiliation et les remboursements suivent les mentions de la facture et le droit marocain applicable.",
    ],
  },
  {
    title: "6. Intellectual property",
    titleFr: "6. Propriété intellectuelle",
    body: [
      "Twino, its brand and its software remain the property of EIDEN GROUP. You keep ownership of the content you upload and grant us the limited licence needed to store, display and publish it as you instruct.",
    ],
    bodyFr: [
      "Twino, sa marque et son logiciel restent la propriété d’EIDEN GROUP. Vous conservez la propriété des contenus déposés et nous accordez la licence limitée nécessaire pour les stocker, les afficher et les publier selon vos instructions.",
    ],
  },
  {
    title: "7. Availability and liability",
    titleFr: "7. Disponibilité et responsabilité",
    body: [
      "We work to keep Twino available but do not guarantee uninterrupted service. Social platform APIs can change or fail; publishing depends on those platforms.",
      "To the extent permitted by law, EIDEN GROUP is not liable for indirect loss, lost profits or platform decisions. Nothing in these terms excludes liability that cannot be excluded by law.",
    ],
    bodyFr: [
      "Nous faisons le nécessaire pour maintenir Twino disponible sans garantir un service ininterrompu. Les API des plateformes sociales peuvent évoluer ou tomber en panne ; la publication dépend de ces plateformes.",
      "Dans les limites permises par la loi, EIDEN GROUP n’est pas responsable des pertes indirectes, du manque à gagner ou des décisions des plateformes. Rien ici n’exclut une responsabilité qui ne peut légalement être exclue.",
    ],
  },
  {
    title: "8. Governing law and contact",
    titleFr: "8. Droit applicable et contact",
    body: [
      `These terms are governed by Moroccan law. Questions: ${SELLER.email}, ${SELLER.phone}, ${SELLER.address}.`,
    ],
    bodyFr: [
      `Ces conditions sont régies par le droit marocain. Questions : ${SELLER.email}, ${SELLER.phone}, ${SELLER.address}.`,
    ],
  },
];

const PRIVACY: Section[] = [
  {
    title: "1. Data controller",
    titleFr: "1. Responsable du traitement",
    body: [
      `${SELLER.name}, ${SELLER.address}, operates Twino and is the controller of the personal data described here. Contact: ${SELLER.email}.`,
      "We process personal data in accordance with Moroccan law 09-08 and, where applicable, the GDPR for customers in the European Union.",
    ],
    bodyFr: [
      `${SELLER.name}, ${SELLER.address}, exploite Twino et est responsable des données personnelles décrites ici. Contact : ${SELLER.email}.`,
      "Nous traitons les données personnelles conformément à la loi marocaine 09-08 et, lorsque applicable, au RGPD pour les clients de l’Union européenne.",
    ],
  },
  {
    title: "2. What we collect",
    titleFr: "2. Données collectées",
    body: [
      "Account data: name, email, password hash, workspace name, role, language and preferences.",
      "Content data: posts, captions, media, comments, approvals and connected social account identifiers that you or your clients upload or generate.",
      "Billing data: plan, billing cycle, renewal date and Paddle customer/subscription IDs. Card details are handled by Paddle and are never stored by Twino.",
      "Technical data: IP address, browser, device, pages visited and security logs needed to run and protect the service.",
    ],
    bodyFr: [
      "Données de compte : nom, e-mail, mot de passe haché, nom de l’espace de travail, rôle, langue et préférences.",
      "Données de contenu : publications, légendes, médias, commentaires, validations et identifiants des comptes sociaux connectés que vous ou vos clients déposez ou générez.",
      "Données de facturation : formule, cycle, date de renouvellement et identifiants client/abonnement Paddle. Les données bancaires sont traitées par Paddle et ne sont jamais stockées par Twino.",
      "Données techniques : adresse IP, navigateur, appareil, pages visitées et journaux de sécurité nécessaires au fonctionnement et à la protection du service.",
    ],
  },
  {
    title: "3. Why we use it",
    titleFr: "3. Finalités",
    body: [
      "To create and secure your account, provide review rooms and publishing, process payments, send service emails, provide support, prevent abuse and comply with legal obligations.",
      "We use anonymised analytics to understand how the site is used. Where consent is required, analytics are only loaded after you accept.",
    ],
    bodyFr: [
      "Pour créer et sécuriser votre compte, fournir les espaces de validation et la publication, traiter les paiements, envoyer les e-mails de service, assurer le support, prévenir les abus et respecter nos obligations légales.",
      "Nous utilisons des mesures d’audience anonymisées pour comprendre l’usage du site. Lorsque le consentement est requis, les outils de mesure ne sont chargés qu’après acceptation.",
    ],
  },
  {
    title: "4. Sharing and processors",
    titleFr: "4. Partage et sous-traitants",
    body: [
      "We use service providers to run Twino: Supabase (database, auth, storage), Vercel (hosting), Paddle (payments, tax, invoicing), Composio (social account connections and publishing), and Google (analytics). They process data only to provide those services.",
      "We do not sell personal data. We may disclose data if required by law or to protect the service and its users.",
    ],
    bodyFr: [
      "Nous utilisons des prestataires pour faire fonctionner Twino : Supabase (base de données, authentification, stockage), Vercel (hébergement), Paddle (paiements, taxes, facturation), Composio (connexions aux comptes sociaux et publication) et Google (mesure d’audience). Ils traitent les données uniquement pour fournir ces services.",
      "Nous ne vendons pas les données personnelles. Nous pouvons les communiquer si la loi l’exige ou pour protéger le service et ses utilisateurs.",
    ],
  },
  {
    title: "5. Retention and security",
    titleFr: "5. Conservation et sécurité",
    body: [
      "Account and content data are kept while the workspace is active and for up to 12 months after closure, unless a longer period is required by law. Contact requests are kept for up to 3 years.",
      "Data is encrypted in transit, access is role-based, and administrative access is restricted. No system is perfectly secure; report a concern to " +
        SELLER.email +
        ".",
    ],
    bodyFr: [
      "Les données de compte et de contenu sont conservées pendant la durée de vie de l’espace de travail et jusqu’à 12 mois après sa fermeture, sauf obligation légale contraire. Les demandes de contact sont conservées jusqu’à 3 ans.",
      "Les données sont chiffrées en transit, les accès sont basés sur les rôles et l’accès administrateur est restreint. Aucun système n’est parfaitement sûr ; signalez tout problème à " +
        SELLER.email +
        ".",
    ],
  },
  {
    title: "6. Your rights",
    titleFr: "6. Vos droits",
    body: [
      `You can request access, correction, deletion, restriction or portability of your data, and object to processing, by emailing ${SELLER.email}. We answer within 30 days. You can also lodge a complaint with the competent data protection authority.`,
    ],
    bodyFr: [
      `Vous pouvez demander l’accès, la rectification, l’effacement, la limitation ou la portabilité de vos données, et vous opposer au traitement, en écrivant à ${SELLER.email}. Nous répondons sous 30 jours. Vous pouvez aussi saisir l’autorité de protection des données compétente.`,
    ],
  },
  {
    title: "7. Cookies",
    titleFr: "7. Cookies",
    body: [
      "Twino uses essential cookies/local storage for sign-in, language and security. Analytics cookies are used only where consent is required and has been given. You can clear them from your browser at any time.",
    ],
    bodyFr: [
      "Twino utilise des cookies et du stockage local essentiels pour la connexion, la langue et la sécurité. Les cookies de mesure d’audience ne sont utilisés que lorsque le consentement est requis et accordé. Vous pouvez les effacer depuis votre navigateur à tout moment.",
    ],
  },
];

const REFUND: Section[] = [
  {
    title: "1. Free trial",
    titleFr: "1. Essai gratuit",
    body: [
      "Every workspace starts with a 14-day Studio trial and no card is required. No charge is made during the trial.",
    ],
    bodyFr: [
      "Chaque espace de travail démarre avec 14 jours d’essai Studio, sans carte bancaire. Aucun débit n’est effectué pendant l’essai.",
    ],
  },
  {
    title: "2. Card payments and Paddle",
    titleFr: "2. Paiements par carte et Paddle",
    body: [
      "Card payments are processed by Paddle.com Market Ltd as merchant of record. Paddle's buyer terms and refund process also apply to the payment itself.",
      "Contact us first at " +
        SELLER.support +
        " with your invoice or transaction ID. We review refund requests within 5 business days and, where approved, Paddle returns the amount to the original payment method.",
    ],
    bodyFr: [
      "Les paiements par carte sont traités par Paddle.com Market Ltd en qualité de marchand officiel. Les conditions acheteur et le processus de remboursement de Paddle s’appliquent également au paiement.",
      "Contactez-nous d’abord à " +
        SELLER.support +
        " avec votre facture ou identifiant de transaction. Nous étudions les demandes sous 5 jours ouvrés et, si elles sont acceptées, Paddle reverse le montant sur le moyen de paiement d’origine.",
    ],
  },
  {
    title: "3. Monthly plans",
    titleFr: "3. Formules mensuelles",
    body: [
      "You can cancel at any time from Manage subscription. Access continues until the end of the current paid month. We do not refund partial months already used, except where required by law.",
      "If you were charged in error, contact us within 14 days of the charge and we will correct it.",
    ],
    bodyFr: [
      "Vous pouvez résilier à tout moment depuis Gérer l’abonnement. L’accès continue jusqu’à la fin du mois payé. Nous ne remboursons pas les fractions de mois déjà utilisées, sauf obligation légale.",
      "En cas de débit erroné, contactez-nous dans les 14 jours suivant le débit pour correction.",
    ],
  },
  {
    title: "4. Yearly plans",
    titleFr: "4. Formules annuelles",
    body: [
      "Yearly plans can be cancelled at any time; access continues until the end of the paid year. Refunds for unused full months may be granted at our discretion, minus any discount already enjoyed and payment fees.",
    ],
    bodyFr: [
      "Les formules annuelles peuvent être résiliées à tout moment ; l’accès continue jusqu’à la fin de l’année payée. Des remboursements pour mois entiers non utilisés peuvent être accordés à notre discrétion, déduction faite de la remise déjà appliquée et des frais de paiement.",
    ],
  },
  {
    title: "5. One-time / prepaid purchases",
    titleFr: "5. Achats uniques / prépayés",
    body: [
      "A one-time prepaid purchase grants the stated period (for example one month of Solo) and does not renew. It is refundable within 7 days if the workspace has not used the paid features, except where required otherwise by law.",
    ],
    bodyFr: [
      "Un achat prépayé unique accorde la période indiquée (par exemple un mois de Solo) et ne se renouvelle pas. Il est remboursable sous 7 jours si l’espace de travail n’a pas utilisé les fonctionnalités payantes, sauf disposition légale contraire.",
    ],
  },
  {
    title: "6. EU/UK consumer withdrawal",
    titleFr: "6. Droit de rétractation UE/RU",
    body: [
      "If you are a consumer in the EU or UK, you may have a 14-day right of withdrawal for digital services. Where you ask us to start the service immediately, you acknowledge that the right may be lost once the service has been fully performed. Paddle handles the payment refund.",
    ],
    bodyFr: [
      "Si vous êtes consommateur dans l’UE ou au Royaume-Uni, vous pouvez disposer d’un droit de rétractation de 14 jours pour les services numériques. Si vous demandez un démarrage immédiat, vous reconnaissez que ce droit peut s’éteindre une fois le service pleinement exécuté. Paddle traite le remboursement du paiement.",
    ],
  },
  {
    title: "7. Manual invoices",
    titleFr: "7. Factures manuelles",
    body: [
      "Manual invoices in MAD are governed by the terms printed on the invoice. Contact " +
        SELLER.email +
        " for any billing question.",
    ],
    bodyFr: [
      "Les factures manuelles en MAD sont régies par les mentions qui y figurent. Contactez " +
        SELLER.email +
        " pour toute question de facturation.",
    ],
  },
];

const CONTENT = {
  terms: {
    title: "Terms of service",
    titleFr: "Conditions d’utilisation",
    intro:
      "These terms govern your use of Twino, the social media review and approval workspace operated by EIDEN GROUP.",
    introFr:
      "Ces conditions encadrent votre utilisation de Twino, l’espace de validation de contenus social media édité par EIDEN GROUP.",
    sections: TERMS,
  },
  privacy: {
    title: "Privacy policy",
    titleFr: "Politique de confidentialité",
    intro:
      "This policy explains what personal data EIDEN GROUP collects for Twino, why, and the rights you have.",
    introFr:
      "Cette politique explique quelles données personnelles EIDEN GROUP collecte pour Twino, pourquoi, et quels sont vos droits.",
    sections: PRIVACY,
  },
  refund: {
    title: "Refund policy",
    titleFr: "Politique de remboursement",
    intro:
      "How refunds and cancellations work for Twino plans, including card payments processed by Paddle.",
    introFr:
      "Le fonctionnement des remboursements et résiliations des formules Twino, y compris les paiements par carte traités par Paddle.",
    sections: REFUND,
  },
} as const;

export function LegalPage({ kind }: { kind: keyof typeof CONTENT }) {
  const L = useL();
  const page = CONTENT[kind];
  return (
    <div className="twino min-h-screen bg-white text-ink">
      <Navbar />
      <main id="main" className="mx-auto w-full max-w-[860px] px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
        <p className="text-[13px] uppercase tracking-[0.14em] text-slate">
          {L("Legal", "Informations légales")}
        </p>
        <h1 className="mt-3 font-display text-[2.6rem] leading-[1.05] tracking-[-0.035em] sm:text-[3.2rem]">
          {L(page.title, page.titleFr)}
        </h1>
        <p className="mt-4 max-w-[680px] text-[16px] leading-relaxed text-ink-2">
          {L(page.intro, page.introFr)}
        </p>
        <p className="mt-3 text-[13px] text-slate">
          {L("Last updated: December 2026", "Dernière mise à jour : décembre 2026")}
        </p>

        <div className="mt-10 space-y-8">
          {page.sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
                {L(section.title, section.titleFr)}
              </h2>
              <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-ink-2">
                {L(section.body, section.bodyFr).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-[22px] bg-canvas p-6 text-[14px] leading-relaxed text-ink-2">
          <p className="font-semibold text-ink">{SELLER.name}</p>
          <p className="mt-1">{SELLER.address}</p>
          <p className="mt-1">
            <a
              href={`mailto:${SELLER.email}`}
              className="underline decoration-mist underline-offset-4 hover:decoration-ink"
            >
              {SELLER.email}
            </a>
            {" · "}
            <a
              href={`tel:${SELLER.phone.replace(/\s/g, "")}`}
              className="underline decoration-mist underline-offset-4 hover:decoration-ink"
            >
              {SELLER.phone}
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
