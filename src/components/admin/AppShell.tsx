import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  AtSign,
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
import { TwinoLogo, TwinoMark } from "@/components/twino/logo";
import { ArtSlot } from "@/components/twino/art";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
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

  return (
    <div className="twino min-h-screen bg-[#F7F6F3] text-ink lg:pl-[72px] xl:pl-[248px]">
      {/* Sidebar: icon rail on lg, full on xl */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col overflow-y-auto border-r border-mist bg-white lg:flex xl:w-[248px]">
        <Link
          to="/admin"
          className="flex h-16 shrink-0 items-center px-5 text-[22px] xl:px-6"
          aria-label="Twino studio home"
        >
          <span className="hidden xl:inline-flex">
            <TwinoLogo />
          </span>
          <TwinoMark className="h-8 w-8 xl:hidden" />
        </Link>
        <nav aria-label="Studio" className="flex-1 space-y-1 px-3 py-4">
          {NAV.map((n) => {
            const on = isActive(n.to, "exact" in n ? n.exact : false);
            return (
              <Link
                key={n.to}
                to={n.to}
                aria-current={on ? "page" : undefined}
                title={n.label}
                className={cn(
                  "group flex h-11 items-center gap-3 rounded-[12px] px-3 text-[15px] font-medium transition-colors duration-150",
                  on ? "bg-ink text-white" : "text-ink-2 hover:bg-canvas hover:text-ink",
                )}
              >
                <n.icon
                  className={cn(
                    "h-5 w-5 shrink-0 transition-[color,transform] duration-200",
                    on ? "text-coral" : "text-slate group-hover:-rotate-6 group-hover:text-ink",
                  )}
                  strokeWidth={2}
                />
                <span className="hidden xl:inline">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        {/* promo: send a review link */}
        <div className="mx-3 mb-3 hidden rounded-[20px] bg-canvas p-4 text-center xl:block">
          <div className="mx-auto h-24 w-24 overflow-hidden rounded-[16px]">
            <ArtSlot name="card-share" alt="" fallback={null} />
          </div>
          <p className="mt-3 text-[13px] leading-snug text-ink-2">
            One link per client.
            <br />
            No accounts, no passwords.
          </p>
          <Link to="/admin/clients" className={pillClass("coral", "sm", "mt-3 w-full")}>
            <span className="tw-pill-label relative whitespace-nowrap">Share a review</span>
            <PillKnob tone="coral" size="sm" />
          </Link>
        </div>
        <div className="space-y-1 border-t border-mist px-3 py-4">
          <div className="flex h-11 items-center gap-3 px-1 xl:px-1.5">
            <NotificationBell />
            <span className="hidden text-[15px] text-ink-2 xl:inline">Notifications</span>
          </div>
          <div className="flex items-center gap-3 rounded-[16px] px-1.5 py-2 xl:bg-canvas xl:px-3">
            <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-coral-soft font-display text-sm font-bold text-coral-text xl:grid">
              {who.charAt(0).toUpperCase()}
            </span>
            <div className="hidden min-w-0 flex-1 leading-tight xl:block">
              <p className="text-[12px] text-slate">{greeting()}</p>
              <p className="truncate text-[14px] font-semibold text-ink">{who}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-slate transition-colors hover:bg-white hover:text-ink"
            >
              <LogOut className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>

      {/* Phone/tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-mist bg-white/95 px-4 backdrop-blur-sm lg:hidden">
        <Link to="/admin" className="text-[22px]" aria-label="Twino studio home">
          <TwinoLogo />
        </Link>
        <NotificationBell />
      </header>

      <div key={path} className="tw-page-in pb-20 lg:pb-0">
        {children}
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
