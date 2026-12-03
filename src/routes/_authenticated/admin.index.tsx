import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { IcWorkspace } from "@/components/admin/StudioIcons";
import { type CompanyStats } from "@/components/admin/StudioOverview";
import { StudioDashboard } from "@/components/admin/StudioDashboard";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { Plus } from "lucide-react";
import { Building2 } from "lucide-react";
import { EmptyState } from "@/components/admin/IconBox";
import { Modal, M_FIELD, M_LABEL, M_SOFT } from "@/components/admin/Modal";
import { cn } from "@/lib/utils";
import { refreshWorkspace, useWorkspace } from "@/lib/workspace";
import { toastError, UsageMeter } from "@/components/admin/PlanGate";

/** A random room password the agency can read out to the client (no 0/O/1/l). */
function newRoomPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const s = Array.from(bytes, (b) => abc[b % abc.length]).join("");
  return `${s.slice(0, 5)}-${s.slice(5)}`;
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CalendarDays, ExternalLink, LayoutGrid, List, Search, BarChart3, X } from "lucide-react";
import type { Company, ApprovalStatus } from "@/lib/types";
import { postedAgo } from "@/lib/posted";
import { formatDistanceToNow } from "date-fns";
import { fr as frLocale } from "date-fns/locale";
import { useL, useLocale, type Locale } from "@/lib/i18n";

/** postedAgo in the reader's language ("il y a 2 heures"). */
function agoIn(iso: string, locale: Locale) {
  if (locale !== "fr") return postedAgo(iso);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, { addSuffix: true, locale: frLocale });
}

export const Route = createFileRoute("/_authenticated/admin/")({
  component: () => <AdminHome view="dashboard" />,
});

/** Dashboard (/admin) and Clients (/admin/clients) share data and the New company dialog. */
export function AdminHome({ view }: { view: "dashboard" | "clients" }) {
  const L = useL();
  const locale = useLocale();
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    slug: "",
    name: "",
    accent_color: "#0d0d0d",
    client_password: "",
  });
  const ws = useWorkspace();
  const roomsFull =
    !!ws && ws.usage.room_limit != null && ws.usage.rooms_used >= ws.usage.room_limit;
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<Record<string, CompanyStats>>({});
  const [query, setQuery] = useState("");
  const [me, setMe] = useState("there");
  const [layout, setLayout] = useState<"grid" | "list">(() => {
    try {
      return localStorage.getItem("smim-companies-layout") === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });

  function changeLayout(next: "grid" | "list") {
    setLayout(next);
    try {
      localStorage.setItem("smim-companies-layout", next);
    } catch {
      /* ignore - preference just won't persist */
    }
  }

  async function loadStats() {
    const rows: { company_id: string; status: ApprovalStatus; posted_at: string | null }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase
        .from("posts")
        .select("company_id, status, posted_at")
        .range(from, from + 999);
      if (!data) break;
      rows.push(...(data as typeof rows));
      if (data.length < 1000) break;
    }
    const next: Record<string, CompanyStats> = {};
    for (const r of rows) {
      const st = (next[r.company_id] ??= {
        pending: 0,
        approved: 0,
        rejected: 0,
        posted: 0,
        lastPosted: null,
      });
      st[r.status] += 1;
      if (r.posted_at && (!st.lastPosted || r.posted_at > st.lastPosted))
        st.lastPosted = r.posted_at;
    }
    setStats(next);
  }

  async function load() {
    setLoading(true);
    // Verify admin
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return navigate({ to: "/auth" });
    const handle = (u.user.email ?? "").split("@")[0] ?? "";
    if (handle) setMe(handle.charAt(0).toUpperCase() + handle.slice(1).replace(/[._-].*/, ""));
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toastError(error, locale);
    setCompanies((data ?? []) as Company[]);
    setLoading(false);
    void loadStats();
  }
  useEffect(() => {
    void load();
    // "New client" in the sidebar links here with ?new=1
    if (new URLSearchParams(window.location.search).get("new") === "1") openNew();
  }, []);

  function openNew() {
    setForm((f) => ({ ...f, client_password: f.client_password || newRoomPassword() }));
    setShowNew(true);
  }

  async function setArchived(c: Company, archived: boolean) {
    const { error } = await supabase
      .from("companies")
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq("id", c.id);
    if (error) return toastError(error, locale);
    toast.success(
      archived
        ? L(
            `${c.name} archived. Its room is free again.`,
            `${c.name} archivé. Son espace client est de nouveau libre.`,
          )
        : L(`${c.name} restored.`, `${c.name} restauré.`),
    );
    await refreshWorkspace();
    await load();
  }

  async function createCompany(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const slug = form.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-");
      const { error } = await supabase
        .from("companies")
        .insert({
          slug,
          name: form.name,
          accent_color: form.accent_color,
          client_password: form.client_password || newRoomPassword(),
        })
        .select()
        .single();
      if (error) throw error;
      toast.success(L("Client created", "Client créé"));
      setShowNew(false);
      setForm({ slug: "", name: "", accent_color: "#0d0d0d", client_password: "" });
      await refreshWorkspace();
      await load();
    } catch (err) {
      const e = err as { code?: string; message?: string };
      if (e.code === "23505")
        toast.error(
          L(
            "That review link is taken. Pick another one.",
            "Ce lien de validation est déjà pris. Choisissez-en un autre.",
          ),
        );
      else toastError(err, locale);
    } finally {
      setBusy(false);
    }
  }

  const active = companies.filter((c) => !c.archived_at);
  // Rooms beyond the plan (after a downgrade) are paused: the oldest stay open.
  const pausedIds = new Set(
    ws && ws.usage.room_limit != null
      ? [...active]
          .sort((a, b) =>
            ((a as Company & { created_at?: string }).created_at ?? "").localeCompare(
              (b as Company & { created_at?: string }).created_at ?? "",
            ),
          )
          .slice(ws.usage.room_limit)
          .map((c) => c.id)
      : [],
  );
  const archived = companies.filter((c) => c.archived_at);
  const visible = active.filter((c) => {
    const q = query.trim().toLowerCase();
    return !q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
  });

  return (
    <main className="min-h-full">
      <div className="mx-auto grid max-w-[1480px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="min-w-0">
          {view === "dashboard" && <StudioDashboard companies={active} onNew={openNew} />}
          {view === "clients" && (
            <>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-[2rem] leading-tight">
                    {L("Clients", "Clients")}
                  </h1>
                  <p className="mt-1 text-sm text-slate">
                    {L(
                      `${active.length} active ${active.length === 1 ? "client" : "clients"}`,
                      active.length === 1
                        ? `${active.length} client actif`
                        : `${active.length} clients actifs`,
                    )}
                    {ws?.usage.room_limit != null &&
                      L(
                        ` · ${ws.usage.room_limit} rooms on your plan`,
                        ` · ${ws.usage.room_limit} ${ws.usage.room_limit === 1 ? "espace client inclus" : "espaces clients inclus"} dans votre abonnement`,
                      )}
                  </p>
                </div>
                <button
                  onClick={openNew}
                  className={pillClass("ink", "md", "shrink-0")}
                  disabled={!ws?.isAdmin}
                  title={
                    ws?.isAdmin
                      ? undefined
                      : L(
                          "Only owners and admins add clients",
                          "Seuls les propriétaires et les admins peuvent ajouter des clients",
                        )
                  }
                >
                  <span className="tw-pill-label relative whitespace-nowrap">
                    {L("New client", "Nouveau client")}
                  </span>
                  <PillKnob tone="ink" size="md" icon={Plus} />
                </button>
              </div>

              {loading ? (
                <p className="mt-10 text-sm text-muted-foreground">
                  {L("Loading…", "Chargement…")}
                </p>
              ) : companies.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title={L("No companies yet.", "Aucun client pour l’instant.")}
                  className="mt-12"
                >
                  {L(
                    "Create your first client workspace to start uploading content.",
                    "Créez l’espace de votre premier client pour commencer à importer du contenu.",
                  )}
                </EmptyState>
              ) : (
                <>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <label className="relative min-w-0 flex-1 sm:max-w-sm">
                      <span className="sr-only">{L("Search clients", "Rechercher un client")}</span>
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={L("Search clients", "Rechercher un client")}
                        className="tw-bare h-12 w-full rounded-full border border-[#E4E2DD] bg-white pl-11 pr-10 text-[15px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-slate focus:border-ink focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery("")}
                          aria-label={L("Clear search", "Effacer la recherche")}
                          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-slate hover:bg-canvas hover:text-ink"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </label>
                    <span className="ml-auto rounded-full bg-canvas px-3 py-1.5 text-[13px] tabular-nums text-ink-2">
                      {L(
                        `${visible.length} of ${companies.length}`,
                        `${visible.length} sur ${companies.length}`,
                      )}
                    </span>
                    <div
                      role="group"
                      aria-label={L("Layout", "Affichage")}
                      className="inline-flex rounded-full bg-[#EDEBE6] p-1"
                    >
                      {(
                        [
                          ["grid", LayoutGrid, L("Card view", "Vue en cartes")],
                          ["list", List, L("List view", "Vue en liste")],
                        ] as const
                      ).map(([id, Icon, label]) => (
                        <button
                          key={id}
                          aria-label={label}
                          aria-pressed={layout === id}
                          title={label}
                          onClick={() => changeLayout(id)}
                          className={cn(
                            "grid h-10 w-10 place-items-center rounded-full transition-[background-color,color,box-shadow]",
                            layout === id
                              ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                              : "text-ink-2 hover:text-ink",
                          )}
                        >
                          <Icon className="h-[18px] w-[18px]" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {visible.length === 0 ? (
                    <p className="mt-10 py-10 text-center text-sm text-muted-foreground">
                      {L(
                        <>No client matches &ldquo;{query}&rdquo;.</>,
                        <>Aucun client ne correspond à « {query} ».</>,
                      )}
                    </p>
                  ) : (
                    <ul
                      className={
                        layout === "grid"
                          ? "tw-stagger-kids mt-6 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3"
                          : "mt-6 space-y-3"
                      }
                    >
                      {visible.map((c) => (
                        <CompanyCard
                          key={c.id}
                          company={c}
                          stats={stats[c.id]}
                          layout={layout}
                          paused={pausedIds.has(c.id)}
                        />
                      ))}
                    </ul>
                  )}

                  {ws && !ws.org.internal && (
                    <div className="mt-10 grid gap-4 rounded-[22px] border border-mist bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                      <UsageMeter
                        label={L(
                          "Client rooms on your plan",
                          "Espaces clients de votre abonnement",
                        )}
                        used={active.length}
                        limit={ws.usage.room_limit}
                        hint={
                          pausedIds.size
                            ? L(
                                `${pausedIds.size} room${pausedIds.size === 1 ? " is" : "s are"} paused: archive a client or upgrade to reopen ${pausedIds.size === 1 ? "it" : "them"}.`,
                                pausedIds.size === 1
                                  ? "1 espace client est en pause : archivez un client ou changez d’abonnement pour le rouvrir."
                                  : `${pausedIds.size} espaces clients sont en pause : archivez un client ou changez d’abonnement pour les rouvrir.`,
                              )
                            : roomsFull
                              ? L(
                                  "Your plan is full. Archive a client you no longer work with, or add a room.",
                                  "Votre abonnement est complet. Archivez un client avec qui vous ne travaillez plus, ou ajoutez un espace client.",
                                )
                              : undefined
                        }
                      />
                      <Link
                        to="/admin/billing"
                        className="inline-flex h-11 items-center justify-center rounded-full border border-mist px-5 text-[14px] font-semibold text-ink transition-colors hover:border-ink"
                      >
                        {L("Plan and rooms", "Abonnement et espaces")}
                      </Link>
                    </div>
                  )}

                  {archived.length > 0 && (
                    <section className="mt-10">
                      <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-slate">
                        {L("Archived", "Archivés")} · {archived.length}
                      </h2>
                      <ul className="mt-3 divide-y divide-mist overflow-hidden rounded-[18px] border border-mist bg-white">
                        {archived.map((c) => (
                          <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                            <CompanyLogo company={c} size={36} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14px] font-semibold text-ink">
                                {c.name}
                              </p>
                              <p className="truncate font-mono text-[12px] text-slate">
                                /c/{c.slug} · {L("link closed", "lien fermé")}
                              </p>
                            </div>
                            {ws?.isAdmin && (
                              <button
                                onClick={() => void setArchived(c, false)}
                                className="h-9 rounded-full border border-mist px-4 text-[13px] font-semibold text-ink hover:border-ink"
                              >
                                {L("Restore", "Restaurer")}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {showNew && (
        <Modal
          onClose={() => setShowNew(false)}
          locked={busy}
          size="sm"
          icon={IcWorkspace}
          eyebrow={L("New client", "Nouveau client")}
          title={L("Create a workspace", "Créer un espace")}
          footer={
            <>
              <button type="button" onClick={() => setShowNew(false)} className={M_SOFT}>
                {L("Cancel", "Annuler")}
              </button>
              <button
                type="submit"
                form="new-client"
                disabled={busy}
                className={pillClass("coral", "md", "flex-1")}
              >
                <span className="tw-pill-label relative whitespace-nowrap">
                  {busy ? L("Creating…", "Création…") : L("Create workspace", "Créer l’espace")}
                </span>
                <PillKnob tone="coral" size="md" icon={Plus} busy={busy} />
              </button>
            </>
          }
        >
          <form id="new-client" onSubmit={createCompany} className="space-y-4">
            <label className="block">
              <span className={M_LABEL}>{L("Brand name", "Nom de la marque")}</span>
              <input
                required
                autoFocus
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  const auto = form.slug === slugify(form.name);
                  setForm({ ...form, name, slug: auto ? slugify(name) : form.slug });
                }}
                placeholder="Atelier Nacre"
                className={cn(M_FIELD, "h-12")}
              />
            </label>
            <label className="block">
              <span className={M_LABEL}>{L("Review link", "Lien de validation")}</span>
              <span className="flex h-12 items-center rounded-[14px] border border-mist bg-[#FAFAF8] pl-3.5 transition-[border-color,box-shadow] focus-within:border-ink focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]">
                <span className="font-mono text-[13px] text-slate">/c/</span>
                <input
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="atelier-nacre"
                  className="tw-bare h-full min-w-0 flex-1 bg-transparent pr-3.5 font-mono text-[14px] text-ink outline-none placeholder:text-slate"
                />
              </span>
            </label>
            <div className="flex items-center justify-between rounded-[14px] bg-canvas px-3.5 py-2.5">
              <span className="text-[13px] font-medium text-ink-2">
                {L("Accent colour", "Couleur d’accent")}
              </span>
              <label className="relative h-8 w-14 cursor-pointer overflow-hidden rounded-full ring-1 ring-mist">
                <span className="sr-only">{L("Accent colour", "Couleur d’accent")}</span>
                <input
                  type="color"
                  value={form.accent_color}
                  onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                  className="absolute -inset-2 h-12 w-20 cursor-pointer"
                />
              </label>
            </div>
            <label className="block">
              <span className={M_LABEL}>{L("Client password", "Mot de passe client")}</span>
              <input
                value={form.client_password}
                onChange={(e) => setForm({ ...form, client_password: e.target.value })}
                placeholder={L("Room password", "Mot de passe de l’espace")}
                className={cn(M_FIELD, "h-12")}
              />
              <span className="mt-1.5 block text-[12px] text-slate">
                {L(
                  <>
                    Share <span className="font-mono text-ink">/c/{form.slug || "slug"}</span> and
                    this password. Your client approves without an account.
                  </>,
                  <>
                    Partagez <span className="font-mono text-ink">/c/{form.slug || "slug"}</span> et
                    ce mot de passe. Votre client valide sans créer de compte.
                  </>,
                )}
              </span>
            </label>
          </form>
        </Modal>
      )}
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-11 w-full rounded-[12px] border border-mist bg-[#FAFAF8] px-3.5 text-[14px] text-ink outline-none transition-colors placeholder:text-slate focus:border-ink focus:bg-white"
      />
    </label>
  );
}

function CompanyLogo({ company, size }: { company: Company; size: number }) {
  const src = company.logo_url || company.profile_pic_url;
  const initials = company.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-[16px] shadow-[inset_0_-3px_0_rgba(0,0,0,0.12)]"
      style={{ width: size, height: size, background: src ? undefined : company.accent_color }}
    >
      {src ? (
        <img src={src} alt={company.name} className="h-full w-full object-cover" />
      ) : (
        <span className="font-display text-white" style={{ fontSize: size * 0.4 }}>
          {initials || "?"}
        </span>
      )}
    </span>
  );
}

function CompanyCard({
  company: c,
  stats,
  layout,
  paused,
}: {
  company: Company;
  stats?: CompanyStats | undefined;
  layout: "grid" | "list";
  paused?: boolean;
}) {
  const approved = stats?.approved ?? 0;
  const pending = stats?.pending ?? 0;
  const rejected = stats?.rejected ?? 0;
  const posted = stats?.posted ?? 0;
  const total = approved + pending + rejected;
  const rate = total ? Math.round((approved / total) * 100) : 0;
  const R = 22;
  const C = 2 * Math.PI * R;
  const L = useL();
  const locale = useLocale();

  const quick = (
    <div className="flex items-center gap-1.5">
      {[
        {
          label: L("Calendar", "Calendrier"),
          icon: CalendarDays,
          node: (cls: string, kids: React.ReactNode) => (
            <Link
              to="/admin/calendar"
              search={{ company: c.slug }}
              className={cls}
              title={L("Calendar", "Calendrier")}
              aria-label={L(`${c.name} calendar`, `Calendrier de ${c.name}`)}
            >
              {kids}
            </Link>
          ),
        },
        {
          label: L("Analytics", "Statistiques"),
          icon: BarChart3,
          node: (cls: string, kids: React.ReactNode) => (
            <Link
              to="/admin/companies/$slug"
              params={{ slug: c.slug }}
              search={{ tab: "analytics" }}
              className={cls}
              title={L("Analytics", "Statistiques")}
              aria-label={L(`${c.name} analytics`, `Statistiques de ${c.name}`)}
            >
              {kids}
            </Link>
          ),
        },
        {
          label: L("Client view", "Vue client"),
          icon: ExternalLink,
          node: (cls: string, kids: React.ReactNode) => (
            <a
              href={`/c/${c.slug}`}
              target="_blank"
              rel="noreferrer"
              className={cls}
              title={L("Client view", "Vue client")}
              aria-label={L(`${c.name} client view`, `Vue client de ${c.name}`)}
            >
              {kids}
            </a>
          ),
        },
      ].map((q) => (
        <span key={q.label}>
          {q.node(
            "grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink-2 transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink hover:text-coral",
            <q.icon className="h-4 w-4" strokeWidth={2} />,
          )}
        </span>
      ))}
    </div>
  );

  const bar = (
    <div className="flex h-2 overflow-hidden rounded-full bg-canvas">
      <span
        className="bg-success transition-[width] duration-700"
        style={{ width: `${total ? (approved / total) * 100 : 0}%` }}
      />
      <span
        className="bg-pending transition-[width] duration-700"
        style={{ width: `${total ? (pending / total) * 100 : 0}%` }}
      />
      <span
        className="bg-coral transition-[width] duration-700"
        style={{ width: `${total ? (rejected / total) * 100 : 0}%` }}
      />
    </div>
  );

  if (layout === "list") {
    return (
      <li className="tw-lift flex flex-wrap items-center gap-4 rounded-[20px] bg-white p-4 shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)]">
        <Link
          to="/admin/companies/$slug"
          params={{ slug: c.slug }}
          className="flex min-w-0 flex-1 items-center gap-4"
        >
          <CompanyLogo company={c} size={48} />
          <div className="min-w-0">
            <div className="truncate font-display text-xl">
              {c.name}
              {paused && (
                <span className="ml-2 rounded-full bg-pending-soft px-2 py-0.5 align-middle font-sans text-[11px] font-semibold text-pending-ink">
                  {L("Paused", "En pause")}
                </span>
              )}
            </div>
            <div className="font-mono text-xs text-slate">
              /c/{c.slug}
              {stats?.lastPosted && (
                <>
                  {" "}
                  ·{" "}
                  {L(
                    `last posted ${postedAgo(stats.lastPosted)}`,
                    `dernière publication ${agoIn(stats.lastPosted, locale)}`,
                  )}
                </>
              )}
            </div>
          </div>
        </Link>
        <div className="hidden w-48 md:block">
          {bar}
          <p className="mt-1.5 text-xs text-slate">
            {L(
              `${approved} approved · ${pending} waiting · ${rejected} changes`,
              `${approved} ${approved === 1 ? "validée" : "validées"} · ${pending} en attente · ${rejected} à modifier`,
            )}
          </p>
        </div>
        {quick}
      </li>
    );
  }

  return (
    <li className="tw-lift group relative overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)]">
      <Link to="/admin/companies/$slug" params={{ slug: c.slug }} className="block p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CompanyLogo company={c} size={52} />
            <div className="min-w-0">
              <div className="truncate font-display text-xl leading-tight">
                {c.name}
                {paused && (
                  <span className="ml-2 rounded-full bg-pending-soft px-2 py-0.5 align-middle font-sans text-[11px] font-semibold text-pending-ink">
                    {L("Paused", "En pause")}
                  </span>
                )}
              </div>
              <div className="truncate font-mono text-xs text-slate">/c/{c.slug}</div>
            </div>
          </div>
          <div
            className="relative h-14 w-14 shrink-0"
            title={L(`${rate}% approved`, `${rate} % validées`)}
          >
            <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90">
              <circle cx="28" cy="28" r={R} fill="none" stroke="#F6F5F2" strokeWidth="6" />
              <circle
                cx="28"
                cy="28"
                r={R}
                fill="none"
                stroke="#1F9D6B"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C - (C * rate) / 100}
                className="transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(.16,1,.3,1)]"
              />
            </svg>
            <span className="absolute inset-0 grid place-items-center font-display text-[13px] font-bold">
              {rate}%
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2 text-center">
          {[
            { n: approved, l: L("Approved", "Validé"), c: "text-success-ink" },
            { n: pending, l: L("Waiting", "En attente"), c: "text-pending-ink" },
            { n: rejected, l: L("Changes", "Modifs"), c: "text-coral-text" },
            { n: posted, l: L("Posted", "Publié"), c: "text-ink" },
          ].map((x) => (
            <div key={x.l} className="rounded-[14px] bg-canvas py-2.5">
              <p className={`font-display text-xl leading-none tabular-nums ${x.c}`}>{x.n}</p>
              <p className="mt-1 text-[11px] text-slate">{x.l}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">{bar}</div>
        <p className="mt-2 text-xs text-slate">
          {stats?.lastPosted
            ? L(
                `Last posted ${postedAgo(stats.lastPosted)}`,
                `Dernière publication ${agoIn(stats.lastPosted, locale)}`,
              )
            : L("Nothing posted yet", "Rien de publié pour l’instant")}
        </p>
      </Link>
      <div className="flex items-center justify-between border-t border-mist px-5 py-3">
        {quick}
        <Link
          to="/admin/companies/$slug"
          params={{ slug: c.slug }}
          className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-coral-text"
        >
          {L("Open", "Ouvrir")}{" "}
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
      </div>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-[0.12]"
        style={{ background: c.accent_color }}
      />
    </li>
  );
}
