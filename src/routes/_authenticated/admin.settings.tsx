import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { Camera, Eye, EyeOff, KeyRound, Mail, Trash2, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { safeStorageName, splitBySize, MAX_UPLOAD_MB } from "@/lib/utils";
import { IconBox } from "@/components/admin/IconBox";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: SettingsPage,
});

type Meta = { full_name?: string; job_title?: string; phone?: string; avatar_url?: string | null };

/** Tell the shell (top bar, sidebar, phone header) to reload the name and photo. */
export const PROFILE_EVENT = "tw-profile";

const FIELD =
  "h-12 w-full rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 text-[15px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]";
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
        <div className="studio-body mx-auto space-y-4 pt-7">
          <div className="h-44 animate-pulse rounded-[24px] bg-canvas" />
          <div className="h-72 animate-pulse rounded-[24px] bg-canvas" />
        </div>
      </main>
    );

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[920px] space-y-5 pt-7">
        <div>
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            Profile settings
          </h1>
          <p className="mt-1 text-[14px] text-slate">
            How you appear in the studio, and how you sign in.
          </p>
        </div>

        {/* Photo + identity */}
        <section className="flex flex-col items-start gap-5 rounded-[24px] border border-[#ECEBE7] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="relative">
            <span className="grid h-24 w-24 place-items-center overflow-hidden rounded-full bg-coral-soft font-display text-[28px] font-bold text-coral-text ring-4 ring-white shadow-[var(--shadow-card)]">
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
              className="absolute -bottom-1 -right-1 grid h-10 w-10 place-items-center rounded-full bg-ink text-white ring-4 ring-white transition-transform hover:scale-105 disabled:opacity-60"
            >
              <Camera className={cn("h-4 w-4", busy === "photo" && "animate-pulse")} />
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
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[1.5rem] text-ink">{name}</p>
            <p className="text-[14px] text-slate">
              {meta.job_title || "Admin"} · {email}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => file.current?.click()}
                disabled={busy === "photo"}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50"
              >
                <Camera className="h-4 w-4" /> {busy === "photo" ? "Uploading…" : "Upload photo"}
              </button>
              {meta.avatar_url && (
                <button
                  type="button"
                  onClick={() => saveMeta({ avatar_url: null }, "photo")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-danger-ink transition-colors hover:bg-danger-soft"
                >
                  <Trash2 className="h-4 w-4" /> Remove
                </button>
              )}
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
          className="rounded-[24px] border border-[#ECEBE7] bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <IconBox icon={UserRound} size="sm" />
            <p className="text-[16px] font-semibold text-ink">Personal details</p>
          </div>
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
          <div className="mt-5 flex justify-end gap-2">
            {dirty && (
              <button
                type="button"
                onClick={() => setForm(meta)}
                className="h-12 rounded-full bg-[#F0EEEA] px-5 text-[14px] font-semibold text-ink hover:bg-mist"
              >
                Cancel
              </button>
            )}
            <button disabled={!dirty || busy === "profile"} className={pillClass("coral", "md")}>
              <span className="tw-pill-label relative whitespace-nowrap">
                {busy === "profile" ? "Saving…" : "Save changes"}
              </span>
              <PillKnob tone="coral" size="md" busy={busy === "profile"} />
            </button>
          </div>
        </form>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Email */}
          <form
            onSubmit={changeEmail}
            className="rounded-[24px] border border-[#ECEBE7] bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <IconBox icon={Mail} size="sm" />
              <p className="text-[16px] font-semibold text-ink">Sign-in email</p>
            </div>
            <p className="mt-3 text-[13px] text-slate">
              Now: <span className="font-medium text-ink">{email}</span>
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
            <p className="mt-2 text-[12px] text-slate">
              We send a confirmation link to both addresses.
            </p>
            <button
              disabled={!newEmail.trim() || busy === "email"}
              className="mt-4 h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-40"
            >
              {busy === "email" ? "Sending…" : "Change email"}
            </button>
          </form>

          {/* Password */}
          <form
            onSubmit={changePassword}
            className="rounded-[24px] border border-[#ECEBE7] bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <IconBox icon={KeyRound} size="sm" />
              <p className="text-[16px] font-semibold text-ink">Password</p>
            </div>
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
                  className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate hover:bg-canvas hover:text-ink"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
            <button
              disabled={!pw || busy === "pw"}
              className="mt-4 h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-40"
            >
              {busy === "pw" ? "Saving…" : "Change password"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
