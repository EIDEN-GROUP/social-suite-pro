import { useCallback, useEffect, useMemo, useState } from "react";
import { ClientDot, Dropdown } from "@/components/admin/Dropdown";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { AtSign, History, Plug, Plus, TriangleAlert } from "lucide-react";
import { EmptyState, IconBox } from "@/components/admin/IconBox";
import { cn } from "@/lib/utils";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { Link2, RefreshCw, Search, Unplug } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Company, Platform } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import {
  disconnectSocialAccount,
  listSocialAccounts,
  refreshSocialAccount,
  syncSocialAccounts,
  platformAvailability,
} from "@/lib/social/social.functions";
import {
  AccountStatusBadge,
  PlatformIcon,
  PublishCapabilityBadge,
} from "@/components/social/PlatformBadge";
import { DestinationPicker } from "@/components/social/DestinationPicker";
import { destinationPickerRequired } from "@/lib/publishing/platforms";
import { formatDistanceToNow } from "date-fns";
import { fr as frDateLocale } from "date-fns/locale";
import { useL, useLocale, type Locale } from "@/lib/i18n";

/** "2 hours ago" / "il y a 2 heures" */
function postedAgo(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, {
    addSuffix: true,
    locale: locale === "fr" ? frDateLocale : undefined,
  });
}

export const Route = createFileRoute("/_authenticated/admin/social-accounts")({
  component: SocialAccountsPage,
});

type AccountRow = {
  id: string;
  company_id: string;
  platform: Platform;
  display_name: string;
  username: string | null;
  avatar_url: string | null;
  status: string;
  can_publish: boolean;
  external_account_id: string | null;
  last_synced_at: string | null;
  last_checked_at: string | null;
  last_error: string | null;
  company: { id: string; name: string; slug: string } | null;
};

const STATUS_OPTIONS = [
  { id: "", label: "All statuses", fr: "Tous les statuts" },
  { id: "connected", label: "Connected", fr: "Connecté" },
  { id: "attention_required", label: "Attention Required", fr: "Action requise" },
  { id: "expired", label: "Expired", fr: "Expiré" },
  { id: "disconnected", label: "Disconnected", fr: "Déconnecté" },
  { id: "error", label: "Error", fr: "Erreur" },
];

function SocialAccountsPage() {
  const L = useL();
  const locale = useLocale();
  const navigate = useNavigate();
  const load = useServerFn(listSocialAccounts);
  const sync = useServerFn(syncSocialAccounts);
  const refresh = useServerFn(refreshSocialAccount);
  const disconnect = useServerFn(disconnectSocialAccount);
  const availability = useServerFn(platformAvailability);

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [configured, setConfigured] = useState(true);

  const [clientFilter, setClientFilter] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [query, setQuery] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      // Clients load on their own, so a failing accounts call can't hide them.
      void supabase
        .from("companies")
        .select("*")
        .order("name")
        .then(({ data: cs }) => setCompanies((cs ?? []) as Company[]));
      const [res, avail] = await Promise.all([load({ data: {} }), availability({ data: {} })]);
      setAccounts((res.accounts as AccountRow[]) ?? []);
      setConfigured(avail.configured);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [load, availability]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((a) => {
      if (clientFilter && a.company_id !== clientFilter) return false;
      if (platformFilter && a.platform !== platformFilter) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.display_name} ${a.username ?? ""} ${a.company?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, clientFilter, platformFilter, statusFilter, query]);

  async function onSync(companyId: string) {
    setSyncing(true);
    try {
      const res = await sync({ data: { companyId } });
      toast.success(
        res.upserted === 1
          ? L("Synced 1 account", "1 compte synchronisé")
          : L(`Synced ${res.upserted} accounts`, `${res.upserted} comptes synchronisés`),
      );
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setSyncing(false);
    }
  }

  async function onRefresh(id: string) {
    setBusyId(id);
    try {
      await refresh({ data: { accountId: id } });
      toast.success(L("Account refreshed", "Compte actualisé"));
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setBusyId(null);
    }
  }

  async function onDisconnect(id: string) {
    if (
      !confirm(
        L(
          "Disconnect this account? Publishing to it will stop until reconnected.",
          "Déconnecter ce compte ? Les publications vers ce compte s’arrêteront jusqu’à sa reconnexion.",
        ),
      )
    )
      return;
    setBusyId(id);
    try {
      await disconnect({ data: { accountId: id } });
      toast.success(L("Account disconnected", "Compte déconnecté"));
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setBusyId(null);
    }
  }

  const perPlatform = (id: string) => accounts.filter((a) => a.platform === id).length;
  const clientCount = new Set(accounts.map((a) => a.company_id)).size;

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
              {L("Social accounts", "Comptes sociaux")}
            </h1>
            <p className="mt-1 text-[14px] text-slate">
              {loading
                ? L("Loading accounts…", "Chargement des comptes…")
                : L(
                    `${accounts.length} account${accounts.length === 1 ? "" : "s"} across ${clientCount} client${clientCount === 1 ? "" : "s"}`,
                    `${accounts.length} compte${accounts.length > 1 ? "s" : ""} pour ${clientCount} client${clientCount > 1 ? "s" : ""}`,
                  )}
            </p>
          </div>
          <Link to="/admin/connect" className={pillClass("coral", "md", "shrink-0")}>
            <span className="tw-pill-label relative whitespace-nowrap">
              {L("Connect account", "Connecter un compte")}
            </span>
            <PillKnob tone="coral" size="md" icon={Plus} />
          </Link>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-[20px] bg-pending-soft px-5 py-4">
            <IconBox icon={TriangleAlert} tone="warning" size="sm" className="bg-white" />
            <p className="text-[14px] leading-snug text-pending-ink">
              {L(
                <>
                  <strong>Connections aren&rsquo;t set up yet.</strong> Add the integration API key
                  to the server environment to connect accounts and publish.
                </>,
                <>
                  <strong>Les connexions ne sont pas encore configurées.</strong> Ajoutez la clé API
                  de l’intégration dans l’environnement du serveur pour connecter des comptes et
                  publier.
                </>,
              )}
            </p>
          </div>
        )}

        {/* Platform filter chips */}
        <div
          role="group"
          aria-label={L("Filter by platform", "Filtrer par plateforme")}
          className="-mx-2 flex gap-2 overflow-x-auto px-2 pb-2 pt-1 [scrollbar-width:none]"
        >
          <button
            aria-pressed={platformFilter === ""}
            onClick={() => setPlatformFilter("")}
            className={chip(platformFilter === "")}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-ink">
              <AtSign className="h-4 w-4" />
            </span>
            {L("All", "Toutes")}
            <Count n={accounts.length} on={platformFilter === ""} />
          </button>
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              aria-pressed={platformFilter === p.id}
              onClick={() => setPlatformFilter(platformFilter === p.id ? "" : p.id)}
              className={chip(platformFilter === p.id)}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white">
                <PlatformIcon platform={p.id} className="h-4 w-4" />
              </span>
              {p.label}
              <Count n={perPlatform(p.id)} on={platformFilter === p.id} />
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-0 basis-full sm:basis-auto sm:flex-1 sm:max-w-xs">
            <span className="sr-only">{L("Search accounts", "Rechercher un compte")}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L("Search accounts", "Rechercher un compte")}
              className="h-11 w-full rounded-full border border-mist bg-white pl-10 pr-4 text-[14px] outline-none transition-[border-color,box-shadow] placeholder:text-slate focus:border-ink focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]"
            />
          </label>
          <Dropdown
            label={L("Client", "Client")}
            value={clientFilter}
            onChange={setClientFilter}
            options={[
              { value: "", label: L("All clients", "Tous les clients") },
              ...companies.map((c) => ({
                value: c.id,
                label: c.name,
                icon: (
                  <ClientDot
                    name={c.name}
                    pic={(c as { profile_pic_url?: string | null }).profile_pic_url}
                  />
                ),
              })),
            ]}
          />
          <Dropdown
            label={L("Status", "Statut")}
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS.map((s) => ({ value: s.id, label: L(s.label, s.fr) }))}
          />
          <span className="ml-auto text-[13px] tabular-nums text-slate">
            {L(
              `${visible.length} of ${accounts.length}`,
              `${visible.length} sur ${accounts.length}`,
            )}
          </span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[84px] animate-pulse rounded-[20px] bg-white" />
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={AtSign}
            title={L("No accounts connected yet.", "Aucun compte connecté pour l’instant.")}
            action={
              <Link to="/admin/connect" className={pillClass("ink", "md", "")}>
                <span className="tw-pill-label relative whitespace-nowrap">
                  {L("Connect an account", "Connecter un compte")}
                </span>
                <PillKnob tone="ink" size="md" icon={Plug} />
              </Link>
            }
          >
            {L(
              "Connect a client’s Instagram, TikTok, Facebook, X or LinkedIn account to get started.",
              "Pour commencer, connectez le compte Instagram, TikTok, Facebook, X ou LinkedIn d’un client.",
            )}
          </EmptyState>
        ) : visible.length === 0 ? (
          <div className="rounded-[24px] bg-white px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <p className="font-display text-xl text-ink">
              {L("No accounts match these filters", "Aucun compte ne correspond à ces filtres")}
            </p>
            <button
              onClick={() => {
                setQuery("");
                setClientFilter("");
                setPlatformFilter("");
                setStatusFilter("");
              }}
              className={cn(SOFT, "mt-4")}
            >
              {L("Clear filters", "Effacer les filtres")}
            </button>
          </div>
        ) : (
          <ul className="tw-stagger-kids space-y-3">
            {visible.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center gap-4 rounded-[20px] bg-white p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-floating)] lg:flex-nowrap"
              >
                <span className="relative shrink-0">
                  <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-canvas">
                    {a.avatar_url ? (
                      <img src={a.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <PlatformIcon platform={a.platform} className="h-5 w-5" />
                    )}
                  </span>
                  {a.avatar_url && (
                    <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow">
                      <PlatformIcon platform={a.platform} className="h-3 w-3" />
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-[15px] font-semibold text-ink">
                    {a.display_name}
                    {a.username && <span className="font-normal text-slate"> @{a.username}</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate">
                    <Link
                      to="/admin/companies/$slug"
                      params={{ slug: a.company?.slug ?? "" }}
                      className="rounded-full bg-canvas px-2 py-0.5 font-medium text-ink-2 transition-colors hover:bg-coral-soft hover:text-coral-text"
                    >
                      {a.company?.name ?? L("Unknown client", "Client inconnu")}
                    </Link>
                    {a.last_synced_at && (
                      <span>
                        {L("Synced", "Synchronisé")} {postedAgo(a.last_synced_at, locale)}
                      </span>
                    )}
                  </p>
                  {a.last_error && (
                    <p className="mt-1.5 text-[12px] text-danger-ink">{a.last_error}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <AccountStatusBadge status={a.status} />
                  <PublishCapabilityBadge canPublish={a.can_publish} />
                  {destinationPickerRequired(a.platform) && a.status !== "disconnected" && (
                    <DestinationPicker
                      accountId={a.id}
                      platform={a.platform}
                      currentName={a.external_account_id ? a.display_name : null}
                      onChanged={reload}
                    />
                  )}
                </div>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                  <button
                    onClick={() =>
                      navigate({
                        to: "/admin/connect",
                        search: { company: a.company_id, platform: a.platform },
                      })
                    }
                    disabled={!configured}
                    className={SOFT}
                  >
                    <Link2 className="h-4 w-4" /> {L("Reconnect", "Reconnecter")}
                  </button>
                  <Link
                    to="/admin/publishing"
                    search={{ company: a.company?.slug }}
                    className={SOFT}
                  >
                    <History className="h-4 w-4" /> {L("History", "Historique")}
                  </Link>
                  <button
                    onClick={() => onRefresh(a.id)}
                    disabled={busyId === a.id || !configured}
                    aria-label={L("Refresh account", "Actualiser le compte")}
                    title={L("Refresh", "Actualiser")}
                    className={ICON}
                  >
                    <RefreshCw className={cn("h-4 w-4", busyId === a.id && "animate-spin")} />
                  </button>
                  <button
                    onClick={() => onDisconnect(a.id)}
                    disabled={busyId === a.id}
                    aria-label={L("Disconnect account", "Déconnecter le compte")}
                    title={L("Disconnect", "Déconnecter")}
                    className={cn(ICON, "hover:bg-danger-soft hover:text-danger-ink")}
                  >
                    <Unplug className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {companies.length > 0 && (
          <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-center gap-3">
              <IconBox icon={RefreshCw} size="sm" />
              <div className="leading-tight">
                <p className="text-[15px] font-semibold text-ink">
                  {L("Sync a client", "Synchroniser un client")}
                </p>
                <p className="text-[12px] text-slate">
                  {L(
                    "Pull the latest accounts, statuses and permissions.",
                    "Récupérez les derniers comptes, statuts et autorisations.",
                  )}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {companies.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSync(c.id)}
                  disabled={syncing || !configured}
                  className={SOFT}
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} /> {c.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

const SOFT =
  "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50";
const ICON =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:text-ink disabled:opacity-50";
const SELECT =
  "h-11 rounded-full border border-mist bg-white px-4 text-[14px] text-ink outline-none focus:border-ink";

function chip(on: boolean) {
  return cn(
    "inline-flex h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-3 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-200",
    on
      ? "bg-ink text-white shadow-[0_10px_24px_-12px_rgba(34,34,34,0.6)]"
      : "bg-white text-ink-2 shadow-[var(--shadow-card)] hover:text-ink",
  );
}

function Count({ n, on }: { n: number; on: boolean }) {
  return (
    <span
      className={cn(
        "min-w-6 rounded-full px-1.5 text-center text-[12px] tabular-nums",
        on ? "bg-white/15 text-white" : "bg-canvas text-ink-2",
      )}
    >
      {n}
    </span>
  );
}
