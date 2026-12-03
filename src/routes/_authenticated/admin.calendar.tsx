import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientDot, Dropdown } from "@/components/admin/Dropdown";
import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { toastError } from "@/components/admin/PlanGate";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GripVertical,
  PanelRight,
  Play,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { supabase } from "@/integrations/supabase/client";
import type { Company, Platform, Post } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import { Media } from "@/components/Media";
import { intlTag, useL, useLocale, type Locale } from "@/lib/i18n";

/** Month and weekday names come from Intl, in the reader's language. */
const fmtDate = (d: Date, locale: Locale, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(intlTag(locale), opts).format(d);
/** Sentence case for French names used as headings ("décembre" → "Décembre"). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const POST_TYPE_FR: Record<string, string> = {
  post: "publication",
  reel: "reel",
  story: "story",
  carousel: "carrousel",
};

export const Route = createFileRoute("/_authenticated/admin/calendar")({
  validateSearch: (search: Record<string, unknown>): { company?: string } => ({
    company: typeof search.company === "string" && search.company ? search.company : undefined,
  }),
  component: PostedCalendarPage,
});

type CompanyLite = Pick<Company, "id" | "slug" | "name" | "accent_color">;
type PostedPost = Post & { posted_at: string };

const PLATFORM_DOT: Record<Platform, string> = {
  instagram: "bg-pink-500",
  tiktok: "bg-teal-500",
  facebook: "bg-blue-600",
  twitter: "bg-neutral-800",
  linkedin: "bg-sky-600",
};

const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

function PostedCalendarPage() {
  // /admin/calendar?company=<slug> locks the calendar to a single company.
  const { company: scopedSlug } = Route.useSearch();
  const L = useL();
  const locale = useLocale();
  const [companies, setCompanies] = useState<CompanyLite[]>([]);
  const [posts, setPosts] = useState<PostedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState<Date>(() => new Date());
  const [companyId, setCompanyId] = useState<string>("all");
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [dragging, setDragging] = useState<PostedPost | null>(null);
  const [panel, setPanel] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );

  useEffect(() => {
    (async () => {
      const [{ data: cs }, { data: ps }] = await Promise.all([
        supabase.from("companies").select("id, slug, name, accent_color").order("name"),
        supabase
          .from("posts")
          .select("*")
          .eq("status", "posted")
          .not("posted_at", "is", null)
          .order("posted_at", { ascending: true }),
      ]);
      setCompanies((cs ?? []) as CompanyLite[]);
      setPosts(
        (ps ?? []).map((p) => ({
          ...(p as unknown as Post),
          extra_media: Array.isArray(p.extra_media) ? (p.extra_media as string[]) : [],
        })) as PostedPost[],
      );
      setLoading(false);
    })();
  }, []);

  const postIdOf = (dragId: unknown) => String(dragId).replace(/^(cell|card):/, "");

  function onDragStart(e: DragStartEvent) {
    setDragging(posts.find((p) => p.id === postIdOf(e.active.id)) ?? null);
  }

  /** Dropping on another day moves the post's posted date there and keeps its time of day. */
  async function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    if (!e.over) return;
    const post = posts.find((p) => p.id === postIdOf(e.active.id));
    if (!post) return;
    const [y, m, d] = String(e.over.id).split("-").map(Number);
    if (!y || !m || !d) return;
    const old = new Date(post.posted_at);
    if (dayKey(old) === String(e.over.id)) return;
    const next = new Date(y, m - 1, d, old.getHours(), old.getMinutes(), old.getSeconds());
    const nextIso = next.toISOString();

    const previous = post.posted_at;
    setPosts((ps) => ps.map((p) => (p.id === post.id ? { ...p, posted_at: nextIso } : p)));
    setSelectedDay(next);
    const { error } = await supabase.from("posts").update({ posted_at: nextIso }).eq("id", post.id);
    if (error) {
      setPosts((ps) => ps.map((p) => (p.id === post.id ? { ...p, posted_at: previous } : p)));
      toastError(error);
      return;
    }
    toast.success(
      L(
        `Moved to ${format(next, "EEE, MMM d")}`,
        `Déplacée au ${fmtDate(next, locale, { weekday: "short", day: "numeric", month: "short" })}`,
      ),
    );
  }

  const companyById = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const scoped = scopedSlug ? companies.find((c) => c.slug === scopedSlug) : undefined;
  // While a scoped company is still loading/unknown, show nothing rather than everyone's posts.
  const activeCompanyId = scopedSlug ? (scoped?.id ?? "none") : companyId;

  const filtered = useMemo(
    () =>
      posts.filter(
        (p) =>
          (activeCompanyId === "all" || p.company_id === activeCompanyId) &&
          (platform === "all" || p.platform === platform),
      ),
    [posts, activeCompanyId, platform],
  );

  const byDay = useMemo(() => {
    const m = new Map<string, PostedPost[]>();
    for (const p of filtered) {
      const k = dayKey(new Date(p.posted_at));
      const list = m.get(k);
      if (list) list.push(p);
      else m.set(k, [p]);
    }
    return m;
  }, [filtered]);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(month, { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  );

  const monthPosts = filtered.filter((p) => isSameMonth(new Date(p.posted_at), month));
  const monthPostsAll = posts.filter(
    (p) =>
      (activeCompanyId === "all" || p.company_id === activeCompanyId) &&
      isSameMonth(new Date(p.posted_at), month),
  );
  const dayPosts = byDay.get(dayKey(selectedDay)) ?? [];

  const weeks = days.length / 7;

  return (
    <main className="studio-page min-h-screen pb-10">
      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
      >
        <div className="px-4 pt-6 sm:px-6">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <button
                  aria-label={L("Previous month", "Mois précédent")}
                  onClick={() => setMonth(addMonths(month, -1))}
                  className={ROUND}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  aria-label={L("Next month", "Mois suivant")}
                  onClick={() => setMonth(addMonths(month, 1))}
                  className={ROUND}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="leading-tight">
                <h1 className="font-display text-[1.9rem] leading-none tracking-[-0.03em] text-ink sm:text-[2.3rem]">
                  {cap(fmtDate(month, locale, { month: "long" }))}{" "}
                  <span className="text-coral-text">{format(month, "yyyy")}</span>
                </h1>
                <p className="mt-1 text-[13px] text-slate">
                  {scopedSlug && scoped ? `${scoped.name} · ` : ""}
                  {L(
                    `${monthPosts.length} posted this month`,
                    `${monthPosts.length} publiée${monthPosts.length > 1 ? "s" : ""} ce mois-ci`,
                  )}
                </p>
              </div>
              <button
                onClick={() => {
                  setMonth(startOfMonth(new Date()));
                  setSelectedDay(new Date());
                }}
                className="ml-1 h-10 rounded-full bg-coral-strong px-4 text-[14px] font-semibold text-white transition-colors hover:bg-coral-hover"
              >
                {L("Today", "Aujourd’hui")}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scopedSlug ? (
                <Link
                  to="/admin/companies/$slug"
                  params={{ slug: scopedSlug }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4E2DD] bg-white px-4 text-[14px] text-ink transition-colors hover:border-ink/30"
                >
                  <ChevronLeft className="h-4 w-4" /> {scoped?.name ?? L("Client", "Client")}
                </Link>
              ) : (
                <Dropdown
                  label={L("Client", "Client")}
                  value={companyId}
                  onChange={setCompanyId}
                  align="right"
                  options={[
                    { value: "all", label: L("All clients", "Tous les clients") },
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
              )}
              <button
                onClick={() => setPanel((v) => !v)}
                aria-pressed={panel}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors",
                  panel
                    ? "bg-ink text-white"
                    : "border border-[#E4E2DD] bg-white text-ink hover:border-ink/30",
                )}
              >
                <PanelRight className="h-4 w-4" /> {L("Day details", "Détail du jour")}
              </button>
            </div>
          </div>

          {/* Platform filter */}
          <div
            role="group"
            aria-label={L("Platform", "Plateforme")}
            className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
          >
            <button
              aria-pressed={platform === "all"}
              onClick={() => setPlatform("all")}
              className={chip(platform === "all")}
            >
              {L("All", "Toutes")}
              <span className={count(platform === "all")}>{monthPosts.length}</span>
            </button>
            {PLATFORMS.map((pf) => {
              const n = monthPostsAll.filter((p) => p.platform === pf.id).length;
              return (
                <button
                  key={pf.id}
                  aria-pressed={platform === pf.id}
                  onClick={() => setPlatform(platform === pf.id ? "all" : pf.id)}
                  className={chip(platform === pf.id)}
                >
                  <PlatformIcon platform={pf.id} className="h-4 w-4" />
                  {pf.label}
                  <span className={count(platform === pf.id)}>{n}</span>
                </button>
              );
            })}
          </div>

          <div
            className={cn(
              "mt-4 grid grid-cols-1 gap-5",
              panel && "xl:grid-cols-[minmax(0,1fr)_340px]",
            )}
          >
            {/* Month grid */}
            <section className="min-w-0 overflow-hidden rounded-[20px] border border-[#ECEBE7] bg-white">
              <div className="grid grid-cols-7 border-b border-[#ECEBE7] bg-[#FCFCFB]">
                {/* Same Monday-first order as the grid below; names from Intl. */}
                {days.slice(0, 7).map((wd) => (
                  <div
                    key={wd.getDay()}
                    className="px-2 py-2.5 text-center text-[12px] font-semibold text-slate sm:px-3 sm:text-left"
                  >
                    {cap(fmtDate(wd, locale, { weekday: "short" }))}
                  </div>
                ))}
              </div>
              <div
                className="grid grid-cols-7 lg:h-[max(640px,calc(100vh-300px))]"
                style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}
              >
                {days.map((day, i) => {
                  const list = byDay.get(dayKey(day)) ?? [];
                  return (
                    <DayCell
                      key={day.toISOString()}
                      day={day}
                      active={isSameDay(day, selectedDay)}
                      inMonth={isSameMonth(day, month)}
                      edgeRight={i % 7 === 6}
                      edgeBottom={i >= days.length - 7}
                      onSelect={() => {
                        setSelectedDay(day);
                        setPanel(true);
                      }}
                    >
                      <span
                        className={cn(
                          "inline-flex h-7 min-w-7 items-center justify-center self-start rounded-full px-1 text-[13px] tabular-nums",
                          isToday(day) ? "bg-coral-strong font-semibold text-white" : "font-medium",
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      {list.length > 0 && (
                        <>
                          {/* phones: dots */}
                          <span className="mt-1 flex flex-wrap gap-0.5 px-1 sm:hidden">
                            {list.slice(0, 6).map((p) => (
                              <span
                                key={p.id}
                                className={`h-1.5 w-1.5 rounded-full ${PLATFORM_DOT[p.platform]}`}
                              />
                            ))}
                          </span>
                          {/* desktop: draggable post chips */}
                          <span className="mt-1 hidden min-h-0 flex-col gap-1 sm:flex">
                            {list.slice(0, 3).map((p) => (
                              <DragHandle key={p.id} dragId={`cell:${p.id}`} className="block">
                                <span className="flex items-center gap-1.5 rounded-[10px] bg-canvas p-1 pr-2 text-[12px] text-ink transition-colors hover:bg-coral-soft">
                                  <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-[7px] bg-white">
                                    <Media post={p} className="h-full w-full object-cover" />
                                  </span>
                                  <PlatformIcon
                                    platform={p.platform}
                                    className="h-3 w-3 shrink-0"
                                  />
                                  <span className="shrink-0 tabular-nums text-slate">
                                    {format(new Date(p.posted_at), "HH:mm")}
                                  </span>
                                  <span className="min-w-0 truncate font-medium">
                                    {companyById.get(p.company_id)?.name ?? ""}
                                  </span>
                                </span>
                              </DragHandle>
                            ))}
                            {list.length > 3 && (
                              <span className="px-1.5 text-[12px] font-semibold text-coral-text">
                                {L(`+${list.length - 3} more`, `+${list.length - 3} autres`)}
                              </span>
                            )}
                          </span>
                        </>
                      )}
                    </DayCell>
                  );
                })}
              </div>
            </section>

            {/* Day details */}
            {panel && (
              <aside className="xl:sticky xl:top-6 xl:self-start">
                <div className="overflow-hidden rounded-[20px] border border-[#ECEBE7] bg-white">
                  <div className="flex items-start justify-between gap-3 bg-[#FFE3D8] p-5">
                    <div>
                      <p className="text-[13px] font-medium text-ink-2">
                        {cap(fmtDate(selectedDay, locale, { weekday: "long" }))}
                      </p>
                      <p className="mt-1 flex items-baseline gap-2 font-display text-ink">
                        <span className="text-[3.2rem] leading-none">
                          {format(selectedDay, "d")}
                        </span>
                        <span className="text-[1.1rem]">
                          {fmtDate(selectedDay, locale, { month: "long", year: "numeric" })}
                        </span>
                      </p>
                      <p className="mt-2 text-[13px] text-ink-2">
                        {dayPosts.length === 0
                          ? L("Nothing posted this day", "Rien de publié ce jour-là")
                          : L(
                              `${dayPosts.length} post${dayPosts.length > 1 ? "s" : ""} went live`,
                              `${dayPosts.length} publication${dayPosts.length > 1 ? "s" : ""} mise${dayPosts.length > 1 ? "s" : ""} en ligne`,
                            )}
                      </p>
                    </div>
                    <button
                      onClick={() => setPanel(false)}
                      aria-label={L("Hide day details", "Masquer le détail du jour")}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/70 text-ink-2 transition-colors hover:bg-white hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ul className="max-h-[calc(100vh-320px)] space-y-2 overflow-y-auto p-3">
                    {dayPosts.length === 0 && (
                      <li className="rounded-[16px] bg-canvas p-6 text-center text-[13px] text-slate">
                        {L(
                          "Pick a day with posts to see what went live.",
                          "Choisissez un jour avec des publications pour voir ce qui a été mis en ligne.",
                        )}
                      </li>
                    )}
                    {dayPosts.map((p) => {
                      const c = companyById.get(p.company_id);
                      return (
                        <li key={p.id} className="flex gap-3 rounded-[16px] bg-canvas p-2.5">
                          <DragHandle
                            dragId={`card:${p.id}`}
                            className="h-[72px] w-[72px] shrink-0"
                          >
                            <div className="relative h-[72px] w-[72px] overflow-hidden rounded-[12px] bg-white">
                              <Media post={p} className="h-full w-full object-cover" />
                              {(p.post_type === "reel" || p.media_type === "video") && (
                                <Play className="absolute right-1 top-1 h-3 w-3 fill-white text-white drop-shadow" />
                              )}
                              <GripVertical className="absolute bottom-1 left-1 h-3.5 w-3.5 text-white drop-shadow" />
                            </div>
                          </DragHandle>
                          <div className="min-w-0 flex-1 py-0.5 leading-tight">
                            <p className="truncate text-[14px] font-semibold text-ink">
                              {c?.name ?? L("Client", "Client")}
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-[12px] capitalize text-slate">
                              <PlatformIcon platform={p.platform} className="h-3 w-3" />
                              {p.platform === "twitter" ? "X" : p.platform} ·{" "}
                              {L(p.post_type, POST_TYPE_FR[p.post_type] ?? p.post_type)} ·{" "}
                              {format(new Date(p.posted_at), "HH:mm")}
                            </p>
                            {p.caption && (
                              <p className="mt-1 line-clamp-1 text-[12px] text-ink-2">
                                {p.caption}
                              </p>
                            )}
                            <div className="mt-2 flex items-center gap-1.5">
                              {p.post_url ? (
                                <a
                                  href={p.post_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-semibold text-ink transition-colors hover:bg-coral-soft hover:text-coral-text"
                                >
                                  {L("Live post", "En ligne")} <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="text-[12px] text-slate">
                                  {L("No link saved", "Aucun lien enregistré")}
                                </span>
                              )}
                              {c && (
                                <Link
                                  to="/admin/companies/$slug"
                                  params={{ slug: c.slug }}
                                  className="inline-flex h-7 items-center rounded-full bg-white px-2.5 text-[12px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
                                >
                                  {L("Manage", "Gérer")}
                                </Link>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </aside>
            )}
          </div>
          <p className="mt-3 text-[12px] text-slate">
            {loading
              ? L("Loading…", "Chargement…")
              : L(
                  "Drag a post onto another day to change its posted date. The time stays the same.",
                  "Glissez une publication sur un autre jour pour changer sa date de mise en ligne. L’heure reste la même.",
                )}
          </p>
        </div>
        <DragOverlay dropAnimation={null}>
          {dragging && (
            <div className="h-16 w-16 rotate-[-6deg] overflow-hidden rounded-[16px] bg-white shadow-[0_24px_40px_-16px_rgba(34,34,34,0.55)] ring-4 ring-coral">
              <Media post={dragging} className="h-full w-full object-cover" />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </main>
  );
}

const ROUND =
  "grid h-10 w-10 place-items-center rounded-full border border-[#E4E2DD] bg-white text-ink transition-colors hover:bg-ink hover:text-white";

function chip(on: boolean) {
  return cn(
    "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors duration-200",
    on ? "bg-ink text-white" : "border border-[#E4E2DD] bg-white text-ink-2 hover:text-ink",
  );
}
function count(on: boolean) {
  return cn(
    "min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums",
    on ? "bg-white/15 text-white" : "bg-canvas text-ink-2",
  );
}

function DayCell({
  day,
  active,
  inMonth,
  edgeRight,
  edgeBottom,
  onSelect,
  children,
}: {
  day: Date;
  active: boolean;
  inMonth: boolean;
  edgeRight: boolean;
  edgeBottom: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const locale = useLocale();
  const { setNodeRef, isOver } = useDroppable({ id: dayKey(day) });
  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-label={fmtDate(day, locale, { weekday: "long", day: "numeric", month: "long" })}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative flex min-h-[72px] cursor-pointer flex-col overflow-hidden border-[#F0EFEB] p-1 text-left transition-colors duration-150 sm:min-h-[112px] sm:p-1.5",
        !edgeRight && "border-r",
        !edgeBottom && "border-b",
        inMonth ? "bg-white text-ink" : "bg-[#FAFAF8] text-slate/60",
        isOver
          ? "bg-coral-soft shadow-[inset_0_0_0_2px_#FF5A36]"
          : active
            ? "bg-[#FFF6F2] shadow-[inset_0_0_0_2px_#222]"
            : "hover:bg-[#FCFBFA]",
      )}
    >
      {children}
    </div>
  );
}

function DragHandle({
  dragId,
  className,
  children,
}: {
  dragId: string;
  className?: string;
  children: React.ReactNode;
}) {
  const L = useL();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dragId });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      title={L("Drag to another day", "Glisser vers un autre jour")}
      className={`tw-drag touch-none select-none cursor-grab transition-transform duration-150 hover:scale-110 active:cursor-grabbing ${isDragging ? "opacity-30" : ""} ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
