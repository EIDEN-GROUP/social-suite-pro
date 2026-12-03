import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, Check, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { ArtSlot, Hills } from "@/components/twino/art";
import { TwinoLogo } from "@/components/twino/logo";
import { Photo } from "@/components/twino/shared";
import { toast } from "sonner";
import {
  clearWorkspace,
  friendlyError,
  INVITE_KEY,
  loadWorkspace,
  PENDING_KEY,
} from "@/lib/workspace";
import { readLangCookie, saveLocale, sitePath, useL, useLocale } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({
    mode: z.enum(["signin", "signup", "forgot"]).optional(),
    invite: z.string().uuid().optional(),
    email: z.string().max(255).optional(),
    plan: z.string().max(20).optional(),
  }),
  head: () => {
    const fr = readLangCookie() === "fr";
    return {
      meta: [
        { title: fr ? "Connexion - Twino" : "Sign in - Twino" },
        {
          name: "description",
          content: fr
            ? "Connectez-vous à Twino, ou créez l’espace de travail de votre agence avec 14 jours d’essai gratuit de Studio."
            : "Sign in to Twino, or create your agency workspace with a 14-day Studio trial.",
        },
      ],
    };
  },
  component: AuthPage,
});

const FIELD =
  "mt-1.5 h-12 w-full rounded-[12px] border border-mist bg-white px-4 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate hover:border-[#d9d8d3] focus:border-ink";

function AuthPage() {
  const L = useL();
  const locale = useLocale();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(
    search.mode ?? (search.invite ? "signup" : "signin"),
  );
  const [email, setEmail] = useState(search.email ?? "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [workspace, setWorkspace] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const invite = search.invite ?? null;

  function postLoginDest() {
    const saved =
      typeof window !== "undefined" ? sessionStorage.getItem("post_login_redirect") : null;
    if (saved) sessionStorage.removeItem("post_login_redirect");
    return saved && saved.startsWith("/admin") ? saved : "/admin";
  }

  useEffect(() => {
    if (invite) {
      try {
        localStorage.setItem(INVITE_KEY, invite);
      } catch {
        /* storage blocked: the invite is still accepted below when signed in */
      }
    }
    // Already signed in: go straight in (joining the invite first, if any).
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) await enter();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** After a session exists: accept a pending invite, then open the studio. */
  async function enter() {
    let token = invite;
    try {
      token = token ?? localStorage.getItem(INVITE_KEY);
    } catch {
      /* ignore */
    }
    if (token) {
      const { error } = await supabase.rpc("accept_invite", { _token: token });
      try {
        localStorage.removeItem(INVITE_KEY);
      } catch {
        /* ignore */
      }
      if (error && !/already belongs/i.test(error.message))
        toast.error(friendlyError(error, locale));
      else if (!error)
        toast.success(L("You joined the workspace.", "Vous avez rejoint l’espace de travail."));
    }
    // The language chosen in Profile settings follows the user to this device.
    const { data: s } = await supabase.auth.getSession();
    const saved = s.session?.user.user_metadata?.locale;
    let switched = false;
    if ((saved === "en" || saved === "fr") && saved !== readLangCookie()) {
      saveLocale(saved);
      switched = saved !== locale;
    }
    clearWorkspace();
    const ws = await loadWorkspace(true);
    const dest = ws ? postLoginDest() : "/onboarding";
    if (switched) window.location.assign(dest);
    else navigate({ to: dest });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setResetSent(true);
        setSentTo(email.trim());
        return;
      }
      if (mode === "signup") {
        if (!invite) {
          try {
            localStorage.setItem(PENDING_KEY, JSON.stringify({ name: workspace }));
          } catch {
            /* ignore */
          }
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() || undefined, locale },
            emailRedirectTo: `${window.location.origin}/onboarding`,
          },
        });
        if (error) throw error;
        if (!data.session) {
          // Email confirmation is on: the link brings them back to /onboarding.
          setSentTo(email);
          return;
        }
        if (!invite) {
          const { error: orgErr } = await supabase.rpc("create_organization", { _name: workspace });
          if (orgErr) throw orgErr;
          try {
            localStorage.removeItem(PENDING_KEY);
          } catch {
            /* ignore */
          }
          toast.success(
            L(
              "Workspace ready. Your 14-day Studio trial has started.",
              "Votre espace de travail est prêt. Vos 14 jours d’essai Studio commencent.",
            ),
          );
        }
        await enter();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await enter();
      }
    } catch (err) {
      toast.error(friendlyError(err, locale));
    } finally {
      setLoading(false);
    }
  }

  const signup = mode === "signup";
  const forgot = mode === "forgot";

  return (
    <main className="twino grid min-h-screen grid-cols-1 bg-white text-ink lg:grid-cols-[1.1fr_1fr]">
      {/* LEFT - the clay scene, with a live approval card */}
      <aside className="relative h-56 overflow-hidden bg-[#FFD2C2] sm:h-72 lg:sticky lg:top-0 lg:h-screen">
        <ArtSlot
          name="login-scene"
          eager
          alt={L(
            "Agency lead celebrating an approval at her laptop",
            "Responsable d’agence qui fête une validation devant son ordinateur",
          )}
          className="absolute inset-0 object-[68%_35%] lg:object-[68%_45%]"
          fallback={<Hills className="absolute inset-0" />}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-b from-transparent via-ink/35 to-ink/80"
        />
        <Link
          to={sitePath(locale, "/")}
          className="absolute left-5 top-5 z-10 inline-flex h-11 items-center rounded-[14px] bg-white/95 px-3.5 text-[22px] shadow-[0_1px_2px_rgba(34,34,34,0.08)] lg:left-10 lg:top-10"
          aria-label={L("Twino home", "Accueil Twino")}
        >
          <TwinoLogo />
        </Link>

        <StatusCard />

        <div className="absolute inset-x-0 bottom-0 hidden p-10 text-white lg:block xl:p-14">
          <h2 className="font-heading text-[3.25rem] font-bold leading-[0.98] tracking-[-0.045em] xl:text-[4rem]">
            {L("Run every approval", "Toutes vos validations")}
            <br />
            {L("from one place.", "au même endroit.")}
          </h2>
          <ul className="mt-6 space-y-2.5 text-[15px] text-white/90">
            {[
              L(
                "Spin up client review rooms in seconds",
                "Un espace client prêt en quelques secondes",
              ),
              L(
                "Track approvals, comments and revisions live",
                "Validations, commentaires et modifications suivis en direct",
              ),
              L(
                "Previews for Instagram, TikTok, Facebook, LinkedIn and X",
                "Aperçus pour Instagram, TikTok, Facebook, LinkedIn et X",
              ),
            ].map((line) => (
              <li key={line} className="flex items-center gap-3">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-success-ink">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* RIGHT - sign-in form */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10 lg:py-0">
        <div className="w-full max-w-[400px]">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-ink-2">
            <span className="h-2 w-2 rounded-full bg-coral" aria-hidden />
            {invite
              ? L("Team invite", "Invitation d’équipe")
              : signup
                ? L("14-day Studio trial, no card", "14 jours d’essai Studio, sans carte")
                : forgot
                  ? L("Password reset", "Nouveau mot de passe")
                  : L("Sign in", "Connexion")}
          </p>

          <h1 className="mt-4 font-heading text-[2.75rem] font-bold leading-none tracking-[-0.045em] text-ink sm:text-[3.25rem]">
            {signup
              ? invite
                ? L("Join your team.", "Rejoignez votre équipe.")
                : L("Start your workspace.", "Créez votre espace.")
              : forgot
                ? L("Forgot your password?", "Mot de passe oublié ?")
                : L("Welcome back.", "Bon retour.")}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            {invite
              ? L(
                  "Create your account with the email the invite was sent to, or sign in if you already have one.",
                  "Créez votre compte avec l’e-mail qui a reçu l’invitation, ou connectez-vous si vous en avez déjà un.",
                )
              : signup
                ? L(
                    "Set up your agency in a minute. Add clients, send review links, get the yes.",
                    "Votre agence prête en une minute. Ajoutez vos clients, envoyez vos liens de validation, obtenez le oui.",
                  )
                : forgot
                  ? L(
                      "Enter the email you sign in with and we'll send you a link to choose a new password.",
                      "Indiquez l’e-mail de connexion. Nous vous envoyons un lien pour choisir un nouveau mot de passe.",
                    )
                  : L(
                      "Sign in to your review rooms and pick up where you left off.",
                      "Connectez-vous et reprenez là où vous en étiez.",
                    )}
          </p>

          {sentTo ? (
            <div className="mt-9 rounded-[20px] border border-mist bg-canvas p-6">
              <MailCheck className="h-7 w-7 text-coral-text" />
              <p className="mt-3 font-heading text-[20px] font-bold tracking-[-0.02em]">
                {L("Check your inbox.", "Consultez votre boîte mail.")}
              </p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                {resetSent ? (
                  locale === "fr" ? (
                    <>
                      Si un compte utilise <span className="font-medium text-ink">{sentTo}</span>,
                      un lien vient de partir. Ouvrez-le sur cet appareil pour choisir un nouveau
                      mot de passe.
                    </>
                  ) : (
                    <>
                      If an account uses <span className="font-medium text-ink">{sentTo}</span>, a
                      reset link is on its way. Open it on this device to choose a new password.
                    </>
                  )
                ) : locale === "fr" ? (
                  <>
                    Nous avons envoyé un lien de confirmation à{" "}
                    <span className="font-medium text-ink">{sentTo}</span>. Ouvrez-le sur cet
                    appareil et votre espace de travail sera prêt.
                  </>
                ) : (
                  <>
                    We sent a confirmation link to{" "}
                    <span className="font-medium text-ink">{sentTo}</span>. Open it on this device
                    and your workspace will be ready.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setResetSent(false);
                  setMode("signin");
                }}
                className="mt-4 text-[14px] font-semibold text-ink underline decoration-2 underline-offset-4"
              >
                {L("Back to sign in", "Retour à la connexion")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-9 space-y-5">
              {signup && (
                <div className={invite ? "" : "grid gap-5 sm:grid-cols-2"}>
                  <div>
                    <label htmlFor="auth-name" className="text-sm font-medium text-ink">
                      {L("Your name", "Votre nom")}
                    </label>
                    <input
                      id="auth-name"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Salma Idrissi"
                      className={FIELD}
                    />
                  </div>
                  {!invite && (
                    <div>
                      <label htmlFor="auth-ws" className="text-sm font-medium text-ink">
                        {L("Agency name", "Nom de l’agence")}
                      </label>
                      <input
                        id="auth-ws"
                        required
                        minLength={2}
                        maxLength={80}
                        autoComplete="organization"
                        value={workspace}
                        onChange={(e) => setWorkspace(e.target.value)}
                        placeholder="Atlas Social"
                        className={FIELD}
                      />
                    </div>
                  )}
                </div>
              )}
              <div>
                <label htmlFor="auth-email" className="text-sm font-medium text-ink">
                  {L("Email", "E-mail")}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={L("you@agency.com", "vous@agence.ma")}
                  className="mt-1.5 h-12 w-full rounded-[12px] border border-mist bg-white px-4 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate hover:border-[#d9d8d3] focus:border-ink"
                />
              </div>
              {!forgot && (
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="text-sm font-medium text-ink">
                      {L("Password", "Mot de passe")}
                    </label>
                    {signup ? (
                      <span className="text-xs text-slate">
                        {L("8 characters or more", "8 caractères minimum")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-xs font-semibold text-ink-2 underline decoration-mist decoration-2 underline-offset-4 hover:text-ink hover:decoration-ink"
                      >
                        {L("Forgot password?", "Mot de passe oublié ?")}
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showPw ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete={signup ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 w-full rounded-[12px] border border-mist bg-white pl-4 pr-12 text-base outline-none transition-[border-color,box-shadow] duration-150 hover:border-[#d9d8d3] focus:border-ink"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={
                        showPw
                          ? L("Hide password", "Masquer le mot de passe")
                          : L("Show password", "Afficher le mot de passe")
                      }
                      aria-pressed={showPw}
                      className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] text-slate hover:bg-canvas hover:text-ink"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="tw-plan-cta tw-cta-solid mt-2"
                style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
              >
                <span>
                  {loading
                    ? signup
                      ? L("Creating…", "Création…")
                      : forgot
                        ? L("Sending…", "Envoi…")
                        : L("Signing in…", "Connexion…")
                    : forgot
                      ? L("Send reset link", "Envoyer le lien")
                      : signup
                        ? invite
                          ? L("Create account and join", "Créer mon compte et rejoindre")
                          : L("Create workspace", "Créer mon espace")
                        : L("Sign in", "Se connecter")}
                </span>
                <span className="tw-plan-knob" aria-hidden>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
                  )}
                </span>
              </button>
              {signup && (
                <p className="text-center text-[13px] leading-relaxed text-slate">
                  {L(
                    "By creating an account, you accept the",
                    "En créant un compte, vous acceptez les",
                  )}{" "}
                  <a
                    href={sitePath(locale, "/terms")}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink-2 underline decoration-mist underline-offset-2 hover:text-ink"
                  >
                    {L("terms of service", "conditions générales d’utilisation")}
                  </a>{" "}
                  {L("and the", "et la")}{" "}
                  <a
                    href={sitePath(locale, "/privacy")}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink-2 underline decoration-mist underline-offset-2 hover:text-ink"
                  >
                    {L("privacy policy", "politique de confidentialité")}
                  </a>
                  .
                </p>
              )}
            </form>
          )}

          {!sentTo && (
            <button
              type="button"
              onClick={() => setMode(signup || forgot ? "signin" : "signup")}
              className="mt-6 inline-flex h-10 w-full items-center justify-center text-sm font-medium text-ink-2 underline decoration-mist decoration-2 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              {forgot
                ? L("Back to sign in", "Retour à la connexion")
                : signup
                  ? L("Already have an account? Sign in", "Déjà un compte ? Se connecter")
                  : L(
                      "New to Twino? Start a free workspace",
                      "Nouveau sur Twino ? Créer un espace gratuit",
                    )}
            </button>
          )}

          <p className="mt-10 border-t border-mist pt-6 text-sm text-slate">
            {L(
              "Clients don’t sign in here. They open the review link you send them.",
              "Vos clients ne se connectent pas ici. Ils ouvrent le lien de validation que vous leur envoyez.",
            )}
          </p>
        </div>
      </section>
    </main>
  );
}

/** A live approval card on the scene: Draft -> Review -> Approved, every few seconds. */
function StatusCard() {
  const L = useL();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setI(2);
      return;
    }
    const id = window.setInterval(() => setI((n) => (n + 1) % 3), 2200);
    return () => clearInterval(id);
  }, []);
  const steps = [L("Draft", "Brouillon"), L("In review", "En validation"), L("Approved", "Validé")];
  return (
    <div
      aria-hidden
      className="absolute right-5 top-5 hidden w-[250px] rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)] sm:block lg:right-10 lg:top-10"
    >
      <div className="flex items-center gap-3">
        <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px]">
          <Photo shot="atelier-portrait" sizes="44px" alt="" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">
            {L("Winter campaign", "Campagne d’hiver")}
          </p>
          <p className="text-[12px] text-slate">atelier.nacre · {L("4 posts", "4 publications")}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        {steps.map((s, k) => (
          <span
            key={s}
            className={
              "h-1.5 flex-1 rounded-full transition-colors duration-500 " +
              (k <= i ? (i === 2 ? "bg-success" : "bg-ink") : "bg-canvas")
            }
          />
        ))}
      </div>
      <p className="mt-2 text-[12px] font-semibold text-ink-2">
        <span key={i} className="tw-arrive inline-block">
          {steps[i]}
        </span>
      </p>
    </div>
  );
}
