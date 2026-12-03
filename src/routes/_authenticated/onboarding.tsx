import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TwinoLogo } from "@/components/twino/logo";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { cn } from "@/lib/utils";
import {
  clearWorkspace,
  friendlyError,
  INVITE_KEY,
  PENDING_KEY,
  refreshWorkspace,
} from "@/lib/workspace";
import { toast } from "sonner";
import { sitePath, useL, useLocale } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Set up your workspace - Twino" }] }),
  component: Onboarding,
});

/**
 * A signed-in account with no workspace lands here: right after confirming a
 * sign-up email, or after being removed from a team. It either joins the
 * invite it came from or creates a new workspace (14-day Studio trial).
 */
function Onboarding() {
  const navigate = useNavigate();
  const L = useL();
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    let pending: { name?: string; phone?: string } | null = null;
    let invite: string | null = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");
      invite = localStorage.getItem(INVITE_KEY);
    } catch {
      /* storage blocked */
    }
    if (pending?.name) setName(pending.name);
    if (pending?.phone) setPhone(pending.phone);
    if (invite) void join(invite);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function finish() {
    try {
      localStorage.removeItem(PENDING_KEY);
      localStorage.removeItem(INVITE_KEY);
    } catch {
      /* ignore */
    }
    await refreshWorkspace();
    navigate({ to: "/admin" });
  }

  async function join(token: string) {
    setJoining(true);
    const { error } = await supabase.rpc("accept_invite", { _token: token });
    setJoining(false);
    if (error) {
      try {
        localStorage.removeItem(INVITE_KEY);
      } catch {
        /* ignore */
      }
      toast.error(friendlyError(error, locale));
      return;
    }
    toast.success(L("You joined the workspace.", "Vous avez rejoint l’espace de travail."));
    await finish();
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.rpc("create_organization", {
      _name: name,
      _phone: phone || undefined,
    });
    setBusy(false);
    if (error) return toast.error(friendlyError(error, locale));
    toast.success(
      L(
        "Workspace ready. Your 14-day Studio trial has started.",
        "Votre espace de travail est prêt. Votre essai gratuit Studio de 14 jours commence.",
      ),
    );
    await finish();
  }

  async function signOut() {
    await supabase.auth.signOut();
    clearWorkspace();
    navigate({ to: "/auth" });
  }

  return (
    <main className="twino grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[520px]">
        <div className="flex items-center justify-between">
          <Link
            to={sitePath(locale, "/")}
            aria-label={L("Twino home", "Accueil Twino")}
            className="text-[24px]"
          >
            <TwinoLogo />
          </Link>
          <button
            onClick={signOut}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-[13px] font-medium text-ink-2 hover:bg-white hover:text-ink"
          >
            <LogOut className="h-4 w-4" /> {L("Sign out", "Se déconnecter")}
          </button>
        </div>

        <section className="mt-8 rounded-[28px] bg-white p-6 shadow-[0_1px_2px_rgba(34,34,34,0.04),0_30px_60px_-34px_rgba(34,34,34,0.3)] sm:p-9">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-ink-2">
            <span className="h-2 w-2 rounded-full bg-coral" aria-hidden />
            {joining
              ? L("Joining your team…", "Vous rejoignez votre équipe…")
              : L("One last step", "Dernière étape")}
          </p>
          <h1 className="mt-3 font-heading text-[2.2rem] font-bold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[2.6rem]">
            {L("Name your workspace.", "Nommez votre espace de travail.")}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            {L(
              "Your agency’s home on Twino. Clients, posts and your team live here.",
              "La maison de votre agence sur Twino : vos clients, vos publications et votre équipe.",
            )}
            {email && (
              <>
                {" "}
                {L("Signed in as", "Connecté avec")}{" "}
                <span className="font-medium text-ink">{email}</span>.
              </>
            )}
          </p>

          <form onSubmit={create} className="mt-8 space-y-4">
            <label className="block">
              <span className={M_LABEL}>
                {L("Agency or studio name", "Nom de l’agence ou du studio")}
              </span>
              <input
                required
                minLength={2}
                maxLength={80}
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Atlas Social"
                className={cn(M_FIELD, "h-12")}
              />
            </label>
            <label className="block">
              <span className={M_LABEL}>
                {L("WhatsApp number (optional)", "Numéro WhatsApp (facultatif)")}
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+212 6…"
                className={cn(M_FIELD, "h-12")}
              />
              <span className="mt-1.5 block text-[12px] text-slate">
                {L(
                  "Only used by Twino support for your account.",
                  "Utilisé uniquement par le support Twino pour votre compte.",
                )}
              </span>
            </label>
            <button
              type="submit"
              disabled={busy || joining}
              className={pillClass("coral", "lg", "w-full")}
            >
              <span className="tw-pill-label relative">
                {busy ? L("Creating…", "Création…") : L("Create workspace", "Créer mon espace")}
              </span>
              <PillKnob tone="coral" size="lg" busy={busy} />
            </button>
          </form>

          <ul className="mt-8 space-y-2.5 border-t border-mist pt-6 text-[14px] text-ink-2">
            {[
              L(
                "14 days of Studio: 10 client rooms, unlimited team",
                "14 jours de Studio : 10 espaces clients, équipe illimitée",
              ),
              L(
                "No card needed. Pick a plan when you're ready",
                "Sans carte bancaire. Choisissez votre abonnement quand vous voulez",
              ),
              L(
                "After the trial you keep 1 client room on Free",
                "Après l’essai, vous gardez 1 espace client avec Free",
              ),
            ].map((l) => (
              <li key={l} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success-soft text-success-ink">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {l}
              </li>
            ))}
          </ul>
        </section>
        <p className="mt-5 text-center text-[13px] text-slate">
          {L(
            "Joining a team? Open the invite link your teammate sent you.",
            "Vous rejoignez une équipe ? Ouvrez le lien d’invitation reçu de votre collègue.",
          )}
        </p>
      </div>
    </main>
  );
}
