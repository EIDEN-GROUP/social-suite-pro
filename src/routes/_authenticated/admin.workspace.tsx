import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { hasFeature, toastError, UpgradeCard } from "@/components/admin/PlanGate";
import artAgency from "@/assets/twino/art/ws-agency.webp";
import artBilling from "@/assets/twino/art/ws-billing.webp";
import artApproval from "@/assets/twino/art/ws-approval.webp";
import artBrand from "@/assets/twino/art/ws-brand.webp";
import { clearWorkspace, refreshWorkspace, useWorkspace, type Organization } from "@/lib/workspace";
import { useL } from "@/lib/i18n";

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
  const L = useL();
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

  if (!ws || !form)
    return <p className="p-10 text-sm text-slate">{L("Loading…", "Chargement…")}</p>;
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
    if (!form.name.trim())
      return toast.error(L("The workspace needs a name.", "Donnez un nom à l’espace de travail."));
    setSaving(true);
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim() || null]),
    ) as Partial<Organization>;
    await update(
      { ...clean, name: form.name.trim() },
      L("Workspace saved.", "Espace de travail enregistré."),
    );
    setSaving(false);
  }

  async function uploadLogo(file: File) {
    if (!file.type.startsWith("image/"))
      return toast.error(L("Pick an image file.", "Choisissez une image."));
    if (file.size > 2 * 1024 * 1024)
      return toast.error(L("Keep the logo under 2 MB.", "Le logo doit faire moins de 2 Mo."));
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `orgs/${org.id}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { upsert: true });
    if (error) {
      setUploading(false);
      return toastError(error);
    }
    const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
    await update({ logo_url: url }, L("Logo updated.", "Logo mis à jour."));
    setUploading(false);
  }

  async function leave() {
    if (
      !window.confirm(
        L(
          `Leave ${org.name}? You'll lose access to its clients.`,
          `Quitter ${org.name} ? Vous perdrez l’accès à ses clients.`,
        ),
      )
    )
      return;
    const { error } = await supabase.rpc("remove_member", { _user: ws!.userId });
    if (error) return toastError(error);
    clearWorkspace();
    navigate({ to: "/onboarding" });
  }

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const u = ws.usage;
  const roomLimit = u.room_limit;
  const roomPct = roomLimit ? Math.min(100, Math.round((u.rooms_used / roomLimit) * 100)) : 100;
  const accent = HEX.test(color)
    ? color
    : HEX.test(org.brand_color ?? "")
      ? org.brand_color!
      : "#232322";
  const roleLabel =
    ws.role === "owner"
      ? L("Owner", "Propriétaire")
      : ws.role === "member"
        ? L("Member", "Membre")
        : "Admin";

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[1040px] space-y-5 pt-7">
        {/* identity */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#232322] p-6 text-white sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-center gap-5">
              <span
                className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[22px] font-display text-[30px] font-semibold"
                style={{
                  background: org.logo_url ? "#fff" : accent === "#232322" ? "#FF5A36" : accent,
                }}
              >
                {org.logo_url ? (
                  <img src={org.logo_url} alt="" className="h-full w-full object-contain p-2" />
                ) : (
                  org.name.slice(0, 1).toUpperCase()
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] text-white/55">
                  {L("Workspace settings", "Paramètres de l’espace de travail")}
                </p>
                <h1 className="truncate font-display text-[2.2rem] leading-tight tracking-[-0.035em] sm:text-[2.6rem]">
                  {org.name}
                </h1>
                <p className="mt-1 text-[14px] text-white/70">
                  {roleLabel}
                  {!org.internal && (
                    <> · {L(`${ws.plan.name} plan`, `Abonnement ${ws.plan.name}`)}</>
                  )}
                  {!ws.isAdmin &&
                    L(
                      " · only owners and admins can change these",
                      " · seuls les propriétaires et les admins peuvent les modifier",
                    )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 lg:w-[460px]">
              <Stat tone="#E4EEFB" label={L("Client rooms", "Espaces clients")}>
                {u.rooms_used}
                <span className="text-[15px] text-ink/45"> / {roomLimit ?? "∞"}</span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <span
                    className="block h-full rounded-full bg-[#2F64B8] transition-[width] duration-700"
                    style={{ width: `${roomLimit ? roomPct : 100}%` }}
                  />
                </span>
              </Stat>
              <Stat tone="#FFF0C4" label={L("Team", "Équipe")}>
                {u.members}
                {u.pending_invites > 0 && (
                  <span className="text-[13px] text-ink/50">
                    {L(
                      ` +${u.pending_invites} invited`,
                      ` +${u.pending_invites} ${u.pending_invites === 1 ? "invité" : "invités"}`,
                    )}
                  </span>
                )}
              </Stat>
              <Stat tone="#D8F1E2" label={L("Posts this month", "Publications ce mois-ci")}>
                {u.posts_this_month}
              </Stat>
            </div>
          </div>
        </section>

        {/* agency + billing */}
        <form onSubmit={save} className="grid items-start gap-5 md:grid-cols-[1fr_1.4fr]">
          <Card
            tone="#E4EEFB"
            dot="#2F64B8"
            title={L("Agency", "Agence")}
            sub={L(
              "How your team and Twino know you.",
              "Comment votre équipe et Twino vous identifient.",
            )}
            art={artAgency}
          >
            <div className="grid gap-4">
              <Field label={L("Workspace name", "Nom de l’espace de travail")}>
                <input
                  className={M_FIELD_TINT}
                  value={form.name}
                  onChange={set("name")}
                  disabled={!canEdit}
                  required
                />
              </Field>
              <Field label={L("Phone", "Téléphone")}>
                <input
                  className={M_FIELD_TINT}
                  value={form.phone}
                  onChange={set("phone")}
                  disabled={!canEdit}
                  inputMode="tel"
                />
              </Field>
            </div>
          </Card>

          <Card
            tone="#FFF0C4"
            dot="var(--color-pending-ink)"
            title={L("Billing details", "Coordonnées de facturation")}
            sub={L("Printed on your Twino invoices.", "Imprimées sur vos factures Twino.")}
            art={artBilling}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={L("Company name", "Raison sociale")}>
                <input
                  className={M_FIELD_TINT}
                  value={form.billing_name}
                  onChange={set("billing_name")}
                  disabled={!canEdit}
                  placeholder={form.name}
                />
              </Field>
              <Field label="ICE">
                <input
                  className={M_FIELD_TINT}
                  value={form.billing_ice}
                  onChange={set("billing_ice")}
                  disabled={!canEdit}
                  inputMode="numeric"
                />
              </Field>
              <Field label={L("Billing email", "E-mail de facturation")} className="sm:col-span-2">
                <input
                  className={M_FIELD_TINT}
                  type="email"
                  value={form.billing_email}
                  onChange={set("billing_email")}
                  disabled={!canEdit}
                />
              </Field>
              <Field label={L("Address", "Adresse")} className="sm:col-span-2">
                <textarea
                  className={cn(M_FIELD_TINT, "h-auto min-h-[76px] py-3")}
                  value={form.billing_address}
                  onChange={set("billing_address")}
                  disabled={!canEdit}
                />
              </Field>
            </div>
          </Card>

          {canEdit && (
            <div className="flex justify-end md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="tw-plan-cta tw-cta-solid tw-cta-auto"
                style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
              >
                <span>{L("Save changes", "Enregistrer")}</span>
                <span className="tw-plan-knob" aria-hidden>
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  )}
                </span>
              </button>
            </div>
          )}
        </form>

        <div className="grid gap-5 md:grid-cols-[1fr_1.25fr]">
          {/* approval flow */}
          <Card
            tone="#D8F1E2"
            dot="var(--color-success-ink)"
            title={L("Approval flow", "Circuit de validation")}
            sub={L(
              "Who sees a post before it goes live.",
              "Qui voit une publication avant sa mise en ligne.",
            )}
            art={artApproval}
          >
            {twoStepOk ? (
              <>
                <ol className="flex items-center gap-1.5 text-[12.5px] font-medium">
                  <FlowStep n={1} on label={L("You prepare", "Vous préparez")} />
                  <FlowLine on={org.two_step} />
                  <FlowStep
                    n={2}
                    on={org.two_step}
                    label={L("Teammate checks", "L’équipe relit")}
                  />
                  <FlowLine on />
                  <FlowStep n={3} on label={L("Client approves", "Le client valide")} />
                </ol>
                <div className="mt-6 flex items-start justify-between gap-4 rounded-[18px] bg-white/70 p-4">
                  <span>
                    <span className="block text-[15px] font-semibold text-ink">
                      {L("Two-step approval", "Validation en deux étapes")}
                    </span>
                    <span className="mt-0.5 block text-[13.5px] leading-relaxed text-ink-2">
                      {L(
                        "Posts waiting for your team stay hidden from the review link.",
                        "Les publications en attente de votre équipe restent masquées sur le lien de validation.",
                      )}
                    </span>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={org.two_step}
                    aria-label={L("Two-step approval", "Validation en deux étapes")}
                    disabled={!canEdit}
                    onClick={() =>
                      void update(
                        { two_step: !org.two_step },
                        !org.two_step
                          ? L("Two-step approval is on.", "Validation en deux étapes activée.")
                          : L("Two-step approval is off.", "Validation en deux étapes désactivée."),
                      )
                    }
                    className={cn(
                      "relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50",
                      org.two_step ? "bg-success-ink" : "bg-ink/20",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300",
                        org.two_step && "translate-x-5",
                      )}
                    />
                  </button>
                </div>
              </>
            ) : (
              <UpgradeCard
                title={L("Two-step approval", "Validation en deux étapes")}
                body={L(
                  "Have a teammate check every post before the client sees it.",
                  "Faites relire chaque publication par un membre de l’équipe avant le client.",
                )}
                plan="Studio"
              />
            )}
          </Card>

          {/* brand */}
          <Card
            tone="#FFF0EB"
            dot="var(--color-coral-strong)"
            title={L("Your brand on review links", "Votre marque sur les liens de validation")}
            sub={L(
              "Clients see your logo and colour instead of Twino's.",
              "Vos clients voient votre logo et votre couleur à la place de ceux de Twino.",
            )}
            art={artBrand}
          >
            {whiteLabelOk ? (
              <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-[18px] bg-white">
                      {org.logo_url ? (
                        <img
                          src={org.logo_url}
                          alt={L("Agency logo", "Logo de l’agence")}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <ImagePlus className="h-6 w-6 text-slate" />
                      )}
                    </span>
                    {canEdit && (
                      <div className="flex flex-col items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          disabled={uploading}
                          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-ink shadow-[0_1px_3px_rgba(34,34,34,0.1)] hover:bg-ink hover:text-white disabled:opacity-60"
                        >
                          {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                          {org.logo_url
                            ? L("Replace logo", "Remplacer le logo")
                            : L("Upload logo", "Importer un logo")}
                        </button>
                        {org.logo_url && (
                          <button
                            type="button"
                            onClick={() =>
                              void update({ logo_url: null }, L("Logo removed.", "Logo supprimé."))
                            }
                            className="inline-flex items-center gap-1.5 px-1 text-[13px] text-ink-2 hover:text-coral-text"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> {L("Remove", "Supprimer")}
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
                    <span className={M_LABEL}>{L("Accent colour", "Couleur d’accent")}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={HEX.test(color) ? color : "#222222"}
                        disabled={!canEdit}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-11 w-12 shrink-0 cursor-pointer rounded-[12px] border-0 bg-white p-1"
                        aria-label={L("Accent colour", "Couleur d’accent")}
                      />
                      <input
                        className={cn(M_FIELD_TINT, "max-w-[120px] font-mono")}
                        value={color}
                        placeholder="#222222"
                        disabled={!canEdit}
                        onChange={(e) => setColor(e.target.value)}
                        aria-label={L("Accent colour hex", "Code hexadécimal de la couleur")}
                      />
                      {canEdit && color !== (org.brand_color ?? "") && (
                        <button
                          type="button"
                          onClick={() => {
                            if (color && !HEX.test(color))
                              return toast.error(
                                L(
                                  "Use a colour like #1F6FEB.",
                                  "Utilisez une couleur comme #1F6FEB.",
                                ),
                              );
                            void update(
                              { brand_color: color || null },
                              L("Colour saved.", "Couleur enregistrée."),
                            );
                          }}
                          className="h-10 rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                        >
                          {L("Save", "Enregistrer")}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* live preview of the client's review link header */}
                <figure className="overflow-hidden rounded-[18px] bg-white shadow-[0_10px_30px_-16px_rgba(34,34,34,0.35)]">
                  <div className="h-1.5" style={{ background: accent }} />
                  <div className="p-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="grid h-7 w-7 place-items-center overflow-hidden rounded-[8px] text-[12px] font-bold text-white"
                        style={{ background: org.logo_url ? "#fff" : accent }}
                      >
                        {org.logo_url ? (
                          <img src={org.logo_url} alt="" className="h-full w-full object-contain" />
                        ) : (
                          org.name.slice(0, 1).toUpperCase()
                        )}
                      </span>
                      <span className="truncate text-[12px] font-semibold text-ink">
                        {org.name}
                      </span>
                    </div>
                    <div className="mt-3 h-16 rounded-[10px] bg-canvas" />
                    <div className="mt-2 h-2 w-4/5 rounded-full bg-mist" />
                    <div className="mt-1.5 h-2 w-3/5 rounded-full bg-mist" />
                    <span
                      className="mt-3 flex h-8 items-center justify-center rounded-full text-[12px] font-semibold text-white"
                      style={{ background: accent }}
                    >
                      {L("Approve", "Valider")}
                    </span>
                  </div>
                  <figcaption className="border-t border-mist px-3.5 py-2 text-[11px] text-slate">
                    {L("Preview of a review link", "Aperçu d’un lien de validation")}
                  </figcaption>
                </figure>
              </div>
            ) : (
              <UpgradeCard
                title={L("Your logo on review links", "Votre logo sur les liens de validation")}
                body={L(
                  "Clients see your agency's logo and colour instead of Twino's.",
                  "Vos clients voient le logo et la couleur de votre agence à la place de ceux de Twino.",
                )}
                plan="Agency"
              />
            )}
          </Card>
        </div>

        {ws.role !== "owner" && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-mist p-5 sm:p-7">
            <div>
              <p className="text-[15px] font-semibold text-ink">
                {L("Leave this workspace", "Quitter cet espace de travail")}
              </p>
              <p className="text-[13px] text-slate">
                {L("You can be invited back later.", "Vous pourrez être réinvité plus tard.")}
              </p>
            </div>
            <button
              type="button"
              onClick={leave}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-coral/40 px-4 text-[14px] font-semibold text-coral-text hover:bg-coral-soft"
            >
              <LogOut className="h-4 w-4" /> {L("Leave workspace", "Quitter l’espace")}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

const M_FIELD_TINT = cn(M_FIELD, "h-11 border-transparent bg-white/80");

function Card({
  tone,
  dot,
  title,
  sub,
  art,
  children,
}: {
  tone: string;
  dot: string;
  title: string;
  sub: string;
  art?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="relative overflow-hidden rounded-[26px] p-5 sm:p-7"
      style={{ background: tone }}
    >
      {art && (
        <img
          src={art}
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-4 top-3 h-[92px] w-auto sm:right-6"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
      <div className={cn("relative mb-5 flex min-h-[76px] items-start gap-3", art && "pr-[130px]")}>
        <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dot }} />
        <div>
          <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">{title}</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-2">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Stat({
  tone,
  label,
  children,
}: {
  tone: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[18px] p-3.5 text-ink" style={{ background: tone }}>
      <p className="text-[12px] text-ink/60">{label}</p>
      <p className="mt-1 font-display text-[26px] leading-none tracking-[-0.03em] tabular-nums">
        {children}
      </p>
    </div>
  );
}

function FlowStep({ n, on, label }: { n: number; on: boolean; label: string }) {
  return (
    <li
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center transition-opacity duration-300",
        !on && "opacity-35",
      )}
    >
      <span
        className={cn(
          "grid h-10 w-10 place-items-center rounded-full text-[14px] font-semibold transition-colors duration-300",
          on ? "bg-success-ink text-white" : "border-2 border-dashed border-ink/30 text-ink/50",
        )}
      >
        {n}
      </span>
      <span className="leading-tight text-ink">{label}</span>
    </li>
  );
}

function FlowLine({ on }: { on: boolean }) {
  return (
    <li
      aria-hidden
      className={cn(
        "mb-6 h-0.5 w-6 shrink-0 rounded-full transition-colors duration-300 sm:w-10",
        on ? "bg-success-ink" : "bg-ink/15",
      )}
    />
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
