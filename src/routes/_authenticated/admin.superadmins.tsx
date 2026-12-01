import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, KeyRound, Mail, ShieldCheck, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconBox } from "@/components/admin/IconBox";
import { CountUp } from "@/components/admin/CountUp";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createSuperadmin } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/superadmins")({
  component: SuperadminsPage,
});

function SuperadminsPage() {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return navigate({ to: "/auth" });
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", u.user.id);
    if (!roles?.some((r) => r.role === "superadmin")) {
      await supabase.auth.signOut();
      return navigate({ to: "/auth" });
    }

    const { count: total } = await supabase
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "superadmin");
    setCount(total ?? 0);
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await createSuperadmin({ data: { email, password } });
      if (result.created) {
        toast.success(`Superadmin created: ${email}`);
      } else {
        toast.success(`Superadmin role added to existing user: ${email}`);
      }
      setEmail("");
      setPassword("");
      await load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div>
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            Admins
          </h1>
          <p className="mt-1 text-[14px] text-slate">
            People who can open the studio, manage every client and publish.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form
            onSubmit={handleSubmit}
            className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <IconBox icon={UserPlus} tone="coral" />
              <div className="leading-tight">
                <h2 className="font-display text-[1.5rem] text-ink">Add an admin</h2>
                <p className="text-[13px] text-slate">They sign in at /auth with these details.</p>
              </div>
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-ink-2">Email</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="off"
                    placeholder="name@agency.com"
                    className={cn(FIELD, "pl-10")}
                  />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-ink-2">Password</span>
                <span className="relative block">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={cn(FIELD, "pl-10 pr-12")}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate transition-colors hover:bg-canvas hover:text-ink"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
                <span className="mt-2 flex items-center gap-2" aria-hidden>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-canvas">
                    <span
                      className={cn(
                        "block h-full rounded-full transition-[width,background-color] duration-300",
                        password.length >= 12
                          ? "bg-success"
                          : password.length >= 8
                            ? "bg-pending"
                            : "bg-coral",
                      )}
                      style={{ width: `${Math.min(100, (password.length / 12) * 100)}%` }}
                    />
                  </span>
                  <span className="w-12 text-right text-[11px] text-slate">
                    {password.length === 0 ? "" : password.length < 8 ? "Short" : password.length < 12 ? "OK" : "Strong"}
                  </span>
                </span>
              </label>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button disabled={busy} className={pillClass("coral", "md")}>
                <span className="tw-pill-label relative whitespace-nowrap">
                  {busy ? "Adding…" : "Add admin"}
                </span>
                <PillKnob tone="coral" size="md" icon={ShieldCheck} busy={busy} />
              </button>
              <p className="max-w-sm text-[12px] leading-snug text-slate">
                If the email already has an account, it gets the admin role instead.
              </p>
            </div>
          </form>

          <aside className="relative overflow-hidden rounded-[24px] bg-ink p-6 text-white sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-coral-strong/30 blur-[60px]"
            />
            <IconBox icon={ShieldCheck} tone="ink" className="relative bg-white/10" />
            <p className="relative mt-6 font-display text-[3.5rem] leading-none tabular-nums">
              {loading ? "–" : <CountUp value={count} />}
            </p>
            <p className="relative mt-2 text-[14px] text-white/75">
              admin{count === 1 ? "" : "s"} with full studio access
            </p>
            <ul className="relative mt-6 space-y-2.5 text-[13px] text-white/85">
              {["Manage every client and post", "Connect social accounts", "Publish and schedule"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-white/10">
                      <Check className="h-3 w-3 text-coral" strokeWidth={3} />
                    </span>
                    {t}
                  </li>
                ),
              )}
            </ul>
          </aside>
        </div>
      </div>
    </main>
  );
}

const FIELD =
  "h-12 w-full rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 text-[14px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]";
