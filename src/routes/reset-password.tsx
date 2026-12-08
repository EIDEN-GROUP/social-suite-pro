import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/workspace";
import { readLangCookie, saveLocale, sitePath, useL, useLocale } from "@/lib/i18n";
import { TwinoLogo } from "@/components/twino/logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      {
        title:
          readLangCookie() === "fr"
            ? "Choisir un nouveau mot de passe - Twino"
            : "Choose a new password - Twino",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResetPasswordPage,
});

const FIELD =
  "mt-1.5 h-12 w-full rounded-[12px] border border-mist bg-white px-4 text-base outline-none transition-[border-color] duration-150 placeholder:text-slate hover:border-[#d9d8d3] focus:border-ink";

/**
 * Lands here from the reset email. supabase-js reads the recovery token from the
 * URL and opens a short session; we only let the person set a new password.
 */
function ResetPasswordPage() {
  const L = useL();
  const locale = useLocale();
  const navigate = useNavigate();
  const [state, setState] = useState<"checking" | "ready" | "expired">("checking");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let done = false;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) {
        done = true;
        setState("ready");
      }
    });
    // The link may carry an error (used or expired) instead of a token.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    if (hash.get("error") || query.get("error")) {
      setState("expired");
    } else {
      const code = query.get("code");
      void (async () => {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) return setState("expired");
        }
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          done = true;
          setState("ready");
        }
      })();
      const t = window.setTimeout(() => {
        if (!done) setState("expired");
      }, 4000);
      return () => {
        window.clearTimeout(t);
        sub.subscription.unsubscribe();
      };
    }
    return () => sub.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8)
      return toast.error(L("Use at least 8 characters", "Utilisez au moins 8 caractères"));
    if (pw !== pw2)
      return toast.error(
        L("The two passwords don't match", "Les deux mots de passe ne correspondent pas"),
      );
    setBusy(true);
    const { data, error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return toast.error(friendlyError(error, locale));
    // The language chosen in Profile settings follows the user to this device.
    const saved = data.user?.user_metadata?.locale;
    if ((saved === "en" || saved === "fr") && saved !== readLangCookie()) {
      saveLocale(saved);
      if (saved !== locale) return window.location.assign("/admin");
    }
    toast.success(
      L("Password changed. You're signed in.", "Mot de passe modifié. Vous êtes connecté."),
    );
    navigate({ to: "/admin" });
  }

  return (
    <main className="twino grid min-h-screen place-items-center bg-white px-5 py-12 text-ink">
      <div className="w-full max-w-[420px]">
        <Link
          to={sitePath(locale, "/")}
          aria-label={L("Twino home", "Accueil Twino")}
          className="flex w-fit text-[22px]"
        >
          <TwinoLogo />
        </Link>
        <p className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-ink-2">
          <span className="h-2 w-2 rounded-full bg-coral" aria-hidden />
          {L("Password reset", "Nouveau mot de passe")}
        </p>

        {state === "checking" && (
          <div className="mt-6 flex items-center gap-3 text-[15px] text-ink-2" aria-busy="true">
            <Loader2 className="h-5 w-5 animate-spin" />{" "}
            {L("Checking your link…", "Vérification du lien…")}
          </div>
        )}

        {state === "expired" && (
          <>
            <h1 className="mt-4 font-heading text-[2.5rem] font-bold leading-none tracking-[-0.045em]">
              {L("This link has expired.", "Ce lien a expiré.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {L(
                "Reset links work once and only for a short time. Ask for a new one and open it on this device.",
                "Ce type de lien ne sert qu’une fois, pendant peu de temps. Demandez-en un nouveau et ouvrez-le sur cet appareil.",
              )}
            </p>
            <Link
              to="/auth"
              search={{ mode: "forgot" }}
              className="tw-plan-cta tw-cta-solid mt-8"
              style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
            >
              <span>{L("Send a new link", "Recevoir un nouveau lien")}</span>
              <span className="tw-plan-knob" aria-hidden>
                <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
              </span>
            </Link>
          </>
        )}

        {state === "ready" && (
          <>
            <h1 className="mt-4 font-heading text-[2.5rem] font-bold leading-none tracking-[-0.045em]">
              {L("Choose a new password.", "Choisissez un nouveau mot de passe.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {L(
                "Use at least 8 characters. You'll go straight to your studio after.",
                "8 caractères minimum. Vous arriverez ensuite directement dans votre espace.",
              )}
            </p>
            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="rp-1" className="text-sm font-medium text-ink">
                  {L("New password", "Nouveau mot de passe")}
                </label>
                <div className="relative">
                  <input
                    id="rp-1"
                    type={show ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    className={`${FIELD} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={
                      show
                        ? L("Hide password", "Masquer le mot de passe")
                        : L("Show password", "Afficher le mot de passe")
                    }
                    aria-pressed={show}
                    className="absolute right-1.5 top-[calc(50%+3px)] grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] text-slate hover:bg-canvas hover:text-ink"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="rp-2" className="text-sm font-medium text-ink">
                  {L("Repeat it", "Confirmez-le")}
                </label>
                <input
                  id="rp-2"
                  type={show ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  className={FIELD}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="tw-plan-cta tw-cta-solid mt-2"
                style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
              >
                <span>
                  {busy
                    ? L("Saving…", "Enregistrement…")
                    : L("Save and sign in", "Enregistrer et me connecter")}
                </span>
                <span className="tw-plan-knob" aria-hidden>
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
                  )}
                </span>
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
