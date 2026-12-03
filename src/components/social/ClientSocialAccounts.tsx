import { useCallback, useEffect, useState } from "react";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import { AtSign, History, Link2, Plus, RefreshCw, Unplug } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconBox } from "@/components/admin/IconBox";
import type { Company, Platform } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import {
  disconnectSocialAccount,
  listSocialAccounts,
  refreshSocialAccount,
  syncSocialAccounts,
} from "@/lib/social/social.functions";
import {
  AccountStatusBadge,
  PlatformIcon,
  PublishCapabilityBadge,
} from "@/components/social/PlatformBadge";
import { DestinationPicker } from "@/components/social/DestinationPicker";
import { destinationPickerRequired } from "@/lib/publishing/platforms";
import { useL } from "@/lib/i18n";

type AccountRow = {
  id: string;
  platform: Platform;
  display_name: string;
  username: string | null;
  status: string;
  can_publish: boolean;
  external_account_id: string | null;
  last_synced_at: string | null;
  last_error: string | null;
};

/** Social Accounts section embedded inside a client's admin page. */
export function ClientSocialAccounts({ company }: { company: Company }) {
  const L = useL();
  const load = useServerFn(listSocialAccounts);
  const sync = useServerFn(syncSocialAccounts);
  const refresh = useServerFn(refreshSocialAccount);
  const disconnect = useServerFn(disconnectSocialAccount);

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await load({ data: { companyId: company.id } });
      setAccounts((res.accounts as unknown as AccountRow[]) ?? []);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [company.id, load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function onSyncAll() {
    setBusy("sync");
    try {
      const res = await sync({ data: { companyId: company.id } });
      toast.success(
        res.upserted === 1
          ? L("Synced 1 account", "1 compte synchronisé")
          : L(`Synced ${res.upserted} accounts`, `${res.upserted} comptes synchronisés`),
      );
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(null);
    }
  }

  async function onRefresh(id: string) {
    setBusy(id);
    try {
      await refresh({ data: { accountId: id } });
      toast.success(L("Refreshed", "Actualisé"));
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(null);
    }
  }

  async function onDisconnect(id: string) {
    if (!confirm(L("Disconnect this account?", "Déconnecter ce compte ?"))) return;
    setBusy(id);
    try {
      await disconnect({ data: { accountId: id } });
      toast.success(L("Disconnected", "Déconnecté"));
      await reload();
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(null);
    }
  }

  const byPlatform = new Map(accounts.map((a) => [a.platform, a]));

  const connected = accounts.filter((a) => a.status !== "disconnected").length;

  return (
    <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconBox icon={AtSign} size="sm" />
          <div className="leading-tight">
            <p className="text-[15px] font-semibold text-ink">
              {L("Social accounts", "Comptes sociaux")}
            </p>
            <p className="text-[12px] text-slate">
              {loading
                ? L("Checking…", "Vérification…")
                : L(
                    `${connected} of ${PLATFORMS.length} connected`,
                    `${connected} sur ${PLATFORMS.length} connecté${connected > 1 ? "s" : ""}`,
                  )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onSyncAll} disabled={busy === "sync"} className={SOFT}>
            <RefreshCw className={cn("h-4 w-4", busy === "sync" && "animate-spin")} />{" "}
            {L("Sync", "Synchroniser")}
          </button>
          <Link
            to="/admin/connect"
            search={{ company: company.id }}
            className={pillClass("ink", "sm", "")}
          >
            <span className="tw-pill-label relative whitespace-nowrap">
              {L("Connect", "Connecter")}
            </span>
            <PillKnob tone="ink" size="sm" icon={Link2} />
          </Link>
        </div>
      </div>

      <ul className="mt-5 space-y-2">
        {PLATFORMS.map((p) => {
          const a = byPlatform.get(p.id);
          return (
            <li
              key={p.id}
              className={cn(
                "flex flex-wrap items-center gap-3 rounded-[18px] px-3 py-3 transition-colors sm:flex-nowrap",
                a ? "bg-canvas" : "bg-[#FAFAF8]",
              )}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white shadow-[var(--shadow-card)]">
                <PlatformIcon platform={p.id} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {a ? a.display_name : p.label}
                  {a?.username && <span className="font-normal text-slate"> · @{a.username}</span>}
                </p>
                {loading ? (
                  <span className="mt-1.5 block h-3 w-24 animate-pulse rounded-full bg-mist" />
                ) : a ? (
                  <span className="mt-1 flex flex-wrap items-center gap-1.5">
                    <AccountStatusBadge status={a.status} />
                    <PublishCapabilityBadge canPublish={a.can_publish} />
                  </span>
                ) : (
                  <p className="mt-0.5 text-[12px] text-slate">
                    {L("Not connected", "Non connecté")}
                  </p>
                )}
                {a?.last_error && (
                  <p className="mt-1 text-[12px] text-danger-ink">{a.last_error}</p>
                )}
              </div>
              {!loading && (
                <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:flex-nowrap">
                  {a ? (
                    <>
                      {destinationPickerRequired(a.platform) && a.status !== "disconnected" && (
                        <DestinationPicker
                          accountId={a.id}
                          platform={a.platform}
                          currentName={a.external_account_id ? a.display_name : null}
                          onChanged={reload}
                        />
                      )}
                      <Link
                        to="/admin/publishing"
                        search={{ company: company.slug }}
                        className={SOFT}
                      >
                        <History className="h-4 w-4" /> {L("History", "Historique")}
                      </Link>
                      <button
                        onClick={() => onRefresh(a.id)}
                        disabled={busy === a.id}
                        aria-label={L(`Refresh ${p.label}`, `Actualiser ${p.label}`)}
                        title={L("Refresh", "Actualiser")}
                        className={ICON}
                      >
                        <RefreshCw className={cn("h-4 w-4", busy === a.id && "animate-spin")} />
                      </button>
                      <button
                        onClick={() => onDisconnect(a.id)}
                        disabled={busy === a.id}
                        aria-label={L(`Disconnect ${p.label}`, `Déconnecter ${p.label}`)}
                        title={L("Disconnect", "Déconnecter")}
                        className={cn(ICON, "hover:bg-danger-soft hover:text-danger-ink")}
                      >
                        <Unplug className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <Link
                      to="/admin/connect"
                      search={{ company: company.id, platform: p.id }}
                      className={cn(SOFT, "bg-white hover:bg-coral-soft hover:text-coral-text")}
                    >
                      <Plus className="h-4 w-4" /> {L(`Connect ${p.label}`, `Connecter ${p.label}`)}
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const SOFT =
  "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F0EEEA] px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist disabled:opacity-50";
const ICON =
  "grid h-9 w-9 place-items-center rounded-full bg-white text-ink-2 transition-colors hover:text-ink disabled:opacity-50";
