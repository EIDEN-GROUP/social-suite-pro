import { createFileRoute, Link } from "@tanstack/react-router";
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
import { ChevronLeft, ChevronRight, ExternalLink, GripVertical, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Company, Platform, Post } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import { Media } from "@/components/Media";
import { formatPostedAt, postedAgo } from "@/lib/posted";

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
  const [companies, setCompanies] = useState<CompanyLite[]>([]);
  const [posts, setPosts] = useState<PostedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState<Date>(() => new Date());
  const [companyId, setCompanyId] = useState<string>("all");
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [dragging, setDragging] = useState<PostedPost | null>(null);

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
      toast.error(error.message);
      return;
    }
    toast.success(`Moved to ${format(next, "EEE, MMM d")}`);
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
  const perPlatform = PLATFORMS.map((pf) => ({
    ...pf,
    n: monthPosts.filter((p) => p.platform === pf.id).length,
  })).filter((x) => x.n > 0);
  const dayPosts = byDay.get(dayKey(selectedDay)) ?? [];

  return (
    <main className="studio-page min-h-screen">
      <header className="studio-head flex flex-wrap items-center justify-between gap-3 border-b editorial-rule px-6 py-4">
        <div className="flex items-center gap-4">
          {scopedSlug ? (
            <Link
              to="/admin/companies/$slug"
              params={{ slug: scopedSlug }}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              ← {scoped?.name ?? "Company"}
            </Link>
          ) : (
            <Link
              to="/admin"
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              ← Studio
            </Link>
          )}
          <div className="h-4 w-px bg-foreground/20" />
          <span className="font-display text-xl">
            {scopedSlug && scoped ? `${scoped.name} · Posted calendar` : "Posted calendar"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!scopedSlug && (
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="rounded-sm border editorial-rule bg-background px-3 py-1.5 text-xs"
            >
              <option value="all">All companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform | "all")}
            className="rounded-sm border editorial-rule bg-background px-3 py-1.5 text-xs"
          >
            <option value="all">All platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_380px]">
          {/* Month grid */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-4xl">
                  {format(month, "MMMM")}{" "}
                  <span className="text-coral-text">{format(month, "yyyy")}</span>
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3 font-semibold text-white">
                    {monthPosts.length} posted this month
                  </span>
                  {perPlatform.map((x) => (
                    <span
                      key={x.id}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-ink-2 ring-1 ring-mist"
                    >
                      <span className={`h-2 w-2 rounded-full ${PLATFORM_DOT[x.id]}`} />
                      {x.label} <b className="text-ink">{x.n}</b>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  aria-label="Previous month"
                  onClick={() => setMonth(addMonths(month, -1))}
                  className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-[0_6px_16px_-10px_rgba(34,34,34,0.4)] ring-1 ring-mist transition-[transform,background-color,color] hover:-translate-y-0.5 hover:bg-ink hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setMonth(startOfMonth(new Date()));
                    setSelectedDay(new Date());
                  }}
                  className="h-11 rounded-full bg-coral-strong px-5 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(212,61,26,0.8)] transition-colors hover:bg-coral-hover"
                >
                  Today
                </button>
                <button
                  aria-label="Next month"
                  onClick={() => setMonth(addMonths(month, 1))}
                  className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-[0_6px_16px_-10px_rgba(34,34,34,0.4)] ring-1 ring-mist transition-[transform,background-color,color] hover:-translate-y-0.5 hover:bg-ink hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 rounded-[24px] bg-white p-2 text-center shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)] sm:gap-2 sm:p-3">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d} className="py-1.5 text-[11px] font-semibold text-slate">
                  {d}
                </div>
              ))}
              {days.map((day) => {
                const list = byDay.get(dayKey(day)) ?? [];
                const active = isSameDay(day, selectedDay);
                return (
                  <DayCell
                    key={day.toISOString()}
                    day={day}
                    active={active}
                    inMonth={isSameMonth(day, month)}
                    onSelect={() => setSelectedDay(day)}
                  >
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] ${
                        isToday(day) ? "bg-coral-strong font-semibold text-white" : "font-medium"
                      }`}
                    >
                      {format(day, "d")}
                    </span>
                    {list.length > 0 && (
                      <>
                        {/* phones: dots */}
                        <span className="flex flex-wrap gap-0.5 sm:hidden">
                          {list.slice(0, 6).map((p) => (
                            <span
                              key={p.id}
                              className={`h-1.5 w-1.5 rounded-full ${PLATFORM_DOT[p.platform]}`}
                            />
                          ))}
                        </span>
                        {/* desktop: draggable thumbnails */}
                        <span className="hidden flex-wrap gap-1 sm:flex">
                          {list.slice(0, 3).map((p) => (
                            <DragHandle key={p.id} dragId={`cell:${p.id}`} className="h-9 w-9">
                              <span className="relative block h-9 w-9 overflow-hidden rounded-[10px] bg-white shadow-[0_2px_6px_-2px_rgba(34,34,34,0.35)] ring-2 ring-white">
                                <Media post={p} className="h-full w-full object-cover" />
                                <span
                                  className={`absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-1 ring-white ${PLATFORM_DOT[p.platform]}`}
                                />
                              </span>
                            </DragHandle>
                          ))}
                          {list.length > 3 && (
                            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-ink text-[11px] font-semibold text-white">
                              +{list.length - 3}
                            </span>
                          )}
                        </span>
                      </>
                    )}
                  </DayCell>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] italic text-muted-foreground">
              Drag a post onto another day to change its posted date (the time stays the same).
            </p>
            {loading && <p className="mt-3 text-xs text-muted-foreground">Loading…</p>}
          </section>

          {/* Day details */}
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(34,34,34,0.04),0_12px_32px_-18px_rgba(34,34,34,0.18)]">
              <div className="relative overflow-hidden bg-gradient-to-br from-[#FFB49E] to-[#FFE9E1] p-6">
                <p className="text-sm font-medium text-ink-2">{format(selectedDay, "EEEE")}</p>
                <p className="mt-1 flex items-baseline gap-2 font-display">
                  <span className="text-6xl leading-none">{format(selectedDay, "d")}</span>
                  <span className="text-xl">{format(selectedDay, "MMMM yyyy")}</span>
                </p>
                <p className="mt-2 text-sm text-ink-2">
                  {dayPosts.length === 0
                    ? "Nothing posted this day"
                    : `${dayPosts.length} post${dayPosts.length > 1 ? "s" : ""} went live`}
                </p>
              </div>
              <ul className="max-h-[70vh] space-y-2 overflow-y-auto p-3">
                {dayPosts.length === 0 && (
                  <li className="rounded-[16px] bg-canvas p-6 text-center text-sm text-muted-foreground">
                    Pick a day with a dot or thumbnail to see its posted content.
                  </li>
                )}
                {dayPosts.map((p) => {
                  const c = companyById.get(p.company_id);
                  return (
                    <li
                      key={p.id}
                      className="flex gap-3 rounded-[18px] bg-canvas p-3 transition-colors hover:bg-[#F1EFEA]"
                    >
                      <DragHandle dragId={`card:${p.id}`} className="h-20 w-20 shrink-0">
                        <div className="relative h-20 w-20 overflow-hidden rounded-[14px] bg-white shadow-[0_4px_10px_-4px_rgba(34,34,34,0.35)]">
                          <Media post={p} className="h-full w-full object-cover" />
                          {(p.post_type === "reel" || p.media_type === "video") && (
                            <Play className="absolute right-1 top-1 h-3 w-3 fill-white text-white drop-shadow" />
                          )}
                          <GripVertical className="absolute bottom-1 left-1 h-3.5 w-3.5 text-white drop-shadow" />
                        </div>
                      </DragHandle>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: c?.accent_color || "#0d0d0d" }}
                          />
                          <span className="truncate font-medium">{c?.name ?? "Company"}</span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${PLATFORM_DOT[p.platform]}`}
                          />
                          {p.platform} · {p.post_type}
                        </p>
                        <p className="mt-1 text-xs text-coral-text">
                          {formatPostedAt(p.posted_at)}
                          <span className="text-muted-foreground"> · {postedAgo(p.posted_at)}</span>
                        </p>
                        {p.caption && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {p.caption}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                          {p.post_url ? (
                            <a
                              href={p.post_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-coral-text hover:underline"
                            >
                              Open live post <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground">No link saved</span>
                          )}
                          {c && (
                            <Link
                              to="/admin/companies/$slug"
                              params={{ slug: c.slug }}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              Manage →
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

function DayCell({
  day,
  active,
  inMonth,
  onSelect,
  children,
}: {
  day: Date;
  active: boolean;
  inMonth: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dayKey(day) });
  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative flex min-h-[64px] cursor-pointer flex-col items-stretch gap-1 rounded-[14px] p-1 text-left transition-[background-color,box-shadow,transform] duration-200 sm:min-h-[104px] sm:p-1.5 ${
        inMonth ? "bg-canvas" : "bg-canvas/40 text-muted-foreground/60"
      } ${
        isOver
          ? "bg-coral-soft ring-2 ring-inset ring-coral"
          : active
            ? "bg-white shadow-[0_10px_24px_-14px_rgba(34,34,34,0.4)] ring-2 ring-inset ring-ink"
            : "hover:bg-white hover:shadow-[0_10px_24px_-16px_rgba(34,34,34,0.35)]"
      }`}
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
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dragId });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      title="Drag to another day"
      className={`tw-drag touch-none select-none cursor-grab transition-transform duration-150 hover:scale-110 active:cursor-grabbing ${isDragging ? "opacity-30" : ""} ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
