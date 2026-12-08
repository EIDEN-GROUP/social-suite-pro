import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TwinoLogo } from "@/components/twino/logo";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { sitePath, useL, useLocale } from "@/lib/i18n";

export const Route = createFileRoute("/join/$token")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Join your team - Twino" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: JoinPage,
});

type Preview = {
  organization_name: string;
  email: string;
  role: string;
  expired: boolean;
  accepted: boolean;
};

function JoinPage() {
  const { token } = Route.useParams();
  const L = useL();
  const locale = useLocale();
  const [preview, setPreview] = useState<Preview | null | undefined>(undefined);

  useEffect(() => {
    const valid = /^[0-9a-f-]{36}$/i.test(token);
    if (!valid) return setPreview(null);
    supabase.rpc("invite_preview", { _token: token }).then(({ data }) => {
      setPreview(((data as Preview[] | null) ?? [])[0] ?? null);
    });
  }, [token]);

  const usable = preview && !preview.expired && !preview.accepted;

  return (
    <main className="twino grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[480px]">
        <Link
          to={sitePath(locale, "/")}
          aria-label={L("Twino home", "Accueil Twino")}
          className="text-[24px]"
        >
          <TwinoLogo />
        </Link>
        <section className="mt-8 rounded-[28px] bg-white p-6 text-center shadow-[0_1px_2px_rgba(34,34,34,0.04),0_30px_60px_-34px_rgba(34,34,34,0.3)] sm:p-9">
          {preview === undefined ? (
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate" />
          ) : !usable ? (
            <>
              <h1 className="font-heading text-[1.9rem] font-bold tracking-[-0.04em] text-ink">
                {preview?.accepted
                  ? L("This invite was already used.", "Cette invitation a déjà été utilisée.")
                  : preview?.expired
                    ? L("This invite has expired.", "Cette invitation a expiré.")
                    : L("This invite link isn't valid.", "Ce lien d’invitation n’est pas valide.")}
              </h1>
              <p className="mt-3 text-[15px] text-ink-2">
                {L(
                  "Ask your teammate to send a new invite from their Team page.",
                  "Demandez à un membre de l’équipe de vous renvoyer une invitation depuis sa page Équipe.",
                )}
              </p>
              <Link
                to="/auth"
                className="mt-6 inline-block text-[14px] font-semibold underline decoration-2 underline-offset-4"
              >
                {L("Go to sign in", "Aller à la connexion")}
              </Link>
            </>
          ) : (
            <>
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-coral-soft text-coral-text">
                <Users className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-heading text-[2rem] font-bold leading-tight tracking-[-0.04em] text-ink">
                {L(
                  `Join ${preview.organization_name} on Twino`,
                  `Rejoignez ${preview.organization_name} sur Twino`,
                )}
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                {preview.role === "admin"
                  ? L(
                      "You were invited as an admin with",
                      "Vous êtes invité comme admin avec l’adresse",
                    )
                  : L(
                      "You were invited as a team member with",
                      "Vous êtes invité comme membre de l’équipe avec l’adresse",
                    )}{" "}
                <span className="font-medium text-ink">{preview.email}</span>.
              </p>
              <div className="mt-7 grid gap-3">
                <Link
                  to="/auth"
                  search={{ mode: "signup", invite: token, email: preview.email }}
                  className={pillClass("coral", "lg", "w-full")}
                >
                  <span className="tw-pill-label relative">
                    {L("Create my account", "Créer mon compte")}
                  </span>
                  <PillKnob tone="coral" size="lg" />
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signin", invite: token, email: preview.email }}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-mist text-[15px] font-semibold text-ink hover:border-ink"
                >
                  {L("I already have an account", "J’ai déjà un compte")}
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
