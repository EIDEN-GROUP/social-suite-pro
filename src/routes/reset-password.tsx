import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/workspace";
import { TwinoLogo } from "@/components/twino/logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "Choose a new password - Twino" }, { name: "robots", content: "noindex" }],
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
    if (pw.length < 8) return toast.error("Use at least 8 characters");
    if (pw !== pw2) return toast.error("The two passwords don't match");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success("Password changed. You're signed in.");
    navigate({ to: "/admin" });
  }

  return (
    <main className="twino grid min-h-screen place-items-center bg-white px-5 py-12 text-ink">
      <div className="w-full max-w-[420px]">
        <Link to="/" aria-label="Twino home" className="flex w-fit text-[22px]">
          <TwinoLogo />
        </Link>
        <p className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-ink-2">
          <span className="h-2 w-2 rounded-full bg-coral" aria-hidden />
          Password reset
        </p>

        {state === "checking" && (
          <div className="mt-6 flex items-center gap-3 text-[15px] text-ink-2" aria-busy="true">
            <Loader2 className="h-5 w-5 animate-spin" /> Checking your link…
          </div>
        )}

        {state === "expired" && (
          <>
            <h1 className="mt-4 font-heading text-[2.5rem] font-bold leading-none tracking-[-0.045em]">
              This link has expired.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              Reset links work once and only for a short time. Ask for a new one and open it on this
              device.
            </p>
            <Link
              to="/auth"
              search={{ mode: "forgot" }}
              className="tw-plan-cta tw-cta-solid mt-8"
              style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
            >
              <span>Send a new link</span>
              <span className="tw-plan-knob" aria-hidden>
                <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
              </span>
            </Link>
          </>
        )}

        {state === "ready" && (
          <>
            <h1 className="mt-4 font-heading text-[2.5rem] font-bold leading-none tracking-[-0.045em]">
              Choose a new password.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              Use at least 8 characters. You'll go straight to your studio after.
            </p>
            <form onSubmit={submit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="rp-1" className="text-sm font-medium text-ink">
                  New password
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
                    aria-label={show ? "Hide password" : "Show password"}
                    aria-pressed={show}
                    className="absolute right-1.5 top-[calc(50%+3px)] grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] text-slate hover:bg-canvas hover:text-ink"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="rp-2" className="text-sm font-medium text-ink">
                  Repeat it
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
                <span>{busy ? "Saving…" : "Save and sign in"}</span>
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
