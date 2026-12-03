import { useEffect, useMemo, useRef, useState } from "react";
import {
  IcAdmins,
  IcCalendar,
  IcClients,
  IcConnect,
  IcDashboard,
  IcPlus,
  IcPublishing,
  IcSocial,
  IcWorkspace,
} from "./StudioIcons";
import { useNavigate } from "@tanstack/react-router";
import { CornerDownLeft, FileImage, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { ApprovalStatus, Platform } from "@/lib/types";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { cn } from "@/lib/utils";
import { useL } from "@/lib/i18n";

type Hit = {
  id: string;
  group: "Pages" | "Actions" | "Clients" | "Posts";
  label: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  platform?: Platform;
  thumb?: string | null;
  run: () => void;
};

type ClientRow = {
  id: string;
  name: string;
  slug: string;
  category: string | null;
  profile_pic_url: string | null;
};
type PostRow = {
  id: string;
  caption: string | null;
  platform: Platform;
  post_type: string;
  status: ApprovalStatus;
  media_url: string | null;
  media_type: string | null;
  company_id: string;
};

const STATUS_WORD: Record<ApprovalStatus, { en: string; fr: string }> = {
  pending: { en: "Waiting", fr: "En attente" },
  approved: { en: "Approved", fr: "Validé" },
  rejected: { en: "Changes asked", fr: "Modifications demandées" },
  posted: { en: "Posted", fr: "Publié" },
};

const GROUP_FR: Record<Hit["group"], string> = {
  Pages: "Pages",
  Actions: "Actions",
  Clients: "Clients",
  Posts: "Publications",
};

/** Studio-wide search: pages, actions, clients and posts. ⌘K, Ctrl+K or "/" opens it. */
export function CommandSearch({ trigger }: { trigger: (open: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {trigger(() => setOpen(true))}
      {open && <Palette onClose={() => setOpen(false)} />}
    </>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const L = useL();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    input.current?.focus();
    void supabase
      .from("companies")
      .select("id, name, slug, category, profile_pic_url")
      .order("name")
      .then(({ data }) => setClients((data ?? []) as ClientRow[]));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  // Posts: search captions on the server, debounced.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setPosts([]);
      return;
    }
    const t = window.setTimeout(async () => {
      const { data } = await supabase
        .from("posts")
        .select("id, caption, platform, post_type, status, media_url, media_type, company_id")
        .ilike("caption", `%${term.replace(/[%_]/g, "")}%`)
        .order("created_at", { ascending: false })
        .limit(8);
      setPosts((data ?? []) as PostRow[]);
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const go = (fn: () => void) => () => {
    onClose();
    fn();
  };

  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();
    const match = (...xs: (string | null | undefined)[]) =>
      !term || xs.some((x) => x?.toLowerCase().includes(term));
    const slugOf = new Map(clients.map((c) => [c.id, c]));

    const pages: Hit[] = (
      [
        ["Dashboard", "Tableau de bord", "/admin", IcDashboard],
        ["Clients", "Clients", "/admin/clients", IcClients],
        ["Publishing", "Publication", "/admin/publishing", IcPublishing],
        ["Calendar", "Calendrier", "/admin/calendar", IcCalendar],
        ["Connect", "Connecter", "/admin/connect", IcConnect],
        ["Social accounts", "Comptes sociaux", "/admin/social-accounts", IcSocial],
        ["Admins", "Admins", "/admin/superadmins", IcAdmins],
      ] as const
    )
      .filter(([en, fr]) => match(L(en, fr)))
      .map(([en, fr, to, icon]) => ({
        id: `page:${to}`,
        group: "Pages",
        label: L(en, fr),
        icon,
        run: go(() => navigate({ to })),
      }));

    const actions: Hit[] = [
      {
        id: "act:new",
        group: "Actions" as const,
        label: L("New client", "Nouveau client"),
        hint: L("Create a workspace", "Créer un espace de travail"),
        icon: IcPlus,
        run: go(() => {
          window.location.href = "/admin/clients?new=1";
        }),
      },
      {
        id: "act:connect",
        group: "Actions" as const,
        label: L("Connect a social account", "Connecter un compte social"),
        icon: IcConnect,
        run: go(() => navigate({ to: "/admin/connect" })),
      },
    ].filter((a) => match(a.label, a.hint));

    const cl: Hit[] = clients
      .filter((c) => match(c.name, c.slug, c.category))
      .slice(0, term ? 8 : 5)
      .flatMap((c) => {
        const base: Hit = {
          id: `client:${c.id}`,
          group: "Clients",
          label: c.name,
          hint: `/c/${c.slug}${c.category ? ` · ${c.category}` : ""}`,
          thumb: c.profile_pic_url,
          icon: IcWorkspace,
          run: go(() => navigate({ to: "/admin/companies/$slug", params: { slug: c.slug } })),
        };
        // With a query, offer the client's analytics too.
        return term
          ? [
              base,
              {
                id: `client-an:${c.id}`,
                group: "Clients" as const,
                label: L(`${c.name} analytics`, `Statistiques de ${c.name}`),
                icon: IcDashboard,
                run: go(() =>
                  navigate({
                    to: "/admin/companies/$slug",
                    params: { slug: c.slug },
                    search: { tab: "analytics" },
                  }),
                ),
              },
            ]
          : [base];
      });

    const ps: Hit[] = posts.map((p) => {
      const c = slugOf.get(p.company_id);
      return {
        id: `post:${p.id}`,
        group: "Posts",
        label: p.caption?.split("\n")[0] || L("Untitled post", "Publication sans titre"),
        hint: `${c?.name ?? "Client"} · ${p.post_type} · ${L(STATUS_WORD[p.status].en, STATUS_WORD[p.status].fr)}`,
        platform: p.platform,
        thumb: p.media_type === "video" ? null : p.media_url,
        icon: FileImage,
        run: go(() => c && navigate({ to: "/admin/companies/$slug", params: { slug: c.slug } })),
      };
    });

    return [...actions, ...pages, ...cl, ...ps];
  }, [q, clients, posts, navigate, L]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(hits.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      hits[active]?.run();
    }
  }

  let i = -1;
  const groups = ["Actions", "Pages", "Clients", "Posts"] as const;

  return (
    <div
      className="tw-modal-backdrop fixed inset-0 z-[70] flex items-start justify-center bg-ink/40 p-3 pt-[10vh] backdrop-blur-[3px]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={L("Search the studio", "Rechercher dans le studio")}
        className="tw-modal flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_30px_80px_-20px_rgba(34,34,34,0.5)]"
        onKeyDown={onKey}
      >
        <div className="flex items-center gap-3 border-b border-[#F0EFEB] px-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-coral-soft text-coral-text">
            <Search className="h-[18px] w-[18px]" />
          </span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L(
              "Search clients, posts, pages…",
              "Rechercher un client, une publication, une page…",
            )}
            aria-label={L("Search", "Rechercher")}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-results"
            aria-activedescendant={hits[active] ? `cmd-${hits[active].id}` : undefined}
            style={{ outline: "none" }}
            className="tw-bare h-16 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-slate"
          />
          <kbd className="hidden rounded-[6px] border border-mist px-1.5 py-0.5 font-mono text-[11px] text-slate sm:block">
            Esc
          </kbd>
        </div>

        <ul
          ref={list}
          id="cmd-results"
          role="listbox"
          className="min-h-0 flex-1 overflow-y-auto p-2"
        >
          {hits.length === 0 && (
            <li className="px-4 py-10 text-center text-[14px] text-slate">
              {L(<>Nothing matches &ldquo;{q}&rdquo;.</>, <>Aucun résultat pour « {q} ».</>)}
            </li>
          )}
          {groups.map((g) => {
            const items = hits.filter((h) => h.group === g);
            if (!items.length) return null;
            return (
              <li key={g} role="presentation">
                <p className="px-3 pb-1.5 pt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate">
                  {L(g, GROUP_FR[g])}
                </p>
                <ul role="presentation">
                  {items.map((h) => {
                    i += 1;
                    const idx = i;
                    const on = idx === active;
                    const Icon = h.icon;
                    return (
                      <li
                        key={h.id}
                        id={`cmd-${h.id}`}
                        role="option"
                        aria-selected={on}
                        data-i={idx}
                        onMouseMove={() => setActive(idx)}
                        onClick={h.run}
                        className={cn(
                          "relative flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2 transition-colors",
                          on ? "bg-coral-soft/70" : "",
                        )}
                      >
                        <span
                          className={cn(
                            "si-nav relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[12px] border text-ink transition-colors",
                            on ? "border-coral/30 bg-white" : "border-[#ECEBE7] bg-white",
                          )}
                        >
                          {h.thumb ? (
                            <img src={h.thumb} alt="" className="h-full w-full object-cover" />
                          ) : (
                            Icon && <Icon className="h-5 w-5" />
                          )}
                          {h.platform && (
                            <span className="absolute bottom-0.5 right-0.5 grid h-4 w-4 place-items-center rounded-full bg-white">
                              <PlatformIcon platform={h.platform} className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[14px] font-medium text-ink">
                            {h.label}
                          </span>
                          {h.hint && (
                            <span className="block truncate text-[12px] text-slate">{h.hint}</span>
                          )}
                        </span>
                        {on && (
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-coral-text shadow-[var(--shadow-card)]">
                            <CornerDownLeft className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-4 border-t border-[#F0EFEB] bg-[#FCFCFB] px-5 py-2.5 text-[12px] text-slate">
          <span>
            <kbd className="font-mono">↑↓</kbd> {L("to move", "pour naviguer")}
          </span>
          <span>
            <kbd className="font-mono">Enter</kbd> {L("to open", "pour ouvrir")}
          </span>
          <span className="ml-auto hidden sm:inline">
            <kbd className="font-mono">⌘K</kbd> {L("anywhere", "partout")}
          </span>
        </div>
      </div>
    </div>
  );
}
