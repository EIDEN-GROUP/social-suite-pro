import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  AtSign,
  ChevronDown,
  Plus,
  Search,
  Building2,
  CalendarDays,
  LogOut,
  MoreHorizontal,
  Plug,
  Send,
  ShieldCheck,
  LayoutDashboard,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { NotificationBell } from "@/components/NotificationBell";
import { CommandSearch } from "./CommandSearch";
import { TwinoLogo, TwinoMark } from "@/components/twino/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/clients", label: "Clients", icon: Building2 },
  { to: "/admin/publishing", label: "Publishing", icon: Send },
  { to: "/admin/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/admin/connect", label: "Connect", icon: Plug },
  { to: "/admin/social-accounts", label: "Social accounts", icon: AtSign },
  { to: "/admin/superadmins", label: "Admins", icon: ShieldCheck },
] as const;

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
  const navigate = useNavigate();
  const isActive = useActive();
  const [more, setMore] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setMore(false), [path]);

  const [who, setWho] = useState("Studio");
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const h = (data.user?.email ?? "").split("@")[0];
      if (h) setWho(h.charAt(0).toUpperCase() + h.slice(1).replace(/[._-].*/, ""));
    });
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  }

  const main = NAV.filter((n) => n.to !== "/admin/superadmins");
  const adminsOn = isActive("/admin/superadmins");

  return (
    <div className="twino min-h-screen bg-[#F1F0EC] text-ink">
      {/* Desktop top bar */}
      <header className="fixed inset-x-0 top-0 z-40 hidden h-16 items-center justify-between bg-[#F1F0EC] pl-5 pr-5 lg:flex xl:pl-7">
        <Link to="/admin" className="text-[24px]" aria-label="Twino studio home">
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
                aria-label="Search the studio"
                title="Search (⌘K)"
                className="group flex h-10 items-center gap-2 rounded-full border border-[#E2E0DA] bg-white pl-3 pr-2 text-ink-2 transition-colors hover:text-ink xl:w-[260px]"
              >
                <Search className="h-[18px] w-[18px] shrink-0" />
                <span className="hidden flex-1 text-left text-[14px] text-slate xl:inline">
                  Search everything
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
          <UserMenu who={who} onSignOut={signOut} />
        </div>
      </header>

      {/* Sidebar: icon rail on lg, full on xl */}
      <aside className="fixed bottom-0 left-0 top-16 z-30 hidden w-[72px] flex-col overflow-y-auto px-3 pb-4 pt-3 lg:flex xl:w-[248px] xl:px-5">
        <Link
          to="/admin/clients"
          search={{ new: "1" } as never}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-coral-strong text-[15px] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(212,61,26,0.8)] transition-[background-color,transform] hover:bg-coral-hover active:scale-[0.98]"
          title="New client"
        >
          <Plus className="h-5 w-5" />
          <span className="hidden xl:inline">New client</span>
        </Link>
        <nav aria-label="Studio" className="mt-6 flex-1 space-y-1.5">
          {main.map((n) => {
            const on = isActive(n.to, "exact" in n ? n.exact : false);
            return <NavItem key={n.to} to={n.to} label={n.label} icon={n.icon} on={on} />;
          })}
        </nav>
        <div className="space-y-1.5 pt-4">
          <NavItem to="/admin/superadmins" label="Admins" icon={ShieldCheck} on={adminsOn} />
          <button
            type="button"
            onClick={signOut}
            title="Log out"
            className="group flex h-11 w-full items-center gap-3 rounded-[12px] border border-transparent px-3 text-[15px] font-medium text-ink-2 transition-colors hover:bg-white/60 hover:text-ink"
          >
            <LogOut className="h-5 w-5 shrink-0" strokeWidth={2} />
            <span className="hidden xl:inline">Log out</span>
          </button>
        </div>
      </aside>

      {/* Phone/tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-mist bg-white/95 px-4 backdrop-blur-sm lg:hidden">
        <Link to="/admin" className="text-[22px]" aria-label="Twino studio home">
          <TwinoLogo />
        </Link>
        <div className="flex items-center gap-1">
          <CommandSearch
            trigger={(open) => (
              <button
                type="button"
                onClick={open}
                aria-label="Search the studio"
                className="grid h-10 w-10 place-items-center rounded-full text-ink-2 hover:bg-canvas"
              >
                <Search className="h-5 w-5" />
              </button>
            )}
          />
          <NotificationBell />
        </div>
      </header>

      <div className="pb-20 lg:pb-4 lg:pl-[72px] lg:pr-4 lg:pt-16 xl:pl-[248px]">
        <div
          key={path}
          className="tw-page-in min-h-[calc(100vh-56px)] bg-white lg:min-h-[calc(100vh-80px)] lg:rounded-[24px] lg:border lg:border-[#E4E2DC]"
        >
          {children}
        </div>
      </div>

      {/* Phone/tablet bottom bar */}
      <nav
        aria-label="Studio"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-mist bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.slice(0, 4).map((n) => {
          const on = isActive(n.to, "exact" in n ? n.exact : false);
          return (
            <Link
              key={n.to}
              to={n.to}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
                on ? "font-semibold text-ink" : "text-slate",
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-12 place-items-center rounded-full transition-colors duration-200",
                  on ? "bg-ink text-coral" : "",
                )}
              >
                <n.icon className="h-5 w-5" strokeWidth={2} />
              </span>
              {n.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className={cn(
            "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
            more ? "font-semibold text-ink" : "text-slate",
          )}
        >
          {more ? <X className="h-5 w-5" /> : <MoreHorizontal className="h-5 w-5" />}
          More
        </button>
      </nav>
      {more && (
        <div className="tw-menu fixed inset-x-3 bottom-[76px] z-40 rounded-[20px] border border-mist bg-white p-2 shadow-[var(--shadow-floating)] lg:hidden">
          {NAV.slice(4).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="flex h-12 items-center gap-3 rounded-[12px] px-3 text-[15px] text-ink hover:bg-canvas"
            >
              <n.icon className="h-5 w-5 text-slate" strokeWidth={2} /> {n.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="flex h-12 w-full items-center gap-3 rounded-[12px] px-3 text-[15px] text-ink hover:bg-canvas"
          >
            <LogOut className="h-5 w-5 text-slate" strokeWidth={2} /> Sign out
          </button>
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
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  on: boolean;
}) {
  return (
    <Link
      to={to}
      aria-current={on ? "page" : undefined}
      title={label}
      className={cn(
        "group flex h-11 items-center gap-3 rounded-[12px] border px-3 text-[15px] font-medium transition-colors duration-150",
        on
          ? "border-[#E2E0DA] bg-white text-ink shadow-[0_1px_2px_rgba(34,34,34,0.05)]"
          : "border-transparent text-ink-2 hover:bg-white/60 hover:text-ink",
      )}
    >
      <Icon
        className={cn(
          "h-5 w-5 shrink-0 transition-[color,transform] duration-200",
          on ? "text-coral-strong" : "group-hover:-rotate-6",
        )}
        strokeWidth={2}
      />
      <span className="hidden xl:inline">{label}</span>
    </Link>
  );
}

function UserMenu({ who, onSignOut }: { who: string; onSignOut: () => void }) {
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
        <span className="grid h-9 w-9 place-items-center rounded-full bg-coral-soft font-display text-sm font-bold text-coral-text">
          {who.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[14px] font-semibold text-ink">{who}</span>
          <span className="block text-[12px] text-slate">Admin account</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-ink-2 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="menu"
          className="tw-menu absolute right-0 top-[calc(100%+8px)] w-52 rounded-[16px] border border-[#E4E2DC] bg-white p-1.5 shadow-[var(--shadow-floating)]"
        >
          <Link
            to="/admin/superadmins"
            role="menuitem"
            className="flex h-10 items-center gap-2.5 rounded-[10px] px-3 text-[14px] text-ink hover:bg-canvas"
          >
            <ShieldCheck className="h-4 w-4 text-slate" /> Admins
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="flex h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-[14px] text-ink hover:bg-canvas"
          >
            <LogOut className="h-4 w-4 text-slate" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
