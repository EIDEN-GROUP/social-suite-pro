import { LegalPage, Fact, LegalEmail, type LegalSection } from "@/components/twino/legal-page";
import { PROVIDERS } from "@/lib/legal";
import { sitePath, useL, useLocale } from "@/lib/i18n";

/** Terms of service. Facts about the product must match the code (plans, trial, rooms, publishing). */
export function TermsPage() {
  const L = useL();
  const locale = useLocale();
  const privacy = sitePath(locale, "/privacy");

  const sections: LegalSection[] = [
    {
      id: "publisher",
      title: L("Who we are", "Éditeur du service"),
      body: (
        <>
          <p>{L("Twino is published by:", "Twino est édité par :")}</p>
          <ul>
            <li>
              <Fact k="legalName" />, <Fact k="form" />
            </li>
            <li>
              {L("Registered office:", "Siège social :")} <Fact k="address" />
            </li>
            <li>
              <Fact k="rc" /> · ICE <Fact k="ice" /> · IF <Fact k="taxId" />
            </li>
            <li>
              {L("Publication director:", "Directeur de la publication :")} <Fact k="director" />
            </li>
            <li>
              {L("Contact:", "Contact :")} <LegalEmail />
            </li>
          </ul>
          <p>
            {L("The site and the app are hosted by", "Le site et l’application sont hébergés par")}{" "}
            {PROVIDERS.host.name}, {PROVIDERS.host.address}.{" "}
            {L("Data and files are stored with", "Les données et les fichiers sont stockés chez")}{" "}
            {PROVIDERS.database.name}.
          </p>
        </>
      ),
    },
    {
      id: "service",
      title: L("The service", "Le service"),
      body: (
        <>
          <p>
            {L(
              "Twino helps agencies and freelancers show social media content to their clients before it goes live and collect their approval. With Twino you can:",
              "Twino aide les agences et les freelances à montrer leurs contenus social media à leurs clients avant publication, et à recueillir leur validation. Avec Twino, vous pouvez :",
            )}
          </p>
          <ul>
            <li>
              {L(
                "create a workspace and one client room per client;",
                "créer un espace de travail et un espace client par client ;",
              )}
            </li>
            <li>
              {L(
                "add posts, captions and media, and preview them as they will appear;",
                "ajouter des publications, des légendes et des médias, et les prévisualiser telles qu’elles seront en ligne ;",
              )}
            </li>
            <li>
              {L(
                "share a review link so your client can comment, approve or request changes without an account;",
                "partager un lien de validation pour que votre client commente, valide ou demande des modifications, sans créer de compte ;",
              )}
            </li>
            <li>
              {L(
                "depending on your plan, schedule and publish to the social accounts you connect, and see their statistics.",
                "selon votre formule, programmer et publier sur les comptes sociaux que vous connectez, et consulter leurs statistiques.",
              )}
            </li>
          </ul>
          <p>
            {L(
              "Twino is a professional tool. You must be at least 18 and use it for your business or your clients’ business.",
              "Twino est un outil professionnel. Vous devez avoir au moins 18 ans et l’utiliser dans le cadre de votre activité ou de celle de vos clients.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "account",
      title: L("Your account and your team", "Votre compte et votre équipe"),
      body: (
        <>
          <p>
            {L(
              "Give accurate information when you sign up and keep it up to date. Keep your password to yourself: what is done with your account is your responsibility.",
              "Renseignez des informations exactes à l’inscription et tenez-les à jour. Gardez votre mot de passe pour vous : ce qui est fait avec votre compte relève de votre responsabilité.",
            )}
          </p>
          <p>
            {L(
              "The owner of a workspace decides who joins it and with which role (owner, admin or member), and answers for what team members do in it.",
              "Le propriétaire d’un espace de travail décide qui le rejoint et avec quel rôle (propriétaire, admin ou membre), et répond des actions des membres de son équipe.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "rooms",
      title: L("Client rooms and review links", "Espaces client et liens de validation"),
      body: (
        <>
          <p>
            {L(
              "Anyone who has a review link (and its password, if you set one) can open the client room it leads to. You choose who receives the link; protect sensitive rooms with a password and do not post links publicly.",
              "Toute personne qui dispose d’un lien de validation (et de son mot de passe, si vous en avez défini un) peut ouvrir l’espace client correspondant. C’est vous qui choisissez à qui l’envoyer : protégez les espaces sensibles par un mot de passe et ne publiez pas ces liens.",
            )}
          </p>
          <p>
            {L(
              "An approval given in Twino records your client’s decision on a post. It does not replace the contract between you and your client.",
              "Une validation donnée dans Twino enregistre la décision de votre client sur une publication. Elle ne remplace pas le contrat qui vous lie à votre client.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "content",
      title: L("Your content", "Vos contenus"),
      body: (
        <>
          <p>
            {L(
              "You keep all rights to what you put in Twino: posts, captions, images, videos, comments and client information. You give us only the permission we need to store, display and send that content in order to run the service for you, and to publish it where you ask us to.",
              "Vous conservez tous les droits sur ce que vous mettez dans Twino : publications, légendes, images, vidéos, commentaires et informations clients. Vous nous accordez uniquement l’autorisation nécessaire pour stocker, afficher et transmettre ces contenus afin de vous fournir le service, et pour les publier là où vous le demandez.",
            )}
          </p>
          <p>
            {L(
              "You confirm that you have the rights to this content (images, music, brands, people shown) and your client’s agreement to use it.",
              "Vous garantissez disposer des droits sur ces contenus (images, musiques, marques, personnes représentées) et de l’accord de votre client pour les utiliser.",
            )}
          </p>
          <p>
            {L(
              "When you add your clients’ or reviewers’ personal data, you act as the controller of that data and we process it on your behalf, as described in our",
              "Lorsque vous ajoutez des données personnelles de vos clients ou de leurs relecteurs, vous êtes responsable de ce traitement et nous agissons pour votre compte, comme le décrit notre",
            )}{" "}
            <a href={privacy}>{L("privacy policy", "politique de confidentialité")}</a>.
          </p>
        </>
      ),
    },
    {
      id: "publishing",
      title: L("Connected accounts and publishing", "Comptes connectés et publication"),
      body: (
        <>
          <p>
            {L(
              "Social accounts are connected through our provider",
              "Les comptes sociaux sont connectés par l’intermédiaire de notre prestataire",
            )}{" "}
            {PROVIDERS.social.name}
            {L(
              " and the official tools of each platform (Instagram, Facebook, TikTok, LinkedIn, X). Your use of these platforms remains subject to their own terms.",
              " et des outils officiels de chaque plateforme (Instagram, Facebook, TikTok, LinkedIn, X). Votre utilisation de ces plateformes reste soumise à leurs propres conditions.",
            )}
          </p>
          <p>
            {L(
              "Scheduled posts go out within a few minutes of the time you set. A platform may refuse, delay or remove a post, or change its rules; when a publication fails, Twino tells you so you can act. We cannot be held responsible for a platform’s decisions or outages.",
              "Les publications programmées partent à quelques minutes près de l’heure choisie. Une plateforme peut refuser, retarder ou retirer une publication, ou changer ses règles ; en cas d’échec, Twino vous prévient pour que vous puissiez agir. Nous ne pouvons pas être tenus responsables des décisions ou des pannes d’une plateforme.",
            )}
          </p>
          <p>
            {L(
              "You can disconnect an account at any time from Twino or from the platform itself.",
              "Vous pouvez déconnecter un compte à tout moment, depuis Twino ou depuis la plateforme elle-même.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "use",
      title: L("Acceptable use", "Usage acceptable"),
      body: (
        <>
          <p>{L("Do not use Twino to:", "N’utilisez pas Twino pour :")}</p>
          <ul>
            <li>
              {L(
                "store or share illegal content, or content that infringes someone else’s rights;",
                "stocker ou diffuser des contenus illicites ou portant atteinte aux droits d’autrui ;",
              )}
            </li>
            <li>
              {L(
                "send spam or mislead people about who is behind a post;",
                "envoyer du spam ou tromper sur l’auteur d’une publication ;",
              )}
            </li>
            <li>
              {L(
                "try to access other workspaces, get around plan limits, or disrupt the service;",
                "tenter d’accéder à d’autres espaces de travail, contourner les limites de votre formule ou perturber le service ;",
              )}
            </li>
            <li>
              {L(
                "copy or resell the service without our written agreement.",
                "copier ou revendre le service sans notre accord écrit.",
              )}
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "plans",
      title: L("Plans, trial and billing", "Formules, essai et facturation"),
      body: (
        <>
          <p>
            {L(
              "Plans, their limits and their prices are listed on the",
              "Les formules, leurs limites et leurs prix figurent sur la",
            )}{" "}
            <a href={sitePath(locale, "/pricing")}>{L("pricing page", "page Tarifs")}</a>
            {L(
              ". Prices are shown in MAD or EUR, excluding VAT; VAT is added on the invoice where it applies.",
              ". Les prix sont indiqués en MAD ou en euros, HT ; la TVA est ajoutée sur la facture lorsqu’elle s’applique.",
            )}
          </p>
          <p>
            {L(
              "Each new workspace gets a free trial of the Studio plan, for the number of days shown on the pricing page. At the end of the trial it moves to the Free plan unless you choose a paid plan. No card is needed to start.",
              "Chaque nouvel espace de travail bénéficie d’un essai gratuit de la formule Studio, pour la durée indiquée sur la page Tarifs. À la fin de l’essai, il passe sur la formule Free si vous n’en choisissez pas une autre. Aucune carte bancaire n’est demandée pour commencer.",
            )}
          </p>
          <p>
            {L(
              "Paid plans are billed monthly or yearly, in advance, by invoice. You pay by bank transfer or another method shown on the invoice. If an invoice stays unpaid, we may limit the workspace after a reminder.",
              "Les formules payantes sont facturées au mois ou à l’année, d’avance, sur facture. Vous réglez par virement bancaire ou par un autre moyen indiqué sur la facture. Si une facture reste impayée, nous pouvons limiter l’espace de travail après relance.",
            )}
          </p>
          <p>
            {L(
              "If you move to a plan with fewer client rooms, your oldest rooms stay live up to the new limit and the others are paused, not deleted.",
              "Si vous passez à une formule comprenant moins d’espaces client, vos espaces les plus anciens restent actifs dans la limite de la nouvelle formule et les autres sont mis en pause, sans être supprimés.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "end",
      title: L("Cancellation and suspension", "Résiliation et suspension"),
      body: (
        <>
          <p>
            {L(
              "You can stop a paid plan at any time; it stays active until the end of the period already invoiced, then the workspace moves to the Free plan. To close your account and delete your data, write to",
              "Vous pouvez arrêter une formule payante à tout moment ; elle reste active jusqu’à la fin de la période déjà facturée, puis l’espace de travail passe sur la formule Free. Pour fermer votre compte et supprimer vos données, écrivez-nous à",
            )}{" "}
            <LegalEmail />.
          </p>
          <p>
            {L(
              "We may suspend or close an account that seriously or repeatedly breaks these terms. Except in urgent cases, we tell you first and give you time to fix the problem.",
              "Nous pouvons suspendre ou fermer un compte qui enfreint gravement ou de façon répétée ces conditions. Sauf urgence, nous vous prévenons d’abord et vous laissons le temps de régulariser la situation.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "liability",
      title: L("Availability and liability", "Disponibilité et responsabilité"),
      body: (
        <>
          <p>
            {L(
              "We work to keep Twino available and your data safe, but the service is provided as is: interruptions can happen, for maintenance or because of our providers. Keep your own copies of important files.",
              "Nous faisons le nécessaire pour que Twino reste disponible et que vos données soient protégées, mais le service est fourni en l’état : des interruptions peuvent survenir, pour maintenance ou du fait de nos prestataires. Conservez vos propres copies des fichiers importants.",
            )}
          </p>
          <p>
            {L(
              "To the extent the law allows, we are not liable for indirect losses (lost revenue, lost clients, damage to reputation), and our total liability is limited to the amounts you paid us in the 12 months before the event.",
              "Dans les limites permises par la loi, nous ne sommes pas responsables des préjudices indirects (perte de chiffre d’affaires, de clients ou d’image), et notre responsabilité totale est limitée aux sommes que vous nous avez versées au cours des 12 mois précédant l’événement.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "changes",
      title: L("Changes to these terms", "Modification des conditions"),
      body: (
        <p>
          {L(
            "We may update these terms. If a change matters for you, we tell you by email or in the app at least 30 days before it applies. If you keep using Twino after that date, the new terms apply.",
            "Nous pouvons faire évoluer ces conditions. Si un changement vous concerne de manière importante, nous vous prévenons par e-mail ou dans l’application au moins 30 jours avant son entrée en vigueur. Si vous continuez à utiliser Twino après cette date, les nouvelles conditions s’appliquent.",
          )}
        </p>
      ),
    },
    {
      id: "law",
      title: L("Applicable law", "Droit applicable"),
      body: (
        <p>
          {L(
            "These terms are governed by Moroccan law. We will always try to settle a disagreement amicably first; failing that, the courts of",
            "Ces conditions sont soumises au droit marocain. Nous chercherons toujours d’abord une solution amiable ; à défaut, les tribunaux de",
          )}{" "}
          <Fact k="courtsCity" /> {L("have jurisdiction.", "sont compétents.")}
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      title={L("Terms of service", "Conditions générales d’utilisation")}
      intro={
        <p>
          {L(
            "These terms apply to everyone who uses Twino: the website, the app and client rooms. By creating an account, you accept them.",
            "Ces conditions s’appliquent à toute personne qui utilise Twino : le site, l’application et les espaces client. En créant un compte, vous les acceptez.",
          )}
        </p>
      }
      sections={sections}
      other={{ label: L("Privacy policy", "Politique de confidentialité"), href: "/privacy" }}
    />
  );
}
