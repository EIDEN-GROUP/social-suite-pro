import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ClientDot, Dropdown } from "@/components/admin/Dropdown";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { Plus, RotateCw, Users } from "lucide-react";
import { EmptyState } from "@/components/admin/IconBox";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { Check, Loader2, Lock, Plug, RefreshCw, Unplug, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Company, Platform } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import { destinationPickerRequired } from "@/lib/publishing/platforms";
import {
  disconnectSocialAccount,
  getConnectionLink,
  listSocialAccounts,
  platformAvailability,
  refreshSocialAccount,
  syncSocialAccounts,
} from "@/lib/social/social.functions";
import {
  AccountStatusBadge,
  PlatformBadge,
  PlatformIcon,
  PublishCapabilityBadge,
} from "@/components/social/PlatformBadge";
import { DestinationPicker } from "@/components/social/DestinationPicker";
import { useL } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin/connect")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    company?: string;
    platform?: Platform;
    connected?: string;
    connected_account_id?: string;
    status?: string;
    error?: string;
  } => ({
    company: typeof search.company === "string" ? search.company : undefined,
    platform:
      typeof search.platform === "string" && PLATFORMS.some((p) => p.id === search.platform)
        ? (search.platform as Platform)
        : undefined,
    connected: typeof search.connected === "string" ? search.connected : undefined,
    connected_account_id:
      typeof search.connected_account_id === "string"
        ? search.connected_account_id
        : typeof search.connectedAccountId === "string"
          ? (search.connectedAccountId as string)
          : undefined,
    status: typeof search.status === "string" ? search.status : undefined,
    error: typeof search.error === "string" ? search.error : undefined,
  }),
  component: ConnectPage,
});

type Availability = { platform: Platform; configured: boolean; enabled: boolean };

type Account = {
  id: string;
  platform: Platform;
  display_name: string;
  username: string | null;
  status: string;
  avatar_url: string | null;
  can_publish: boolean;
  external_account_id: string | null;
  connected_account_id: string;
  last_error?: string | null;
  last_synced_at?: string | null;
};

function ConnectPage() {
  const L = useL();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const availability = useServerFn(platformAvailability);
  const getLink = useServerFn(getConnectionLink);
  const sync = useServerFn(syncSocialAccounts);
  const list = useServerFn(listSocialAccounts);
  const refresh = useServerFn(refreshSocialAccount);
  const disconnect = useServerFn(disconnectSocialAccount);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState(search.company ?? "");
  const [platforms, setPlatforms] = useState<Availability[]>([]);
  const [configured, setConfigured] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true); // page: clients + availability
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<Platform | null>(null);
  const [connectingStalled, setConnectingStalled] = useState(false);
  const [busyAccount, setBusyAccount] = useState<string | null>(null);
  const [busyPlatform, setBusyPlatform] = useState<Platform | null>(null);
  const [allAccounts, setAllAccounts] = useState<
    { company_id: string; platform: string; status: string }[]
  >([]);
  const [returnNotice, setReturnNotice] = useState<{
    kind: "info" | "error";
    text: string;
  } | null>(null);

  const handledReturn = useRef(false);
  const cancelledRef = useRef(false);
  const redirectUrlRef = useRef<string | null>(null);
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectingTitleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const refreshAccounts = useCallback(
    async (cid: string) => {
      if (!cid) {
        setAccounts([]);
        setAccountsError(null);
        return;
      }
      setAccountsLoading(true);
      try {
        const res = await list({ data: { companyId: cid } });
        setAccounts((res.accounts as unknown as Account[]) ?? []);
        setAccountsError(null);
      } catch (err) {
        setAccountsError(
          (err as Error).message ||
            L("Couldn't load accounts.", "Impossible de charger les comptes."),
        );
      } finally {
        setAccountsLoading(false);
      }
    },
    [list],
  );

  useEffect(() => {
    (async () => {
      try {
        // Clients load on their own, so a failing availability check can't hide them.
        const [cRes, aRes] = await Promise.allSettled([
          supabase.from("companies").select("*").order("name"),
          availability({ data: {} }),
        ]);
        const cs = cRes.status === "fulfilled" ? (cRes.value.data ?? []) : [];
        setCompanies(cs as Company[]);
        if (!companyId && cs.length > 0) setCompanyId((cs[0] as Company).id);
        if (aRes.status === "fulfilled") {
          setPlatforms((aRes.value.platforms as Availability[]) ?? []);
          setConfigured(aRes.value.configured);
        } else {
          toast.error(
            (aRes.reason as Error)?.message ||
              L(
                "Couldn't check the connection settings.",
                "Impossible de vérifier les réglages de connexion.",
              ),
          );
        }
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (connecting) {
      cancelRef.current?.focus();
    } else {
      // Return focus to whatever opened the overlay (usually the Connect button).
      lastFocusRef.current?.focus?.();
      lastFocusRef.current = null;
    }
  }, [connecting]);

  // Clear the stall timer if the page unmounts mid-connection.
  useEffect(
    () => () => {
      if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    void refreshAccounts(companyId);
  }, [companyId, refreshAccounts]);

  // The sidebar's client sub-items link here with ?company=<id>.
  useEffect(() => {
    if (search.company) setCompanyId(search.company);
  }, [search.company]);

  // Every client's accounts, for the "x of 5 connected" counts in the sub-panel.
  useEffect(() => {
    list({ data: {} })
      .then((res) =>
        setAllAccounts(
          (res.accounts as unknown as { company_id: string; platform: string; status: string }[]) ??
            [],
        ),
      )
      .catch(() => setAllAccounts([]));
  }, [list, accounts]);

  // Returning from authorization. Anchor the action to the client the
  // authorization was for, then force the selector to match so the UI and the
  // action can never disagree. Consume the return params so a reload cannot
  // replay a stale "Connected".
  useEffect(() => {
    if (handledReturn.current) return;
    const isReturn =
      search.connected !== undefined || search.status !== undefined || search.error !== undefined;
    if (!isReturn) return;
    handledReturn.current = true;

    const cid = search.company ?? companyId;
    const platform = search.platform;

    if (search.connected !== "1") {
      setReturnNotice({
        kind: "info",
        text: L(
          "Authorization was cancelled or didn't finish - nothing was connected. Try again.",
          "L’autorisation a été annulée ou n’a pas abouti. Aucun compte n’a été connecté. Réessayez.",
        ),
      });
      void navigate({ to: "/admin/connect", search: {}, replace: true });
      return;
    }
    if (!cid) {
      setReturnNotice({
        kind: "error",
        text: L(
          "We couldn't tell which client that connection was for. Pick the client and press Sync accounts to finish.",
          "Impossible de savoir à quel client correspond cette connexion. Choisissez le client, puis cliquez sur Synchroniser les comptes pour terminer.",
        ),
      });
      void navigate({ to: "/admin/connect", search: {}, replace: true });
      return;
    }
    setCompanyId(cid);

    void (async () => {
      const tid = toast.loading(L("Confirming the connection...", "Confirmation de la connexion…"));
      try {
        // Ownership: anything that appears here came from list(cid), which is
        // scoped to this client's provider user id - so its presence in this
        // client's namespace is the ownership proof. The former per-id "verify"
        // never ran (the callback does not carry connected_account_id).
        const before = await list({ data: { companyId: cid } });
        const beforeIds = new Set(
          ((before.accounts as unknown as Account[]) ?? []).map((a) => a.id),
        );

        const res = await sync({ data: { companyId: cid, platform } });

        const afterRes = await list({ data: { companyId: cid } });
        const after = (afterRes.accounts as unknown as Account[]) ?? [];
        setAccounts(after);
        const gained = (platform ? after.filter((a) => a.platform === platform) : after).filter(
          (a) => !beforeIds.has(a.id),
        );

        if (gained.length === 0) {
          toast.info(
            res.upserted > 0
              ? L(
                  "Connection finished - existing accounts were refreshed. Nothing new was added.",
                  "Connexion terminée. Les comptes existants ont été actualisés, aucun nouveau compte ajouté.",
                )
              : L(
                  "No new account was activated. If you expected one, press Sync accounts.",
                  "Aucun nouveau compte activé. Si vous en attendiez un, cliquez sur Synchroniser les comptes.",
                ),
            { id: tid },
          );
        } else if (gained.length === 1) {
          const g = gained[0];
          const label = PLATFORMS.find((p) => p.id === g.platform)?.label ?? g.platform;
          const who = g.username ? ` - @${g.username}` : ` - ${g.display_name}`;
          if (g.status === "connected")
            toast.success(L(`${label} connected${who}`, `${label} connecté${who}`), { id: tid });
          else
            toast.info(
              L(
                `${label} connected${who}, but it needs attention before it can publish.`,
                `${label} connecté${who}, mais une action est requise avant de pouvoir publier.`,
              ),
              {
                id: tid,
              },
            );
        } else {
          toast.success(
            L(`Connected ${gained.length} accounts`, `${gained.length} comptes connectés`),
            {
              id: tid,
            },
          );
        }
      } catch (err) {
        toast.error((err as Error).message, { id: tid });
      } finally {
        void navigate({ to: "/admin/connect", search: {}, replace: true });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cancelConnect() {
    cancelledRef.current = true;
    if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    setConnecting(null);
    setConnectingStalled(false);
  }

  async function connect(platform: Platform) {
    if (!companyId)
      return toast.error(L("Select a client first.", "Choisissez d’abord un client."));
    cancelledRef.current = false;
    redirectUrlRef.current = null;
    lastFocusRef.current = (document.activeElement as HTMLElement | null) ?? null;
    setConnectingStalled(false);
    setConnecting(platform);
    stallTimerRef.current = setTimeout(() => setConnectingStalled(true), 10_000);
    try {
      const { redirectUrl } = await getLink({ data: { companyId, platform } });
      // Cancelled while the link was in flight: do not navigate.
      if (cancelledRef.current) return;
      redirectUrlRef.current = redirectUrl;
      window.location.href = redirectUrl; // navigation is committed from here on
    } catch (err) {
      toastError(err);
      setConnecting(null);
    } finally {
      if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    }
  }

  async function syncPlatform(platform: Platform) {
    if (!companyId) return;
    setBusyPlatform(platform);
    try {
      const res = await sync({ data: { companyId, platform } });
      toast.success(
        res.upserted === 1
          ? L("Synced 1 account", "1 compte synchronisé")
          : L(`Synced ${res.upserted} accounts`, `${res.upserted} comptes synchronisés`),
      );
      await refreshAccounts(companyId);
    } catch (err) {
      toastError(err);
    } finally {
      setBusyPlatform(null);
    }
  }

  async function refreshAccount(accountId: string) {
    setBusyAccount(accountId);
    try {
      await refresh({ data: { accountId } });
      toast.success(L("Account refreshed", "Compte actualisé"));
      await refreshAccounts(companyId);
    } catch (err) {
      toastError(err);
    } finally {
      setBusyAccount(null);
    }
  }

  async function disconnectAccount(a: Account) {
    if (
      !window.confirm(
        L(
          `Disconnect ${a.display_name} for ${selectedCompany?.name ?? "this client"}? Scheduled and approved posts to it will fail until you reconnect.`,
          `Déconnecter ${a.display_name} pour ${selectedCompany?.name ?? "ce client"} ? Les publications programmées et validées vers ce compte échoueront jusqu’à la reconnexion.`,
        ),
      )
    )
      return;
    setBusyAccount(a.id);
    try {
      await disconnect({ data: { accountId: a.id } });
      toast.success(L("Account disconnected", "Compte déconnecté"));
      await refreshAccounts(companyId);
    } catch (err) {
      toastError(err);
    } finally {
      setBusyAccount(null);
    }
  }

  const byPlatform = useMemo(() => {
    const map = new Map<Platform, Account[]>();
    for (const a of accounts) {
      const arr = map.get(a.platform) ?? [];
      arr.push(a);
      map.set(a.platform, arr);
    }
    return map;
  }, [accounts]);

  const selectedCompany = companies.find((c) => c.id === companyId);
  const connectedBy = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const a of allAccounts) {
      if (a.status === "disconnected") continue;
      (m.get(a.company_id) ?? m.set(a.company_id, new Set()).get(a.company_id)!).add(a.platform);
    }
    return new Map([...m].map(([k, v]) => [k, v.size]));
  }, [allAccounts]);
  const availFor = (p: Platform) => platforms.find((x) => x.platform === p);

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div>
          <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
            {L("Connect social accounts", "Connecter les comptes sociaux")}
          </h1>
          <p className="mt-1 max-w-2xl text-[14px] text-slate">
            {L(
              "Link each client’s platforms so Twino can publish for them. Authorization and tokens stay on the server; nothing sensitive reaches the browser.",
              "Reliez les plateformes de chaque client pour que Twino publie en leur nom. Autorisations et jetons restent sur le serveur : rien de sensible n’arrive dans le navigateur.",
            )}
          </p>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-[20px] bg-pending-soft px-5 py-4 text-[14px] text-pending-ink">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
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
            </span>
          </div>
        )}

        {returnNotice && (
          <div
            className={`flex items-start justify-between gap-4 rounded-[20px] px-5 py-4 text-[14px] ${
              returnNotice.kind === "error"
                ? "bg-danger-soft text-danger-ink"
                : "bg-canvas text-ink-2"
            }`}
          >
            <span>{returnNotice.text}</span>
            <button
              type="button"
              onClick={() => setReturnNotice(null)}
              aria-label={L("Dismiss", "Fermer")}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/70"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!loading && companies.length === 0 ? (
          <EmptyState
            icon={Users}
            title={L("No clients yet.", "Aucun client pour l’instant.")}
            action={
              <Link to="/admin/clients" className={pillClass("ink", "md", "")}>
                <span className="tw-pill-label relative whitespace-nowrap">
                  {L("Go to Clients", "Voir les clients")}
                </span>
                <PillKnob tone="ink" size="md" icon={Plus} />
              </Link>
            }
          >
            {L(
              "Create a client workspace before connecting social accounts.",
              "Créez l’espace de travail d’un client avant de connecter des comptes sociaux.",
            )}
          </EmptyState>
        ) : (
          <div>
            <section className="min-w-0">
              {/* Below xl the sidebar is a rail, so pick the client here */}
              <div className="mb-5 max-w-md xl:hidden">
                <Dropdown
                  label={L("Client", "Client")}
                  variant="field"
                  value={companyId}
                  onChange={setCompanyId}
                  placeholder={L("Select a client", "Choisir un client")}
                  options={companies.map((c) => ({
                    value: c.id,
                    label: c.name,
                    hint: L(
                      `${connectedBy.get(c.id) ?? 0} of ${PLATFORMS.length} connected`,
                      `${connectedBy.get(c.id) ?? 0} sur ${PLATFORMS.length} connectées`,
                    ),
                    icon: <ClientDot name={c.name} pic={c.profile_pic_url} />,
                  }))}
                />
              </div>

              {selectedCompany && (
                <div className="flex flex-wrap items-center gap-4 rounded-[20px] border border-[#ECEBE7] bg-white p-4 sm:p-5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-[15px] font-bold uppercase text-white sm:h-14 sm:w-14">
                    {selectedCompany.profile_pic_url ? (
                      <img
                        src={selectedCompany.profile_pic_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      selectedCompany.name.slice(0, 2)
                    )}
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate font-display text-[1.4rem] text-ink">
                      {selectedCompany.name}
                    </p>
                    <p className="mt-1 text-[13px] text-slate">
                      {L(
                        `${connectedBy.get(selectedCompany.id) ?? 0} of ${PLATFORMS.length} platforms connected · accounts are scoped to this client only`,
                        `${connectedBy.get(selectedCompany.id) ?? 0} plateformes connectées sur ${PLATFORMS.length} · comptes réservés à ce client`,
                      )}
                    </p>
                  </div>
                  <Link
                    to="/admin/companies/$slug"
                    params={{ slug: selectedCompany.slug }}
                    className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#F0EEEA] px-4 text-[14px] font-semibold text-ink transition-colors hover:bg-mist sm:w-auto"
                  >
                    {L("Open workspace", "Ouvrir l’espace")}
                  </Link>
                </div>
              )}

              <div className="tw-stagger-kids mt-5 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {PLATFORMS.map((p) => {
                  const avail = availFor(p.id);
                  const platformAccounts = byPlatform.get(p.id) ?? [];
                  const notConfigured = !avail?.configured;
                  const disabledByAdmin = Boolean(avail?.configured) && avail?.enabled === false;
                  const disabled = notConfigured || disabledByAdmin || !companyId;
                  return (
                    <section
                      key={p.id}
                      aria-labelledby={`pl-${p.id}`}
                      className="tw-lift flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)]"
                    >
                      <div className="flex flex-wrap items-center gap-4 px-5 pb-3 pt-5">
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-canvas shadow-[inset_0_-3px_0_rgba(34,34,34,0.06)]">
                          <PlatformIcon platform={p.id} className="h-7 w-7" />
                        </span>
                        <span className="min-w-0">
                          <span
                            id={`pl-${p.id}`}
                            className="block font-display text-xl leading-tight"
                          >
                            {p.label}
                          </span>
                          <span className="block text-xs text-slate">
                            {platformAccounts.length > 0
                              ? L(
                                  `${platformAccounts.length} connected`,
                                  `${platformAccounts.length} connecté${platformAccounts.length > 1 ? "s" : ""}`,
                                )
                              : L("Not connected", "Non connecté")}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => connect(p.id)}
                          disabled={disabled || connecting !== null}
                          aria-busy={connecting === p.id}
                          aria-label={L(`Connect ${p.label}`, `Connecter ${p.label}`)}
                          className={pillClass("ink", "sm", "ml-auto")}
                        >
                          <span className="tw-pill-label relative whitespace-nowrap">
                            {platformAccounts.length > 0
                              ? L("Connect another", "Ajouter un compte")
                              : L("Connect", "Connecter")}
                          </span>
                          <PillKnob tone="ink" size="sm" icon={Plug} busy={connecting === p.id} />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
                        {loading || accountsLoading ? (
                          <p className="text-xs text-muted-foreground">
                            {L("Loading...", "Chargement…")}
                          </p>
                        ) : disabled ? (
                          <p className="text-xs text-muted-foreground">
                            {!companyId
                              ? L("Select a client first.", "Choisissez d’abord un client.")
                              : notConfigured
                                ? L(
                                    "Not available yet - an administrator needs to finish setup.",
                                    "Pas encore disponible : un administrateur doit terminer la configuration.",
                                  )
                                : L("Turned off for this client.", "Désactivé pour ce client.")}
                          </p>
                        ) : accountsError ? (
                          <p className="text-xs text-rose-600">
                            {L("Couldn't load accounts.", "Impossible de charger les comptes.")}{" "}
                            <button
                              type="button"
                              className="underline hover:text-foreground"
                              onClick={() => refreshAccounts(companyId)}
                            >
                              {L("Retry", "Réessayer")}
                            </button>
                          </p>
                        ) : platformAccounts.length === 0 ? (
                          <p className="text-xs text-muted-foreground">
                            {L(
                              `No ${p.label} account connected yet.`,
                              `Aucun compte ${p.label} connecté pour l’instant.`,
                            )}
                          </p>
                        ) : (
                          platformAccounts.map((a) => (
                            <div
                              key={a.id}
                              className="flex flex-wrap items-center gap-3 rounded-[16px] bg-canvas px-3 py-3"
                            >
                              <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-foreground/5 text-xs font-semibold">
                                {a.avatar_url ? (
                                  <img
                                    src={a.avatar_url}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  (a.display_name || "?").slice(0, 1).toUpperCase()
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">
                                  {a.display_name}
                                </span>
                                <span className="block truncate text-[11px] text-muted-foreground">
                                  {a.username
                                    ? `@${a.username}`
                                    : L("Connected account", "Compte connecté")}
                                  {destinationPickerRequired(a.platform)
                                    ? a.external_account_id
                                      ? L(" · Destination selected", " · Destination choisie")
                                      : L(
                                          " · Needs a destination selected",
                                          " · Destination à choisir",
                                        )
                                    : ""}
                                </span>
                              </span>
                              <AccountStatusBadge status={a.status} />
                              <PublishCapabilityBadge canPublish={a.can_publish} />
                              <span className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => refreshAccount(a.id)}
                                  disabled={busyAccount === a.id}
                                  aria-label={L(
                                    `Refresh ${a.display_name}`,
                                    `Actualiser ${a.display_name}`,
                                  )}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-mist bg-white px-3.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink/30 hover:text-ink disabled:opacity-40"
                                >
                                  {busyAccount === a.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <RefreshCw className="h-3.5 w-3.5" />
                                  )}
                                  {L("Refresh", "Actualiser")}
                                </button>
                                {a.status === "disconnected" && (
                                  <button
                                    type="button"
                                    onClick={() => connect(a.platform)}
                                    disabled={busyAccount === a.id}
                                    aria-label={L(
                                      `Reconnect ${a.display_name}`,
                                      `Reconnecter ${a.display_name}`,
                                    )}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-mist bg-white px-3.5 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink/30 hover:text-ink disabled:opacity-40"
                                  >
                                    <Plug className="h-3.5 w-3.5" /> {L("Reconnect", "Reconnecter")}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => disconnectAccount(a)}
                                  disabled={busyAccount === a.id || a.status === "disconnected"}
                                  aria-label={L(
                                    `Disconnect ${a.display_name}`,
                                    `Déconnecter ${a.display_name}`,
                                  )}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-danger-ink/25 bg-white px-3.5 text-[13px] font-medium text-danger-ink transition-colors hover:bg-danger-soft disabled:opacity-40"
                                >
                                  <Unplug className="h-3.5 w-3.5" />{" "}
                                  {L("Disconnect", "Déconnecter")}
                                </button>
                              </span>
                              {a.last_error && (
                                <p className="w-full text-[11px] text-rose-600">{a.last_error}</p>
                              )}
                              {a.status !== "disconnected" &&
                                destinationPickerRequired(a.platform) && (
                                  <div className="w-full">
                                    <DestinationPicker
                                      accountId={a.id}
                                      platform={a.platform}
                                      currentName={a.external_account_id ? a.display_name : null}
                                      onChanged={() => refreshAccounts(companyId)}
                                    />
                                  </div>
                                )}
                            </div>
                          ))
                        )}

                        <button
                          type="button"
                          onClick={() => syncPlatform(p.id)}
                          disabled={busyPlatform === p.id || !companyId || accountsLoading}
                          aria-label={L(
                            `Sync ${p.label} accounts`,
                            `Synchroniser les comptes ${p.label}`,
                          )}
                          className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-mist bg-white px-4 text-[13px] font-medium text-ink-2 transition-colors hover:border-ink/30 hover:text-ink disabled:opacity-40"
                        >
                          {busyPlatform === p.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          {L("Sync accounts", "Synchroniser les comptes")}
                        </button>
                      </div>
                    </section>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Connecting screen while the browser heads to authorization */}
      {connecting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={connectingTitleId}
          className="tw-modal-backdrop fixed inset-0 z-[90] flex items-end justify-center bg-ink/45 backdrop-blur-[3px] sm:items-center sm:p-4"
          onKeyDown={(e) => {
            if (e.key === "Escape") cancelConnect();
          }}
        >
          <div className="tw-modal w-full rounded-t-[28px] bg-white p-6 shadow-[0_30px_80px_-20px_rgba(34,34,34,0.45)] sm:max-w-sm sm:rounded-[28px]">
            <div className="flex items-start justify-between">
              <span id={connectingTitleId} className="text-[13px] font-medium text-slate">
                {L("Connecting", "Connexion")}
              </span>
              <button
                type="button"
                ref={cancelRef}
                onClick={cancelConnect}
                aria-label={L("Cancel", "Annuler")}
                className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-ink-2 transition-colors hover:bg-mist hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div aria-live="polite" aria-busy={!connectingStalled}>
              {connectingStalled ? (
                <div className="mt-4">
                  <p className="text-sm">
                    {L("Taking longer than expected.", "Cela prend plus de temps que prévu.")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {L(
                      "Your browser may be blocking the sign-in page. Open it again, or allow the navigation.",
                      "Votre navigateur bloque peut-être la page de connexion. Ouvrez-la à nouveau ou autorisez la redirection.",
                    )}
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => connect(connecting!)}
                      className={pillClass("ink", "sm", "")}
                    >
                      <span className="tw-pill-label relative whitespace-nowrap">
                        {L("Try again", "Réessayer")}
                      </span>
                      <PillKnob tone="ink" size="sm" icon={RotateCw} />
                    </button>
                    {redirectUrlRef.current && (
                      <a
                        href={redirectUrlRef.current}
                        className="text-xs underline text-muted-foreground hover:text-foreground"
                      >
                        {L("Open sign-in page", "Ouvrir la page de connexion")}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-coral-soft">
                    <Loader2 className="h-5 w-5 animate-spin text-coral-text" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-[1.45rem] text-ink">
                      {PLATFORMS.find((p) => p.id === connecting)?.label}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {L(
                        "Taking you to a secure sign-in to authorize, then straight back here.",
                        "Redirection vers une connexion sécurisée pour autoriser l’accès, puis retour direct ici.",
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-5 flex items-center gap-1.5 rounded-[14px] bg-canvas px-3.5 py-2.5 text-[12px] text-ink-2">
              <Lock className="h-3 w-3" />{" "}
              {L(
                "Tokens are stored securely on the server, never in the browser.",
                "Les jetons sont stockés en sécurité sur le serveur, jamais dans le navigateur.",
              )}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
