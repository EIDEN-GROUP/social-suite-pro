import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { safeStorageName, splitBySize, MAX_UPLOAD_MB } from "@/lib/utils";
import { IcCamera, IcEye, IcKey, IcMail, IcMember, IcTrash } from "@/components/admin/StudioIcons";
import artAgency from "@/assets/twino/art/ws-agency.webp";
import artApproval from "@/assets/twino/art/ws-approval.webp";
import artBilling from "@/assets/twino/art/ws-billing.webp";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: SettingsPage,
});

type Meta = { full_name?: string; job_title?: string; phone?: string; avatar_url?: string | null };

/** Tell the shell (top bar, sidebar, phone header) to reload the name and photo. */
export const PROFILE_EVENT = "tw-profile";

const FIELD =
  "h-12 w-full rounded-[14px] border border-black/[0.06] bg-white/80 px-3.5 text-[15px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]";
const LABEL = "mb-1.5 block text-[13px] font-medium text-ink-2";

function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");
  const [meta, setMeta] = useState<Meta>({});
  const [form, setForm] = useState<Meta>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (u) {
        setUid(u.id);
        setEmail(u.email ?? "");
        const m = (u.user_metadata ?? {}) as Meta;
        setMeta(m);
        setForm(m);
      }
      setLoading(false);
    });
  }, []);

  async function saveMeta(patch: Meta, label: string) {
    setBusy(label);
    const { data, error } = await supabase.auth.updateUser({ data: patch });
    setBusy(null);
    if (error) return toastError(error);
    const m = (data.user?.user_metadata ?? {}) as Meta;
    setMeta(m);
    setForm((f) => ({ ...f, ...patch }));
    window.dispatchEvent(new Event(PROFILE_EVENT));
    toast.success(label === "photo" ? "Photo updated" : "Profile saved");
  }

  async function upload(f: File) {
    if (!f.type.startsWith("image/")) return toast.error("Pick an image file");
    if (splitBySize([f]).tooBig.length) return toast.error(`The photo is over ${MAX_UPLOAD_MB} MB`);
    setBusy("photo");
    try {
      const path = `admins/${uid}/${Date.now()}-${safeStorageName(f.name)}`;
      const { error } = await supabase.storage.from("media").upload(path, f);
      if (error) throw error;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      await saveMeta({ avatar_url: url }, "photo");
    } catch (err) {
      toastError(err);
      setBusy(null);
    }
  }

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!newEmail.trim() || newEmail.trim() === email) return;
    setBusy("email");
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
    setBusy(null);
    if (error) return toastError(error);
    toast.success("Check both inboxes to confirm the new email");
    setNewEmail("");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return toast.error("Use at least 8 characters");
    if (pw !== pw2) return toast.error("The two passwords don't match");
    setBusy("pw");
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(null);
    if (error) return toastError(error);
    setPw("");
    setPw2("");
    toast.success("Password changed");
  }

  const name = meta.full_name || email.split("@")[0] || "Admin";
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const dirty =
    (form.full_name ?? "") !== (meta.full_name ?? "") ||
    (form.job_title ?? "") !== (meta.job_title ?? "") ||
    (form.phone ?? "") !== (meta.phone ?? "");

  if (loading)
    return (
      <main className="studio-page min-h-screen" aria-busy="true">
        <div className="studio-body mx-auto max-w-[1040px] space-y-4 pt-7">
          <div className="h-52 animate-pulse rounded-[28px] bg-canvas" />
          <div className="h-72 animate-pulse rounded-[28px] bg-canvas" />
        </div>
      </main>
    );

  const saving = busy === "profile";
  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[1040px] space-y-5 pt-7">
        {/* Identity hero */}
        <section className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-white sm:p-8">
          <img
            src={artAgency}
            alt=""
            aria-hidden
            onError={(e) => (e.currentTarget.style.display = "none")}
            className="pointer-events-none absolute -right-4 -top-3 hidden h-[190px] w-auto opacity-95 md:block"
          />
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-white/55">
            Profile settings
          </p>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative w-fit">
              <span className="grid h-28 w-28 place-items-center overflow-hidden rounded-full bg-coral font-display text-[34px] text-white ring-[6px] ring-white/10">
                {meta.avatar_url ? (
                  <img src={meta.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  initials
                )}
              </span>
              <button
                type="button"
                onClick={() => file.current?.click()}
                disabled={busy === "photo"}
                aria-label="Change photo"
                className="absolute -bottom-1 -right-1 grid h-11 w-11 place-items-center rounded-full bg-white text-ink ring-4 ring-ink transition-transform hover:scale-105 disabled:opacity-60"
              >
                {busy === "photo" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <IcCamera className="h-[22px] w-[22px]" />
                )}
              </button>
              <input
                ref={file}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload(f);
                  e.target.value = "";
                }}
              />
            </div>
            <div className="min-w-0 flex-1 md:pr-56">
              <h1 className="truncate font-display text-[2.2rem] leading-tight tracking-[-0.03em]">
                {name}
              </h1>
              <p className="mt-1 truncate text-[15px] text-white/70">
                {meta.job_title || "Admin"} · {email}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => file.current?.click()}
                  disabled={busy === "photo"}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-50"
                >
                  <IcCamera className="h-[18px] w-[18px]" />
                  {busy === "photo" ? "Uploading…" : "Upload photo"}
                </button>
                {meta.avatar_url && (
                  <button
                    type="button"
                    onClick={() => saveMeta({ avatar_url: null }, "photo")}
                    className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <IcTrash className="h-[18px] w-[18px]" /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Personal details */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void saveMeta(
              {
                full_name: form.full_name?.trim(),
                job_title: form.job_title?.trim(),
                phone: form.phone?.trim(),
              },
              "profile",
            );
          }}
        >
          <Card
            tone="#E4EEFB"
            icon={IcMember}
            title="Personal details"
            art={artApproval}
            sub="Your teammates and clients see this name and role on comments."
          >
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={LABEL}>Full name</span>
                <input
                  value={form.full_name ?? ""}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Your name"
                  autoComplete="name"
                  className={FIELD}
                />
              </label>
              <label className="block">
                <span className={LABEL}>Role</span>
                <input
                  value={form.job_title ?? ""}
                  onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                  placeholder="Social media manager"
                  className={FIELD}
                />
              </label>
              <label className="block">
                <span className={LABEL}>Phone</span>
                <input
                  value={form.phone ?? ""}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+212 6…"
                  type="tel"
                  autoComplete="tel"
                  className={FIELD}
                />
              </label>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {dirty && (
                <button
                  type="button"
                  onClick={() => setForm(meta)}
                  className="h-12 rounded-full bg-white/70 px-5 text-[14px] font-semibold text-ink hover:bg-white"
                >
                  Cancel
                </button>
              )}
              <SolidButton
                disabled={!dirty || saving}
                busy={saving}
                label={saving ? "Saving…" : "Save changes"}
              />
            </div>
          </Card>
        </form>

        <div className="grid items-start gap-5 lg:grid-cols-2">
          {/* Email */}
          <form onSubmit={changeEmail}>
            <Card
              tone="#FFF0C4"
              icon={IcMail}
              title="Sign-in email"
              art={artBilling}
              sub="We send a confirmation link to both addresses."
            >
              <p className="mt-4 inline-flex max-w-full items-center gap-2 truncate rounded-full bg-white/80 px-3 py-1.5 text-[13px] text-ink-2">
                Now <span className="truncate font-semibold text-ink">{email}</span>
              </p>
              <label className="mt-4 block">
                <span className={LABEL}>New email</span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="name@agency.com"
                  autoComplete="email"
                  className={FIELD}
                />
              </label>
              <div className="mt-5">
                <SolidButton
                  disabled={!newEmail.trim() || busy === "email"}
                  busy={busy === "email"}
                  label={busy === "email" ? "Sending…" : "Change email"}
                />
              </div>
            </Card>
          </form>

          {/* Password */}
          <form onSubmit={changePassword}>
            <Card
              tone="#D8F1E2"
              icon={IcKey}
              title="Password"
              sub="Use at least 8 characters, mixing letters and numbers."
            >
              <label className="mt-4 block">
                <span className={LABEL}>New password</span>
                <span className="relative block">
                  <input
                    type={show ? "text" : "password"}
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className={cn(FIELD, "pr-12")}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-ink hover:bg-canvas"
                  >
                    <IcEye off={show} className="h-5 w-5" />
                  </button>
                </span>
              </label>
              <label className="mt-3 block">
                <span className={LABEL}>Repeat it</span>
                <input
                  type={show ? "text" : "password"}
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  autoComplete="new-password"
                  className={FIELD}
                />
              </label>
              {pw && <Strength pw={pw} />}
              <div className="mt-5">
                <SolidButton
                  disabled={!pw || busy === "pw"}
                  busy={busy === "pw"}
                  label={busy === "pw" ? "Saving…" : "Change password"}
                />
              </div>
            </Card>
          </form>
        </div>
      </div>
    </main>
  );
}

function Card({
  tone,
  icon: Icon,
  title,
  sub,
  art,
  children,
}: {
  tone: string;
  icon: (p: { className?: string }) => React.ReactNode;
  title: string;
  sub: string;
  art?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="relative overflow-hidden rounded-[28px] p-5 sm:p-7"
      style={{ background: tone }}
    >
      {art && (
        <img
          src={art}
          alt=""
          aria-hidden
          onError={(e) => (e.currentTarget.style.display = "none")}
          className="pointer-events-none absolute -right-2 -top-2 hidden h-[92px] w-auto sm:block"
        />
      )}
      <div className="flex items-center gap-3 sm:pr-28">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-ink">
          <Icon className="h-[22px] w-[22px]" />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">
            {title}
          </h2>
          <p className="text-[13px] text-ink-2">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function SolidButton({
  disabled,
  busy,
  label,
}: {
  disabled: boolean;
  busy: boolean;
  label: string;
}) {
  return (
    <button
      disabled={disabled}
      className="tw-plan-cta tw-cta-solid tw-cta-auto disabled:pointer-events-none disabled:opacity-40"
      style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
    >
      <span>{label}</span>
      <span className="tw-plan-knob">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      </span>
    </button>
  );
}

/** Rough length/variety hint, no rules beyond the 8-character minimum. */
function Strength({ pw }: { pw: string }) {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^\w]/].filter((r) => r.test(pw)).length;
  const score = pw.length < 8 ? 1 : Math.min(4, kinds + (pw.length >= 12 ? 1 : 0));
  const [label, color] =
    score <= 1
      ? ["Too short", "var(--color-danger-ink)"]
      : score === 2
        ? ["Fair", "var(--color-pending-ink)"]
        : ["Strong", "var(--color-success-ink)"];
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="h-1.5 flex-1 rounded-full bg-white/80"
            style={i <= score ? { background: color } : undefined}
          />
        ))}
      </div>
      <span className="text-[12px] font-semibold" style={{ color }}>
        {label}
      </span>
    </div>
  );
}
