import { LegalPage, Fact, LegalEmail, type LegalSection } from "@/components/twino/legal-page";
import { PROVIDERS } from "@/lib/legal";
import { useL } from "@/lib/i18n";

/**
 * Privacy policy (loi 09-08, CNDP). Every data point listed here exists in the
 * schema or the code; update this page when that changes.
 */
export function PrivacyPage() {
  const L = useL();

  const sections: LegalSection[] = [
    {
      id: "controller",
      title: L("Who is responsible", "Responsable du traitement"),
      body: (
        <>
          <p>
            {L(
              "For the data of people who use Twino (account holders, team members, website visitors), the controller is",
              "Pour les données des personnes qui utilisent Twino (titulaires de compte, membres d’équipe, visiteurs du site), le responsable du traitement est",
            )}{" "}
            <Fact k="legalName" />, <Fact k="address" />.
          </p>
          <p>
            {L(
              "For the data that agencies and freelancers put in their workspace about their own clients (client rooms, reviewers’ names and comments, client contacts), the agency is the controller and we act as its processor: we use that data only to run the service for it.",
              "Pour les données que les agences et les freelances placent dans leur espace de travail au sujet de leurs propres clients (espaces client, noms et commentaires des relecteurs, contacts clients), c’est l’agence qui est responsable du traitement ; nous agissons pour son compte et n’utilisons ces données que pour lui fournir le service.",
            )}
          </p>
          <p>
            {L(
              "These processing operations are declared to the Commission nationale de contrôle de la protection des données à caractère personnel (CNDP) under number",
              "Ces traitements ont été déclarés à la Commission nationale de contrôle de la protection des données à caractère personnel (CNDP) sous le numéro",
            )}{" "}
            <Fact k="cndp" />.
          </p>
        </>
      ),
    },
    {
      id: "data",
      title: L("What we collect", "Les données que nous traitons"),
      body: (
        <>
          <h3>{L("Your account", "Votre compte")}</h3>
          <p>
            {L(
              "Name, email address, password (stored encrypted, never readable by us), and, if you add them, your role, phone number and photo.",
              "Nom, adresse e-mail, mot de passe (stocké chiffré, jamais lisible par nous) et, si vous les renseignez, votre fonction, votre numéro de téléphone et votre photo.",
            )}
          </p>
          <h3>{L("Your workspace", "Votre espace de travail")}</h3>
          <p>
            {L(
              "Workspace name, team members and their roles, invitations, clients and client rooms, posts, captions, images and videos, publication dates, comments and approvals, and the name a reviewer enters when commenting in a client room.",
              "Nom de l’espace, membres de l’équipe et leurs rôles, invitations, clients et espaces client, publications, légendes, images et vidéos, dates de publication, commentaires et validations, ainsi que le nom qu’un relecteur indique lorsqu’il commente dans un espace client.",
            )}
          </p>
          <h3>{L("Connected social accounts", "Comptes sociaux connectés")}</h3>
          <p>
            {L(
              "When you connect an account, we keep its name and identifier, the connection reference needed to publish, the posts published through Twino with their links, and the statistics the platform returns (reach, engagement…).",
              "Lorsque vous connectez un compte, nous conservons son nom et son identifiant, la référence de connexion nécessaire pour publier, les publications envoyées depuis Twino avec leurs liens, et les statistiques renvoyées par la plateforme (portée, engagement…).",
            )}
          </p>
          <h3>{L("Billing", "Facturation")}</h3>
          <p>
            {L(
              "Billing details you provide (company name, address, tax identifiers), your plan, invoices and payment records. We do not collect card numbers.",
              "Les informations de facturation que vous fournissez (raison sociale, adresse, identifiants fiscaux), votre formule, vos factures et l’historique de vos paiements. Nous ne collectons aucun numéro de carte bancaire.",
            )}
          </p>
          <h3>{L("Messages", "Messages")}</h3>
          <p>
            {L(
              "If you write to us or use a contact form: your name, email, phone number if given, and your message.",
              "Si vous nous écrivez ou utilisez un formulaire de contact : votre nom, votre e-mail, votre téléphone s’il est indiqué, et votre message.",
            )}
          </p>
          <h3>{L("Technical data", "Données techniques")}</h3>
          <p>
            {L(
              "Like any website, our hosts record technical logs (IP address, browser, pages requested, date and time) to run and secure the service.",
              "Comme tout site, nos hébergeurs enregistrent des journaux techniques (adresse IP, navigateur, pages demandées, date et heure) pour faire fonctionner et sécuriser le service.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "purposes",
      title: L("Why we use it", "Pourquoi nous les utilisons"),
      body: (
        <ul>
          <li>
            <strong>{L("To provide Twino", "Fournir Twino")}</strong>
            {L(
              ": create your account, show your content to your clients, collect their approvals, publish where you ask. Basis: our contract with you.",
              " : créer votre compte, montrer vos contenus à vos clients, recueillir leurs validations, publier là où vous le demandez. Fondement : le contrat qui nous lie.",
            )}
          </li>
          <li>
            <strong>{L("To bill", "Facturer")}</strong>
            {L(
              ": issue invoices and keep accounting records. Basis: contract and legal obligation.",
              " : émettre les factures et tenir la comptabilité. Fondement : le contrat et nos obligations légales.",
            )}
          </li>
          <li>
            <strong>{L("To keep in touch", "Vous informer")}</strong>
            {L(
              ": account emails (confirming your address, resetting your password, changing your email) and notifications inside the app. We do not send advertising without your consent.",
              " : e-mails liés à votre compte (confirmation d’adresse, nouveau mot de passe, changement d’e-mail) et notifications dans l’application. Nous n’envoyons pas de publicité sans votre accord.",
            )}
          </li>
          <li>
            <strong>{L("To secure and improve", "Sécuriser et améliorer")}</strong>
            {L(
              ": prevent abuse, fix errors, understand how the site is used. Basis: our legitimate interest, and your consent where it is required.",
              " : prévenir les abus, corriger les erreurs, comprendre l’utilisation du site. Fondement : notre intérêt légitime, et votre consentement lorsqu’il est requis.",
            )}
          </li>
        </ul>
      ),
    },
    {
      id: "recipients",
      title: L("Who receives it", "Qui y a accès"),
      body: (
        <>
          <p>
            {L(
              "Your data is never sold. Inside a workspace, its members see its content, and a client room shows its posts to whoever has the link. Outside Twino, only these providers process data for us:",
              "Vos données ne sont jamais vendues. Dans un espace de travail, ses membres voient son contenu, et un espace client montre ses publications à qui dispose du lien. En dehors de Twino, seuls ces prestataires traitent des données pour notre compte :",
            )}
          </p>
          <ul>
            <li>
              <strong>{PROVIDERS.host.name}</strong>
              {L(
                ": hosting of the site and the app.",
                " : hébergement du site et de l’application.",
              )}
            </li>
            <li>
              <strong>{PROVIDERS.database.name}</strong>
              {L(
                ": database, sign-in, file storage and account emails.",
                " : base de données, connexion, stockage des fichiers et e-mails liés au compte.",
              )}
            </li>
            <li>
              <strong>{PROVIDERS.social.name}</strong>
              {L(
                ": connection to social accounts, publishing and statistics.",
                " : connexion aux comptes sociaux, publication et statistiques.",
              )}
            </li>
            <li>
              <strong>{PROVIDERS.tags.name}</strong>
              {L(
                ": measuring visits to the site (see Cookies below).",
                " : mesure de fréquentation du site (voir Cookies ci-dessous).",
              )}
            </li>
          </ul>
          <p>
            {L(
              "When you publish, the content goes to the platform you chose (Instagram, Facebook, TikTok, LinkedIn or X), which then applies its own privacy policy. We may also share data when the law requires it.",
              "Lorsque vous publiez, le contenu est transmis à la plateforme choisie (Instagram, Facebook, TikTok, LinkedIn ou X), qui applique alors sa propre politique de confidentialité. Nous pouvons aussi communiquer des données lorsque la loi l’exige.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "transfers",
      title: L("Data stored outside Morocco", "Données hébergées hors du Maroc"),
      body: (
        <p>
          {L(
            "Our providers operate servers outside Morocco, in particular in the European Union and the United States. These transfers are made under the conditions of law 09-08 and the CNDP’s rules, with providers that commit to protecting the data.",
            "Nos prestataires exploitent des serveurs situés hors du Maroc, notamment dans l’Union européenne et aux États-Unis. Ces transferts sont réalisés dans les conditions prévues par la loi 09-08 et par la CNDP, avec des prestataires qui s’engagent à protéger les données.",
          )}
        </p>
      ),
    },
    {
      id: "retention",
      title: L("How long we keep it", "Durée de conservation"),
      body: (
        <ul>
          <li>
            {L(
              "Account and workspace data: as long as the account is open. When you ask us to close it, we delete it, except what we must keep by law.",
              "Données du compte et de l’espace de travail : tant que le compte est ouvert. Lorsque vous nous demandez de le fermer, nous les supprimons, sauf ce que la loi nous oblige à conserver.",
            )}
          </li>
          <li>
            {L(
              "Invoices and accounting records: 10 years, as required by Moroccan accounting law.",
              "Factures et pièces comptables : 10 ans, comme l’exige la loi comptable marocaine.",
            )}
          </li>
          <li>
            {L(
              "Messages sent to us: as long as needed to answer and follow up.",
              "Messages qui nous sont adressés : le temps nécessaire pour y répondre et en assurer le suivi.",
            )}
          </li>
          <li>
            {L(
              "Invitations to join a workspace expire after 7 days.",
              "Les invitations à rejoindre un espace de travail expirent au bout de 7 jours.",
            )}
          </li>
        </ul>
      ),
    },
    {
      id: "security",
      title: L("Security", "Sécurité"),
      body: (
        <p>
          {L(
            "Connections are encrypted (HTTPS), passwords are stored encrypted, each workspace’s data is separated by access rules in the database, and client rooms can be protected with a password. No system is perfectly secure: if a breach affects your data, we will tell you and the CNDP as the law requires.",
            "Les connexions sont chiffrées (HTTPS), les mots de passe sont stockés chiffrés, les données de chaque espace de travail sont cloisonnées par des règles d’accès dans la base, et les espaces client peuvent être protégés par un mot de passe. Aucun système n’est infaillible : si une violation touche vos données, nous vous en informerons, ainsi que la CNDP, comme le prévoit la loi.",
          )}
        </p>
      ),
    },
    {
      id: "cookies",
      title: L("Cookies and local storage", "Cookies et stockage local"),
      body: (
        <>
          <p>{L("We use:", "Nous utilisons :")}</p>
          <ul>
            <li>
              <strong>tw_lang</strong>
              {L(
                ": remembers the language you chose (1 year).",
                " : retient la langue choisie (1 an).",
              )}
            </li>
            <li>
              <strong>{L("Sign-in session", "Session de connexion")}</strong>
              {L(
                ": kept in your browser’s local storage so you stay signed in, and removed when you sign out.",
                " : conservée dans le stockage local de votre navigateur pour que vous restiez connecté, et supprimée à la déconnexion.",
              )}
            </li>
            <li>
              <strong>{L("Display preferences", "Préférences d’affichage")}</strong>
              {L(
                ": a few local-storage entries (layout, dismissed tips) that never leave your browser.",
                " : quelques entrées du stockage local (disposition, astuces masquées) qui ne quittent jamais votre navigateur.",
              )}
            </li>
            <li>
              <strong>Google Tag Manager</strong>
              {L(
                ": loads Google measurement tags that may set their own cookies (for example _ga or _gcl_au) to count visits and measure our campaigns.",
                " : charge des balises de mesure Google qui peuvent déposer leurs propres cookies (par exemple _ga ou _gcl_au) pour compter les visites et mesurer nos campagnes.",
              )}
            </li>
          </ul>
          <p>
            {L(
              "You can delete or block cookies in your browser settings; the app keeps working without measurement cookies.",
              "Vous pouvez supprimer ou bloquer les cookies dans les réglages de votre navigateur ; l’application fonctionne sans les cookies de mesure.",
            )}
          </p>
        </>
      ),
    },
    {
      id: "rights",
      title: L("Your rights", "Vos droits"),
      body: (
        <>
          <p>
            {L(
              "Under law 09-08 you can access your data, have it corrected or deleted, and object to its processing for legitimate reasons. You can change most of your information yourself in My profile. For everything else, write to",
              "Conformément à la loi 09-08, vous pouvez accéder à vos données, les faire rectifier ou supprimer, et vous opposer à leur traitement pour des motifs légitimes. Vous pouvez modifier la plupart de vos informations vous-même dans Mon profil. Pour le reste, écrivez-nous à",
            )}{" "}
            <LegalEmail />
            {L(". We answer within 30 days.", ". Nous vous répondons sous 30 jours.")}
          </p>
          <p>
            {L(
              "If you are a client of an agency that uses Twino, contact that agency first: it decides what happens to the data in its workspace. We will help it answer you.",
              "Si vous êtes client d’une agence qui utilise Twino, adressez-vous d’abord à elle : c’est elle qui décide du sort des données de son espace de travail. Nous l’aiderons à vous répondre.",
            )}
          </p>
          <p>
            {L(
              "If you think your rights are not respected, you can file a complaint with the CNDP:",
              "Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNDP :",
            )}{" "}
            <a href="https://www.cndp.ma" target="_blank" rel="noreferrer">
              www.cndp.ma
            </a>
            .
          </p>
        </>
      ),
    },
    {
      id: "changes",
      title: L("Changes to this policy", "Modification de cette politique"),
      body: (
        <p>
          {L(
            "We will update this page when our practices change and change the date at the top. If a change matters for you, we will tell you by email or in the app.",
            "Nous mettrons cette page à jour lorsque nos pratiques évoluent, en modifiant la date en haut de page. Si un changement vous concerne de manière importante, nous vous préviendrons par e-mail ou dans l’application.",
          )}
        </p>
      ),
    },
  ];

  return (
    <LegalPage
      title={L("Privacy policy", "Politique de confidentialité")}
      intro={
        <p>
          {L(
            "This page explains what personal data Twino handles, why, who sees it, and how to use your rights. It follows Moroccan law 09-08 on the protection of personal data.",
            "Cette page explique quelles données personnelles Twino traite, pourquoi, qui y a accès et comment exercer vos droits. Elle s’inscrit dans le cadre de la loi marocaine 09-08 relative à la protection des données à caractère personnel.",
          )}
        </p>
      }
      sections={sections}
      other={{ label: L("Terms of service", "Conditions générales d’utilisation"), href: "/terms" }}
    />
  );
}
