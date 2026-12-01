import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { signUpStudioAdmin } from "@/lib/admin.functions";
import { ArrowRight, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { ArtSlot, Hills } from "@/components/twino/art";
import { TwinoLogo } from "@/components/twino/logo";
import { Photo } from "@/components/twino/shared";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in - Twino" },
      { name: "description", content: "Sign in to the Twino approval studio." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [bootstrapAllowed, setBootstrapAllowed] = useState(false);
  const createStudioAdmin = useServerFn(signUpStudioAdmin);

  function postLoginDest() {
    const saved =
      typeof window !== "undefined" ? sessionStorage.getItem("post_login_redirect") : null;
    if (saved) sessionStorage.removeItem("post_login_redirect");
    return saved && saved.startsWith("/admin") ? saved : "/admin";
  }

  useEffect(() => {
    // Auto-redirect if already signed in (getSession refreshes an expired token)
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session?.user) {
        // Check whether any superadmin exists yet (open signup if not)
        const { count } = await supabase
          .from("user_roles")
          .select("*", { count: "exact", head: true })
          .eq("role", "superadmin");
        setBootstrapAllowed((count ?? 0) === 0);
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role, company_id")
        .eq("user_id", data.session.user.id);
      const isAdmin = roles?.some((r) => r.role === "superadmin");
      if (isAdmin) navigate({ to: postLoginDest() });
      else {
        await supabase.auth.signOut();
      }
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        // Create the studio admin already-confirmed (no email step), then sign in.
        await createStudioAdmin({ data: { email, password } });
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Studio account created.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);
      const isAdmin = roles?.some((r) => r.role === "superadmin");
      if (isAdmin) navigate({ to: postLoginDest() });
      else {
        await supabase.auth.signOut();
        toast.error("This sign-in is for the studio only.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const isSetup = bootstrapAllowed && mode === "signup";

  return (
    <main className="twino grid min-h-screen grid-cols-1 bg-white text-ink lg:grid-cols-[1.1fr_1fr]">
      {/* LEFT - the clay scene, with a live approval card */}
      <aside className="relative h-56 overflow-hidden bg-[#FFD2C2] sm:h-72 lg:sticky lg:top-0 lg:h-screen">
        <ArtSlot
          name="login-scene"
          eager
          alt="Agency lead celebrating an approval at her laptop"
          className="absolute inset-0 object-[72%_30%] lg:object-[70%_40%]"
          fallback={<Hills className="absolute inset-0" />}
        />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-b from-transparent via-ink/35 to-ink/80"
        />
        <Link
          to="/"
          className="absolute left-5 top-5 z-10 inline-flex h-11 items-center rounded-[14px] bg-white/95 px-3.5 text-[22px] shadow-[0_1px_2px_rgba(34,34,34,0.08)] lg:left-10 lg:top-10"
          aria-label="Twino home"
        >
          <TwinoLogo />
        </Link>

        <StatusCard />

        <div className="absolute inset-x-0 bottom-0 hidden p-10 text-white lg:block xl:p-14">
          <h2 className="font-heading text-[3.25rem] font-bold leading-[0.98] tracking-[-0.045em] xl:text-[4rem]">
            Run every approval
            <br />
            from one place.
          </h2>
          <ul className="mt-6 space-y-2.5 text-[15px] text-white/90">
            {[
              "Spin up client review rooms in seconds",
              "Track approvals, comments and revisions live",
              "Previews for Instagram, TikTok, Facebook, LinkedIn and X",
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
            {isSetup ? "Studio setup" : "Studio sign-in"}
          </p>

          <h1 className="mt-4 font-heading text-[2.75rem] font-bold leading-none tracking-[-0.045em] text-ink sm:text-[3.25rem]">
            {mode === "signup" ? "Claim the studio." : "Welcome back."}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            {isSetup
              ? "The first account becomes the studio owner. You add clients from inside."
              : "Sign in to your review rooms and pick up where you left off."}
          </p>

          <form onSubmit={handleSubmit} className="mt-9 space-y-5">
            <div>
              <label htmlFor="auth-email" className="text-sm font-medium text-ink">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@agency.com"
                className="mt-1.5 h-12 w-full rounded-[12px] border border-mist bg-white px-4 text-base outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-slate hover:border-[#d9d8d3] focus:border-ink"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="text-sm font-medium text-ink">
                  Password
                </label>
                <span className="text-xs text-slate">8 characters or more</span>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPw ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 w-full rounded-[12px] border border-mist bg-white pl-4 pr-12 text-base outline-none transition-[border-color,box-shadow] duration-150 hover:border-[#d9d8d3] focus:border-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  aria-pressed={showPw}
                  className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] text-slate hover:bg-canvas hover:text-ink"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative mt-2 flex h-14 w-full items-stretch gap-1 transition-[gap] duration-300 hover:gap-0 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
            >
              <span
                aria-hidden
                className="grid w-14 shrink-0 place-items-center rounded-[16px] bg-ink text-white transition-[border-radius] duration-300 group-hover:rounded-r-[4px]"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" />
                )}
              </span>
              <span className="relative flex flex-1 items-center justify-center overflow-hidden rounded-[16px] bg-ink text-[16px] font-semibold text-white transition-[border-radius] duration-300 group-hover:rounded-l-[4px]">
                <span
                  aria-hidden
                  className="absolute inset-0 origin-left scale-x-0 bg-coral-strong transition-transform duration-[450ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100"
                />
                <span className="relative">
                  {loading ? "Signing in…" : mode === "signup" ? "Create the studio" : "Sign in"}
                </span>
              </span>
            </button>
          </form>

          {bootstrapAllowed && (
            <button
              type="button"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
              className="mt-6 inline-flex h-10 w-full items-center justify-center text-sm font-medium text-ink-2 underline decoration-mist decoration-2 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              {mode === "signup"
                ? "Have an account? Sign in"
                : "First time? Create the studio account"}
            </button>
          )}

          <p className="mt-10 border-t border-mist pt-6 text-sm text-slate">
            Clients don&rsquo;t sign in here. They open the review link you send them.
          </p>
        </div>
      </section>
    </main>
  );
}

/** A live approval card on the scene: Draft -> Review -> Approved, every few seconds. */
function StatusCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setI(2);
      return;
    }
    const id = window.setInterval(() => setI((n) => (n + 1) % 3), 2200);
    return () => clearInterval(id);
  }, []);
  const steps = ["Draft", "In review", "Approved"];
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
          <p className="truncate text-[14px] font-semibold">Winter campaign</p>
          <p className="text-[12px] text-slate">atelier.nacre · 4 posts</p>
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
