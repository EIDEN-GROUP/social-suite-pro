# Twino in French: voice guide

Read before writing any French. Copy is written in place with `L("English", "Français")`
(`useL()` from `src/lib/i18n.tsx`). Outside React (helpers, constants), pass the locale and
pick with `locale === "fr" ? … : …`.

## Who we talk to

Social media managers, agency owners and freelancers in Morocco (Casablanca, Rabat,
Marrakech, Tanger), and their clients (brand owners, marketing managers, restaurant and
hotel owners) who open the review room on their phone. French is their working language
with clients; they mix in social media English every day (feed, reel, story, post).

## Tone

- **Vouvoiement everywhere**, including the client room. Never "tu".
- Warm, direct, professional. Short sentences. Active voice. Say what happens.
- Write the French a Moroccan agency would write, not a translation. Rebuild the sentence;
  keep the idea, not the words. A shorter French line is better than a faithful long one.
- Concrete over clever. No hype verbs: never "boostez", "révolutionnez", "débloquez",
  "libérez", "propulsez", "sublimez". No "solution innovante", no "en un clic" unless it is literally one click.
- Headlines may play; buttons and errors may not. Buttons are verbs in the infinitive
  ("Envoyer le lien", "Créer mon espace"), or a first-person promise ("Commencer gratuitement").
- Errors say what to do next, politely: "Ce lien a expiré. Demandez-en un nouveau."

## Typography (French rules)

- Narrow no-break space (U+202F) before `? ! ;` and a no-break space (U+00A0) before `:`
  and inside « guillemets ». Use « » for quotes, ’ for apostrophes.
- Sentence case for titles and buttons: "Abonnement et facturation", not "Abonnement Et Facturation".
- Money: `690 MAD`, `69 €` (space before €). Thousands with a space: `1 290 MAD`.
- Dates come from `Intl` with `fr-FR`; never hand-write month names.
- "HT" for excl. VAT, "TTC" for incl. VAT.

## Glossary (use exactly these)

| English | Français |
| --- | --- |
| client room | espace client |
| review link | lien de validation |
| review (verb) | relire, valider |
| approve / approved | valider / Validé |
| approval | validation |
| request changes / changes requested | demander des modifications / Modifications demandées |
| waiting, pending | en attente |
| post | publication (UI); "post" allowed in marketing headlines |
| caption | légende |
| feed preview | aperçu du feed |
| reel, story, carousel | reel, story, carrousel |
| comment / feedback | commentaire / retours |
| workspace | espace de travail |
| dashboard | tableau de bord |
| publishing | publication |
| schedule / scheduled | programmer / programmé |
| calendar | calendrier |
| social accounts | comptes sociaux |
| connect | connecter |
| team / teammate | équipe / membre de l'équipe |
| owner / admin / member | propriétaire / admin / membre |
| invite | inviter, invitation |
| plan and billing | abonnement et facturation |
| plan | formule (marketing), abonnement (app) |
| invoice | facture |
| bank transfer | virement bancaire |
| free trial | essai gratuit |
| excl. VAT | HT |
| sign in / sign up / log out | se connecter / créer un compte / se déconnecter |
| start free | commencer gratuitement |
| archive / restore | archiver / restaurer |
| settings / profile settings | paramètres / mon profil |
| password | mot de passe |
| agency / freelancer | agence / freelance |

Plan names (Free, Solo, Studio, Agency, Network) and product names (Twino, Instagram,
TikTok, Facebook, LinkedIn, X) stay as they are.

## Examples

- "The work is ready. Get it approved." → « Le contenu est prêt. Faites-le valider. »
- "Clients never need an account." → « Vos clients n’ont jamais besoin de compte. »
- "Send your first review link" → « Envoyez votre premier lien de validation »
- "Nothing happened in this period." → « Rien sur cette période. »
