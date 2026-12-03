import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Check,
  CheckCheck,
  Settings,
  ChevronDown,
  Users,
  UserRound,
  Plus,
  Search,
  LogOut,
  MoreHorizontal,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/NotificationBell";
import { CommandSearch } from "./CommandSearch";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import {
  IcBilling,
  IcCalendar,
  IcClients,
  IcConnect,
  IcDashboard,
  IcGear,
  IcLogout,
  IcPlatform,
  IcPlus,
  IcPublishing,
  IcSocial,
  IcTeam,
} from "./StudioIcons";
import { clearWorkspace, useWorkspace } from "@/lib/workspace";
import { WorkspaceBanner } from "./PlanGate";
import { TwinoLogo, TwinoMark } from "@/components/twino/logo";
import { cn } from "@/lib/utils";
import { useL } from "@/lib/i18n";

const NAV = [
  { to: "/admin", label: "Dashboard", fr: "Tableau de bord", icon: IcDashboard, exact: true },
  { to: "/admin/clients", label: "Clients", fr: "Clients", icon: IcClients },
  { to: "/admin/publishing", label: "Publishing", fr: "Publication", icon: IcPublishing },
  { to: "/admin/calendar", label: "Calendar", fr: "Calendrier", icon: IcCalendar },
  { to: "/admin/connect", label: "Connect", fr: "Connecter", icon: IcConnect },
  { to: "/admin/social-accounts", label: "Social accounts", fr: "Comptes sociaux", icon: IcSocial },
] as const;

/** Workspace items at the bottom of the sidebar (and in the phone sheet). */
const ACCOUNT = [
  { to: "/admin/team", label: "Team", fr: "Équipe", icon: IcTeam },
  {
    to: "/admin/billing",
    label: "Plan and billing",
    fr: "Abonnement et facturation",
    icon: IcBilling,
  },
  { to: "/admin/workspace", label: "Workspace settings", fr: "Espace de travail", icon: IcGear },
] as const;

/** Menu items that list clients underneath; `by` is what the page's ?company= expects. */
const SUB = {
  "/admin/publishing": { by: "slug", all: true },
  "/admin/calendar": { by: "slug", all: true },
  "/admin/connect": { by: "id", all: false },
} as const;

const ROLE_FR: Record<string, string> = {
  owner: "Propriétaire",
  admin: "Admin",
  member: "Membre",
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function useActive() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (to: string, exact?: boolean) =>
    exact
      ? path === to || path === `${to}/`
      : path === to ||
        path.startsWith(`${to}/`) ||
        (to === "/admin/clients" && path.startsWith("/admin/companies"));
}

/**
 * Studio shell (design system section 17): 240px sidebar on desktop, a 72px
 * icon rail on laptops, and a top bar plus bottom tab bar on phones.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const L = useL();
  const navigate = useNavigate();
  const isActive = useActive();
  const [more, setMore] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setMore(false), [path]);

  const [who, setWho] = useState("Studio");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [role, setRole] = useState(L("Admin account", "Compte admin"));
  useEffect(() => {
    const load = () =>
      void supabase.auth.getUser().then(({ data }) => {
        const m = (data.user?.user_metadata ?? {}) as {
          full_name?: string;
          avatar_url?: string | null;
          job_title?: string;
        };
        const h = (data.user?.email ?? "").split("@")[0];
        if (m.full_name) setWho(m.full_name);
        else if (h) setWho(h.charAt(0).toUpperCase() + h.slice(1).replace(/[._-].*/, ""));
        setAvatar(m.avatar_url ?? null);
        setRole(m.job_title || "");
      });
    load();
    window.addEventListener("tw-profile", load);
    return () => window.removeEventListener("tw-profile", load);
  }, []);
  const initials = who
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const face = avatar ? (
    <img src={avatar} alt="" className="h-full w-full object-cover" />
  ) : (
    initials
  );

  async function signOut() {
    await supabase.auth.signOut();
    clearWorkspace();
    navigate({ to: "/auth" });
  }

  const ws = useWorkspace();
  const main = NAV;
  const account = [
    ...ACCOUNT,
    ...(ws?.isPlatformAdmin
      ? [
          {
            to: "/admin/platform",
            label: "Twino platform",
            fr: "Plateforme Twino",
            icon: IcPlatform,
          } as const,
        ]
      : []),
  ];
  const live = useLive(path);
  const [openSub, setOpenSub] = useState<Record<string, boolean>>({});
  const subClient = useRouterState({
    select: (st) => (st.location.search as { company?: string }).company,
  });

  return (
    <div className="twino min-h-screen bg-[#F1F0EC] text-ink">
      {/* Desktop top bar */}
      <header className="fixed inset-x-0 top-0 z-40 hidden h-16 items-center justify-between bg-[#F1F0EC] pl-5 pr-5 lg:flex xl:pl-7">
        <Link
          to="/admin"
          className="text-[24px]"
          aria-label={L("Twino studio home", "Accueil du studio Twino")}
        >
          <span className="hidden xl:inline-flex">
            <TwinoLogo />
          </span>
          <TwinoMark className="h-8 w-8 xl:hidden" />
        </Link>
        <div className="flex items-center gap-2">
          <CommandSearch
            trigger={(open) => (
              <button
                type="button"
                onClick={open}
                aria-label={L("Search the studio", "Rechercher dans le studio")}
                title={L("Search (⌘K)", "Rechercher (⌘K)")}
                className="group flex h-10 items-center gap-2 rounded-full border border-[#E2E0DA] bg-white pl-3 pr-2 text-ink-2 transition-colors hover:text-ink xl:w-[260px]"
              >
                <Search className="h-[18px] w-[18px] shrink-0" />
                <span className="hidden flex-1 text-left text-[14px] text-slate xl:inline">
                  {L("Search everything", "Tout rechercher")}
                </span>
                <kbd className="hidden rounded-[6px] bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-slate xl:inline">
                  ⌘K
                </kbd>
              </button>
            )}
          />
          <span className="grid h-10 w-10 place-items-center rounded-full border border-[#E2E0DA] bg-white">
            <NotificationBell />
          </span>
          <UserMenu
            who={who}
            role={
              role ||
              (ws
                ? `${L(
                    `${ws.role.charAt(0).toUpperCase()}${ws.role.slice(1)}`,
                    ROLE_FR[ws.role] ?? `${ws.role.charAt(0).toUpperCase()}${ws.role.slice(1)}`,
                  )} · ${ws.org.name}`
                : "")
            }
            face={face}
            onSignOut={signOut}
            platform={!!ws?.isPlatformAdmin}
          />
        </div>
      </header>

      {/* Sidebar: icon rail on lg, full on xl */}
      <aside className="fixed bottom-0 left-0 top-16 z-30 hidden w-[72px] flex-col overflow-y-auto px-3 pb-4 pt-3 lg:flex xl:w-[248px] xl:px-5">
        {(!ws || ws.isAdmin) && (
          <Link
            to="/admin/clients"
            search={{ new: "1" } as never}
            title={L("New client", "Nouveau client")}
            className={pillClass(
              "coral",
              "md",
              "w-full justify-center pl-1 xl:justify-between xl:pl-6",
            )}
          >
            <span className="tw-pill-label relative hidden whitespace-nowrap xl:inline">
              {L("New client", "Nouveau client")}
            </span>
            <PillKnob tone="coral" size="md" icon={Plus} />
          </Link>
        )}

        <p className="mb-2 mt-6 hidden px-3 text-[12px] font-medium text-slate xl:block">
          {L("Workspace", "Espace de travail")}
        </p>
        <nav aria-label="Studio" className="mt-4 space-y-1 xl:mt-0">
          {main.map((n) => {
            const on = isActive(n.to, "exact" in n ? n.exact : false);
            const badge =
              n.to === "/admin/clients"
                ? live.waiting
                : n.to === "/admin/publishing"
                  ? live.ready
                  : 0;
            const sub = SUB[n.to as keyof typeof SUB];
            if (sub) {
              const expanded = on || !!openSub[n.to];
              const listId = `sub-${n.to.split("/").pop()}`;
              const current = on ? subClient : undefined;
              const items: {
                key: string;
                label: string;
                value?: string;
                pic?: string | null;
                all?: boolean;
              }[] = [
                ...live.clients.map((c) => ({
                  key: c.id,
                  label: c.name,
                  value: sub.by === "id" ? c.id : c.slug,
                  pic: c.pic,
                })),
              ];
              return (
                <div key={n.to}>
                  <div className="relative">
                    <NavItem
                      to={n.to}
                      label={L(n.label, n.fr)}
                      icon={n.icon}
                      on={on}
                      badge={badge}
                      badgeTitle={L("approved, not posted yet", "validées, pas encore publiées")}
                    />
                    {live.clients.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOpenSub((m) => ({ ...m, [n.to]: !m[n.to] }))}
                        aria-expanded={expanded}
                        aria-controls={listId}
                        aria-label={
                          expanded
                            ? L(`Hide ${n.label} clients`, `Masquer les clients (${n.fr})`)
                            : L(`Show ${n.label} clients`, `Afficher les clients (${n.fr})`)
                        }
                        className={cn(
                          "absolute top-1/2 hidden h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-slate transition-colors hover:bg-canvas hover:text-ink xl:grid",
                          badge > 0 ? "right-9" : "right-1.5",
                        )}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            expanded && "rotate-180",
                          )}
                        />
                      </button>
                    )}
                  </div>
                  <div
                    id={listId}
                    className={cn(
                      "hidden transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.16,1,.3,1)] xl:grid",
                      expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="ml-[22px] mt-1 max-h-[260px] space-y-0.5 overflow-y-auto border-l border-[#E4E2DC] py-0.5 pl-2.5">
                        {items.map((it, k) => {
                          const sel = on && (current ? current === it.value : !sub.all && k === 0);
                          return (
                            <Link
                              key={it.key}
                              to={n.to}
                              search={(it.all ? {} : { company: it.value }) as never}
                              tabIndex={expanded ? 0 : -1}
                              aria-current={sel ? "page" : undefined}
                              className={cn(
                                "flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-[13px] transition-colors",
                                sel
                                  ? "bg-white font-semibold text-ink shadow-[0_2px_8px_-4px_rgba(34,34,34,0.3)]"
                                  : "text-ink-2 hover:bg-white/70 hover:text-ink",
                              )}
                            >
                              <span
                                className={cn(
                                  "grid h-5 w-5 shrink-0 place-items-center overflow-hidden rounded-full text-[8px] font-bold uppercase",
                                  it.all ? "bg-coral-soft text-coral-text" : "bg-ink text-white",
                                )}
                              >
                                {it.all ? (
                                  <Users className="h-3 w-3" />
                                ) : it.pic ? (
                                  <img src={it.pic} alt="" className="h-full w-full object-cover" />
                                ) : (
                                  it.label.slice(0, 2)
                                )}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{it.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <NavItem
                key={n.to}
                to={n.to}
                label={L(n.label, n.fr)}
                icon={n.icon}
                on={on}
                badge={badge}
                badgeTitle={
                  n.to === "/admin/clients"
                    ? L("posts waiting for review", "publications en attente de validation")
                    : L("approved, not posted yet", "validées, pas encore publiées")
                }
              />
            );
          })}
        </nav>

        {/* Waiting on clients: real pending reviews */}
        <div className="mt-6 hidden rounded-[18px] border border-[#E4E2DC] bg-white p-3.5 xl:block">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink">
              {L("Waiting on clients", "En attente des clients")}
            </p>
            {live.waiting > 0 && (
              <span className="relative flex h-2 w-2" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-coral" />
              </span>
            )}
          </div>
          {live.loading ? (
            <div className="mt-3 space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-[10px] bg-canvas" />
              ))}
            </div>
          ) : live.top.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 text-[13px] text-slate">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-success-soft text-success-ink">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {L("All caught up", "Tout est à jour")}
            </p>
          ) : (
            <ul className="mt-2.5 space-y-1">
              {live.top.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/admin/companies/$slug"
                    params={{ slug: c.slug }}
                    className="flex items-center gap-2.5 rounded-[10px] p-1 transition-colors hover:bg-canvas"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-[10px] font-bold uppercase text-white">
                      {c.pic ? (
                        <img src={c.pic} alt="" className="h-full w-full object-cover" />
                      ) : (
                        c.name.slice(0, 2)
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{c.name}</span>
                    <span className="rounded-full bg-pending-soft px-1.5 text-[11px] font-semibold tabular-nums text-pending-ink">
                      {c.n}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-auto space-y-1 pt-4">
          {account.map((a) => (
            <NavItem
              key={a.to}
              to={a.to}
              label={L(a.label, a.fr)}
              icon={a.icon}
              on={isActive(a.to)}
            />
          ))}
          <button
            type="button"
            onClick={signOut}
            title={L("Log out", "Se déconnecter")}
            className="si-nav group flex h-11 w-full items-center gap-3 rounded-[14px] border border-transparent px-1.5 text-[15px] font-medium text-ink-2 transition-colors hover:bg-white/70 hover:text-ink"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px]">
              <IcLogout className="h-5 w-5" />
            </span>
            <span className="hidden xl:inline">{L("Log out", "Se déconnecter")}</span>
          </button>
        </div>
      </aside>

      {/* Phone/tablet top bar: logo, search, bell, profile */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-white/95 px-4 backdrop-blur-sm lg:hidden">
        <Link
          to="/admin"
          className="text-[24px]"
          aria-label={L("Twino studio home", "Accueil du studio Twino")}
        >
          <TwinoLogo />
        </Link>
        <div className="flex items-center gap-2">
          <CommandSearch
            trigger={(open) => (
              <button
                type="button"
                onClick={open}
                aria-label={L("Search the studio", "Rechercher dans le studio")}
                className="grid h-11 w-11 place-items-center rounded-full border border-mist bg-white text-ink-2"
              >
                <Search className="h-5 w-5" />
              </button>
            )}
          />
          <span className="grid h-11 w-11 place-items-center rounded-full border border-mist bg-white">
            <NotificationBell />
          </span>
          <button
            type="button"
            onClick={() => setMore(true)}
            aria-label={L("Profile and more", "Profil et plus")}
            className="grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-coral-soft font-display text-[15px] font-bold text-coral-text"
          >
            {face}
          </button>
        </div>
      </header>

      <div className="pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-4 lg:pl-[72px] lg:pr-4 lg:pt-16 xl:pl-[248px]">
        <div
          key={path}
          className="tw-page-in min-h-[calc(100vh-56px)] overflow-hidden bg-white lg:min-h-[calc(100vh-80px)] lg:rounded-[24px] lg:border lg:border-[#E4E2DC]"
        >
          <WorkspaceBanner />
          {children}
        </div>
      </div>

      {/* Phone/tablet bottom bar: Home, Calendar, raised Create, Approve, Profile */}
      <nav
        aria-label="Studio"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end border-t border-[#ECEBE7] bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {(
          [
            { to: "/admin", label: L("Home", "Accueil"), icon: IcDashboard, exact: true },
            { to: "/admin/calendar", label: L("Calendar", "Calendrier"), icon: IcCalendar },
            null,
            {
              to: "/admin/clients",
              label: L("Approve", "Valider"),
              icon: ApproveIcon,
              badge: live.waiting,
            },
          ] as const
        ).map((n, i) =>
          n === null ? (
            <Link
              key="create"
              to="/admin/clients"
              search={{ new: "1" } as never}
              aria-label={L("Create a client", "Créer un client")}
              className="flex h-[72px] flex-col items-center justify-end gap-1 pb-2 text-[12px] font-medium text-ink-2"
            >
              <span className="-mt-7 grid h-14 w-14 place-items-center rounded-full bg-ink text-white shadow-[0_12px_24px_-10px_rgba(34,34,34,0.6)] ring-4 ring-white transition-transform active:scale-95">
                <IcPlus className="h-6 w-6" />
              </span>
              {L("Create", "Créer")}
            </Link>
          ) : (
            <Link
              key={n.to + i}
              to={n.to}
              aria-current={isActive(n.to, "exact" in n ? n.exact : false) ? "page" : undefined}
              className={cn(
                "si-nav relative flex h-[72px] flex-col items-center justify-end gap-1 pb-2 text-[12px]",
                isActive(n.to, "exact" in n ? n.exact : false)
                  ? "font-semibold text-ink"
                  : "text-ink-2",
              )}
            >
              <n.icon className="h-6 w-6" />
              {n.label}
              {"badge" in n && n.badge > 0 && (
                <span className="absolute right-[22%] top-3 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral-strong px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {n.badge > 99 ? "99+" : n.badge}
                </span>
              )}
            </Link>
          ),
        )}
        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className={cn(
            "flex h-[72px] flex-col items-center justify-end gap-1 pb-2 text-[12px]",
            more ? "font-semibold text-ink" : "text-ink-2",
          )}
        >
          <UserRound className="h-6 w-6" strokeWidth={1.8} />
          {L("Profile", "Profil")}
        </button>
      </nav>

      {/* Profile sheet */}
      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setMore(false)}>
          <div className="tw-modal-backdrop absolute inset-0 bg-ink/40 backdrop-blur-[2px]" />
          <div
            className="tw-modal absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white p-3 pb-[max(16px,env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-mist" />
            <div className="flex items-center gap-3 px-3 pb-3">
              <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-coral-soft font-display text-[16px] font-bold text-coral-text">
                {face}
              </span>
              <div className="leading-tight">
                <p className="text-[16px] font-semibold text-ink">{who}</p>
                <p className="text-[13px] text-slate">
                  {[role, ws?.org.name].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMore(false)}
                aria-label={L("Close", "Fermer")}
                className="ml-auto grid h-11 w-11 place-items-center rounded-full bg-canvas text-ink-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {NAV.filter((n) => !["/admin", "/admin/calendar"].includes(n.to)).map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMore(false)}
                className="si-nav flex h-12 items-center gap-3 rounded-[14px] px-3 text-[15px] text-ink hover:bg-canvas"
              >
                <n.icon className="h-5 w-5" /> {L(n.label, n.fr)}
              </Link>
            ))}
            {account.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                onClick={() => setMore(false)}
                className="si-nav flex h-12 items-center gap-3 rounded-[14px] px-3 text-[15px] text-ink hover:bg-canvas"
              >
                <a.icon className="h-5 w-5" /> {L(a.label, a.fr)}
              </Link>
            ))}
            <Link
              to="/admin/settings"
              onClick={() => setMore(false)}
              className="flex h-12 items-center gap-3 rounded-[14px] px-3 text-[15px] text-ink hover:bg-canvas"
            >
              <Settings className="h-5 w-5 text-ink-2" /> {L("Profile settings", "Mon profil")}
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="si-nav flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-[15px] text-ink hover:bg-canvas"
            >
              <IcLogout className="h-5 w-5" /> {L("Log out", "Se déconnecter")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NavItem({
  to,
  label,
  icon: Icon,
  on,
  badge = 0,
  badgeTitle,
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  on: boolean;
  badge?: number;
  badgeTitle?: string;
}) {
  return (
    <Link
      to={to}
      aria-current={on ? "page" : undefined}
      title={label}
      className={cn(
        "si-nav group relative flex h-11 items-center gap-3 rounded-[14px] border px-1.5 text-[15px] font-medium transition-[background-color,color,box-shadow] duration-200",
        on
          ? "border-[#E4E2DC] bg-white text-ink shadow-[0_6px_16px_-10px_rgba(34,34,34,0.35)]"
          : "border-transparent text-ink-2 hover:bg-white/70 hover:text-ink",
      )}
    >
      <span
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-200",
          on ? "bg-coral-soft text-ink" : "group-hover:bg-white",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="hidden flex-1 xl:inline">{label}</span>
      {badge > 0 && (
        <span
          title={`${badge} ${badgeTitle ?? ""}`}
          className={cn(
            "absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold tabular-nums xl:static xl:h-5 xl:min-w-5 xl:px-1.5 xl:text-[11px]",
            on ? "bg-ink text-white" : "bg-coral-strong text-white",
          )}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

/** Live sidebar numbers: pending reviews per client and approved-not-posted posts. */
function useLive(path: string) {
  const [live, setLive] = useState<{
    loading: boolean;
    waiting: number;
    ready: number;
    top: { id: string; slug: string; name: string; pic: string | null; n: number }[];
    clients: { id: string; slug: string; name: string; pic: string | null }[];
  }>({ loading: true, waiting: 0, ready: 0, top: [], clients: [] });
  useEffect(() => {
    let alive = true;
    void (async () => {
      const [{ data: pend }, { count: ready }, { data: cs }] = await Promise.all([
        supabase
          .from("posts")
          .select("company_id, companies!inner(archived_at)")
          .eq("status", "pending")
          .is("companies.archived_at", null)
          .limit(5000),
        supabase
          .from("posts")
          .select("id, companies!inner(archived_at)", { count: "exact", head: true })
          .eq("status", "approved")
          .is("companies.archived_at", null),
        supabase
          .from("companies")
          .select("id, slug, name, profile_pic_url")
          .is("archived_at", null)
          .order("name"),
      ]);
      if (!alive) return;
      const per = new Map<string, number>();
      for (const r of (pend ?? []) as { company_id: string }[])
        per.set(r.company_id, (per.get(r.company_id) ?? 0) + 1);
      const top = (
        (cs ?? []) as { id: string; slug: string; name: string; profile_pic_url: string | null }[]
      )
        .filter((c) => per.has(c.id))
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          pic: c.profile_pic_url,
          n: per.get(c.id)!,
        }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 4);
      const clients = (
        (cs ?? []) as { id: string; slug: string; name: string; profile_pic_url: string | null }[]
      ).map((c) => ({ id: c.id, slug: c.slug, name: c.name, pic: c.profile_pic_url }));
      setLive({ loading: false, waiting: pend?.length ?? 0, ready: ready ?? 0, top, clients });
    })();
    return () => {
      alive = false;
    };
  }, [path]);
  return live;
}

function UserMenu({
  who,
  role,
  face,
  onSignOut,
  platform,
}: {
  who: string;
  role: string;
  face: React.ReactNode;
  onSignOut: () => void;
  platform: boolean;
}) {
  const L = useL();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative ml-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-white/70"
      >
        <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-coral-soft font-display text-sm font-bold text-coral-text">
          {face}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[14px] font-semibold text-ink">{who}</span>
          <span className="block text-[12px] text-slate">{role}</span>
        </span>
        <ChevronDown
          className={cn("h-4 w-4 text-ink-2 transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="tw-menu absolute right-0 top-[calc(100%+8px)] w-52 rounded-[16px] border border-[#E4E2DC] bg-white p-1.5 shadow-[var(--shadow-floating)]"
        >
          <Link
            to="/admin/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-[14px] text-ink hover:bg-canvas"
          >
            <Settings className="h-4 w-4 text-slate" /> {L("Profile settings", "Mon profil")}
          </Link>
          {(
            [
              ["/admin/team", L("Team", "Équipe"), Users],
              ["/admin/billing", L("Plan and billing", "Abonnement"), IcBilling],
              ["/admin/workspace", L("Workspace settings", "Espace de travail"), IcGear],
              ...(platform
                ? ([
                    ["/admin/platform", L("Twino platform", "Plateforme Twino"), IcPlatform],
                  ] as const)
                : []),
            ] as const
          ).map(([to, label, Icon]) => (
            <Link
              key={to}
              to={to}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-[14px] text-ink hover:bg-canvas"
            >
              <Icon className="h-4 w-4 text-slate" /> {label}
            </Link>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-[14px] text-ink hover:bg-canvas"
          >
            <LogOut className="h-4 w-4 text-slate" /> {L("Log out", "Se déconnecter")}
          </button>
        </div>
      )}
    </div>
  );
}

function ApproveIcon({ className }: { className?: string }) {
  return <CheckCheck className={className} strokeWidth={1.8} />;
}
