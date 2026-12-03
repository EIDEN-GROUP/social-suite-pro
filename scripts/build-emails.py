"""Builds the Twino auth emails (French) into supabase/templates/fr/.
One layout, three emails. Email-safe: tables, inline styles, no SVG, no web fonts."""
import pathlib, sys

OUT = pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

SITE = "https://simulator.eiden-group.com"
INK, MUTED, LINE, PAGE = "#222222", "#6b6862", "#e5e3dd", "#f6f4f0"
CORAL, CORAL_TEXT = "#d43d1a", "#c2380f"
FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"


def button(label, bg):
    # Bulletproof pill: VML for Outlook, a padded link everywhere else.
    return f"""<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
  <tr><td align="center" bgcolor="{bg}" style="border-radius:999px;">
    <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="{{{{ .ConfirmationURL }}}}" style="height:52px;v-text-anchor:middle;width:280px;" arcsize="50%" stroke="f" fillcolor="{bg}"><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">{label}</center></v:roundrect><![endif]-->
    <!--[if !mso]><!-- --><a href="{{{{ .ConfirmationURL }}}}" target="_blank" style="display:inline-block;padding:16px 30px;font-family:{FONT};font-size:16px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none;border-radius:999px;background:{bg};">{label}&nbsp;&nbsp;&rarr;</a><!--<![endif]-->
  </td></tr>
</table>"""


def layout(*, title, preheader, band_bg, band_ink, kicker, heading, intro, cta, cta_bg, body_after, note):
    return f"""<!DOCTYPE html>
<html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{title}</title>
<style>
  @media (max-width:620px) {{
    .wrap {{ padding:16px 10px !important; }}
    .pad {{ padding-left:24px !important; padding-right:24px !important; }}
    .h1 {{ font-size:26px !important; line-height:32px !important; }}
  }}
  a {{ color:{CORAL_TEXT}; }}
</style>
</head>
<body style="margin:0;padding:0;background:{PAGE};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PAGE}" style="background:{PAGE};">
<tr><td align="center" class="wrap" style="padding:40px 16px;">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <!-- Logo -->
    <tr><td style="padding:0 8px 20px;">
      <a href="{SITE}" target="_blank" style="text-decoration:none;color:{INK};">
        <img src="{SITE}/email/twino-icon.png" width="32" height="32" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:8px;">
        <span style="display:inline-block;vertical-align:middle;margin-left:8px;font-family:{FONT};font-size:22px;font-weight:700;letter-spacing:-0.5px;color:{INK};">twino</span>
      </a>
    </td></tr>

    <!-- Card -->
    <tr><td style="background:#ffffff;border:1px solid {LINE};border-radius:24px;overflow:hidden;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <!-- Colour band -->
        <tr><td class="pad" bgcolor="{band_bg}" style="background:{band_bg};padding:36px 40px 32px;border-radius:24px 24px 0 0;">
          <span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#ffffff;font-family:{FONT};font-size:12px;font-weight:600;letter-spacing:0.2px;color:{band_ink};">{kicker}</span>
          <h1 class="h1" style="margin:18px 0 0;font-family:{FONT};font-size:30px;line-height:36px;font-weight:700;letter-spacing:-0.6px;color:{INK};">{heading}</h1>
        </td></tr>

        <!-- Body -->
        <tr><td class="pad" style="padding:32px 40px 8px;font-family:{FONT};font-size:16px;line-height:26px;color:{INK};">
          {intro}
        </td></tr>
        <tr><td class="pad" style="padding:16px 40px 8px;">
          {button(cta, cta_bg)}
        </td></tr>
        <tr><td class="pad" style="padding:20px 40px 0;font-family:{FONT};font-size:15px;line-height:24px;color:{INK};">
          {body_after}
        </td></tr>

        <!-- Note -->
        <tr><td class="pad" style="padding:24px 40px 8px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="background:{PAGE};border-radius:14px;padding:14px 16px;font-family:{FONT};font-size:13px;line-height:20px;color:{MUTED};">
              {note}
            </td></tr>
          </table>
        </td></tr>

        <!-- Fallback link -->
        <tr><td class="pad" style="padding:16px 40px 36px;font-family:{FONT};font-size:12px;line-height:18px;color:{MUTED};">
          Le bouton ne fonctionne pas&#8239;? Copiez ce lien dans votre navigateur&nbsp;:<br>
          <a href="{{{{ .ConfirmationURL }}}}" target="_blank" style="color:{CORAL_TEXT};word-break:break-all;">{{{{ .ConfirmationURL }}}}</a>
        </td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td align="center" style="padding:24px 16px 0;font-family:{FONT};font-size:12px;line-height:18px;color:{MUTED};">
      Twino &middot; Le studio de validation pour les réseaux sociaux<br>
      Vous recevez cet e-mail suite à une action sur votre compte Twino.
    </td></tr>
  </table>

</td></tr>
</table>
</body>
</html>
"""


EMAILS = {
    "confirm-signup.html": dict(
        title="Confirmez votre adresse e-mail",
        preheader="Un clic pour activer votre espace de travail Twino.",
        band_bg="#fff0eb", band_ink=CORAL_TEXT,
        kicker="Bienvenue sur Twino",
        heading="Confirmez votre adresse, et c’est parti.",
        intro="Bonjour,<br><br>Merci d’avoir créé votre compte. Confirmez votre adresse e-mail pour activer votre espace de travail.",
        cta="Confirmer mon adresse", cta_bg=CORAL,
        body_after=f"""<p style="margin:0 0 12px;font-weight:600;">Ensuite, en trois étapes&nbsp;:</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0">
  <tr><td valign="top" style="padding:0 12px 10px 0;"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#fff0eb;color:{CORAL_TEXT};font-size:12px;font-weight:700;">1</span></td><td style="padding:0 0 10px;font-size:15px;line-height:24px;">Créez votre premier espace client.</td></tr>
  <tr><td valign="top" style="padding:0 12px 10px 0;"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#fff0eb;color:{CORAL_TEXT};font-size:12px;font-weight:700;">2</span></td><td style="padding:0 0 10px;font-size:15px;line-height:24px;">Ajoutez vos publications, telles qu’elles seront en ligne.</td></tr>
  <tr><td valign="top" style="padding:0 12px 0 0;"><span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:999px;background:#fff0eb;color:{CORAL_TEXT};font-size:12px;font-weight:700;">3</span></td><td style="font-size:15px;line-height:24px;">Envoyez le lien de validation à votre client. Il n’a pas besoin de compte.</td></tr>
</table>""",
        note="Vous n’avez pas créé de compte Twino&#8239;? Ignorez cet e-mail&nbsp;: aucun compte ne sera activé.",
    ),
    "reset-password.html": dict(
        title="Réinitialisez votre mot de passe Twino",
        preheader="Choisissez un nouveau mot de passe. Le lien est valable une heure.",
        band_bg="#e4f4ea", band_ink="#1f6b43",
        kicker="Mot de passe",
        heading="Choisissez un nouveau mot de passe.",
        intro="Bonjour,<br><br>Vous avez demandé à réinitialiser le mot de passe de votre compte Twino. Cliquez sur le bouton ci-dessous pour en choisir un nouveau.",
        cta="Choisir un mot de passe", cta_bg=INK,
        body_after="Ce lien est valable <strong>une heure</strong> et ne fonctionne qu’une fois. Passé ce délai, demandez-en un nouveau depuis la page de connexion.",
        note="Vous n’êtes pas à l’origine de cette demande&#8239;? Ignorez cet e-mail&nbsp;: votre mot de passe actuel reste inchangé.",
    ),
    "change-email.html": dict(
        title="Confirmez votre nouvelle adresse e-mail",
        preheader="Confirmez le changement d’adresse de votre compte Twino.",
        band_bg="#fdf1cc", band_ink="#7a5a00",
        kicker="Adresse e-mail",
        heading="Confirmez votre nouvelle adresse.",
        intro=f"""Bonjour,<br><br>Vous avez demandé à changer l’adresse e-mail de votre compte Twino.
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px;">
  <tr><td style="padding:12px 16px;border:1px solid {LINE};border-radius:14px 14px 0 0;font-size:14px;line-height:20px;"><span style="color:{MUTED};">Ancienne adresse</span><br><strong style="word-break:break-all;">{{{{ .Email }}}}</strong></td></tr>
  <tr><td style="padding:12px 16px;border:1px solid {LINE};border-top:0;border-radius:0 0 14px 14px;background:#fffaf0;font-size:14px;line-height:20px;"><span style="color:{MUTED};">Nouvelle adresse</span><br><strong style="word-break:break-all;">{{{{ .NewEmail }}}}</strong></td></tr>
</table>""",
        cta="Confirmer le changement", cta_bg=INK,
        body_after="Une fois confirmée, vous vous connecterez avec la nouvelle adresse.",
        note="Vous n’avez rien demandé&#8239;? Ne cliquez pas sur le lien et changez votre mot de passe depuis Mon profil.",
    ),
}

for name, kw in EMAILS.items():
    (OUT / name).write_text(layout(**kw), encoding="utf-8")
    print("wrote", OUT / name)
