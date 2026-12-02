import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { hasFeature, toastError, UpgradeCard } from "@/components/admin/PlanGate";
import { clearWorkspace, refreshWorkspace, useWorkspace, type Organization } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/admin/workspace")({
  head: () => ({ meta: [{ title: "Workspace settings - Twino" }] }),
  component: WorkspaceSettings,
});

type Form = {
  name: string;
  phone: string;
  billing_name: string;
  billing_ice: string;
  billing_address: string;
  billing_email: string;
};

const HEX = /^#[0-9a-f]{6}$/i;

function WorkspaceSettings() {
  const ws = useWorkspace();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [color, setColor] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!ws || form) return;
    const o = ws.org;
    setForm({
      name: o.name,
      phone: o.phone ?? "",
      billing_name: o.billing_name ?? "",
      billing_ice: o.billing_ice ?? "",
      billing_address: o.billing_address ?? "",
      billing_email: o.billing_email ?? "",
    });
    setColor(o.brand_color ?? "");
  }, [ws, form]);

  if (!ws || !form) return <p className="p-10 text-sm text-slate">Loading…</p>;
  const org = ws.org;
  const canEdit = ws.isAdmin && org.status !== "locked";
  const twoStepOk = hasFeature(ws, "two_step");
  const whiteLabelOk = hasFeature(ws, "white_label");

  async function update(patch: Partial<Organization>, done?: string) {
    const { error } = await supabase.from("organizations").update(patch).eq("id", org.id);
    if (error) {
      toastError(error);
      return false;
    }
    await refreshWorkspace();
    if (done) toast.success(done);
    return true;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) return toast.error("The workspace needs a name.");
    setSaving(true);
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim() || null]),
    ) as Partial<Organization>;
    await update({ ...clean, name: form.name.trim() }, "Workspace saved.");
    setSaving(false);
  }

  async function uploadLogo(file: File) {
    if (!file.type.startsWith("image/")) return toast.error("Pick an image file.");
    if (file.size > 2 * 1024 * 1024) return toast.error("Keep the logo under 2 MB.");
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `orgs/${org.id}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { upsert: true });
    if (error) {
      setUploading(false);
      return toastError(error);
    }
    const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
    await update({ logo_url: url }, "Logo updated.");
    setUploading(false);
  }

  async function leave() {
    if (!window.confirm(`Leave ${org.name}? You'll lose access to its clients.`)) return;
    const { error } = await supabase.rpc("remove_member", { _user: ws!.userId });
    if (error) return toastError(error);
    clearWorkspace();
    navigate({ to: "/onboarding" });
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[860px] space-y-6 pt-7">
        <div>
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            Workspace settings
          </h1>
          <p className="mt-1 text-[14px] text-slate">
            {ws.isAdmin
              ? "Your agency's details, how posts get approved, and what clients see."
              : "Only owners and admins can change these settings."}
          </p>
        </div>

        <form
          onSubmit={save}
          className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-7"
        >
          <h2 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">Agency</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Workspace name">
              <input
                className={M_FIELD}
                value={form.name}
                onChange={set("name")}
                disabled={!canEdit}
                required
              />
            </Field>
            <Field label="Phone">
              <input
                className={M_FIELD}
                value={form.phone}
                onChange={set("phone")}
                disabled={!canEdit}
                inputMode="tel"
              />
            </Field>
          </div>

          <h2 className="mt-8 font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">
            Billing details
          </h2>
          <p className="mt-1 text-[13px] text-slate">Printed on your Twino invoices.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Company name">
              <input
                className={M_FIELD}
                value={form.billing_name}
                onChange={set("billing_name")}
                disabled={!canEdit}
                placeholder={form.name}
              />
            </Field>
            <Field label="ICE">
              <input
                className={M_FIELD}
                value={form.billing_ice}
                onChange={set("billing_ice")}
                disabled={!canEdit}
                inputMode="numeric"
              />
            </Field>
            <Field label="Billing email">
              <input
                className={M_FIELD}
                type="email"
                value={form.billing_email}
                onChange={set("billing_email")}
                disabled={!canEdit}
              />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <textarea
                className={cn(M_FIELD, "h-auto min-h-[84px] py-3")}
                value={form.billing_address}
                onChange={set("billing_address")}
                disabled={!canEdit}
              />
            </Field>
          </div>
          {canEdit && (
            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[14px] font-semibold text-white transition-colors hover:bg-coral-strong disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
              </button>
            </div>
          )}
        </form>

        <section className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-7">
          <h2 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">
            Approval flow
          </h2>
          {twoStepOk ? (
            <label className="mt-4 flex cursor-pointer items-start gap-4">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-[var(--color-ink,#222)]"
                checked={org.two_step}
                disabled={!canEdit}
                onChange={(e) =>
                  void update(
                    { two_step: e.target.checked },
                    e.target.checked ? "Two-step approval is on." : "Two-step approval is off.",
                  )
                }
              />
              <span>
                <span className="block text-[15px] font-semibold text-ink">Two-step approval</span>
                <span className="mt-0.5 block text-[14px] leading-relaxed text-ink-2">
                  A teammate approves each post before the client can see it. Posts waiting for your
                  team stay hidden from the review link.
                </span>
              </span>
            </label>
          ) : (
            <UpgradeCard
              className="mt-4"
              title="Two-step approval"
              body="Have a teammate check every post before the client sees it."
              plan="Studio"
            />
          )}
        </section>

        <section className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-7">
          <h2 className="font-heading text-[18px] font-bold tracking-[-0.02em] text-ink">
            Your brand on review links
          </h2>
          {whiteLabelOk ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="flex items-center gap-4">
                <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-[20px] border border-mist bg-canvas">
                  {org.logo_url ? (
                    <img
                      src={org.logo_url}
                      alt="Agency logo"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-slate" />
                  )}
                </span>
                {canEdit && (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-mist px-4 text-[14px] font-semibold text-ink hover:border-ink disabled:opacity-60"
                    >
                      {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                      {org.logo_url ? "Replace logo" : "Upload logo"}
                    </button>
                    {org.logo_url && (
                      <button
                        type="button"
                        onClick={() => void update({ logo_url: null }, "Logo removed.")}
                        className="inline-flex items-center gap-1.5 text-[13px] text-slate hover:text-coral-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) void uploadLogo(f);
                      }}
                    />
                  </div>
                )}
              </div>
              <div>
                <span className={M_LABEL}>Accent colour</span>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    type="color"
                    value={HEX.test(color) ? color : "#222222"}
                    disabled={!canEdit}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-[12px] border border-mist bg-white p-1"
                    aria-label="Accent colour"
                  />
                  <input
                    className={cn(M_FIELD, "max-w-[140px] font-mono")}
                    value={color}
                    placeholder="#222222"
                    disabled={!canEdit}
                    onChange={(e) => setColor(e.target.value)}
                  />
                  {canEdit && color !== (org.brand_color ?? "") && (
                    <button
                      type="button"
                      onClick={() => {
                        if (color && !HEX.test(color))
                          return toast.error("Use a colour like #1F6FEB.");
                        void update({ brand_color: color || null }, "Colour saved.");
                      }}
                      className="h-10 rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                    >
                      Save
                    </button>
                  )}
                </div>
                <p className="mt-2 text-[13px] text-slate">
                  Clients see your logo instead of Twino's on their review link.
                </p>
              </div>
            </div>
          ) : (
            <UpgradeCard
              className="mt-4"
              title="Your logo on review links"
              body="Clients see your agency's logo and colour instead of Twino's."
              plan="Agency"
            />
          )}
        </section>

        {ws.role !== "owner" && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-mist p-5 sm:p-7">
            <div>
              <p className="text-[15px] font-semibold text-ink">Leave this workspace</p>
              <p className="text-[13px] text-slate">You can be invited back later.</p>
            </div>
            <button
              type="button"
              onClick={leave}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-coral/40 px-4 text-[14px] font-semibold text-coral-text hover:bg-coral-soft"
            >
              <LogOut className="h-4 w-4" /> Leave workspace
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className={M_LABEL}>{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
