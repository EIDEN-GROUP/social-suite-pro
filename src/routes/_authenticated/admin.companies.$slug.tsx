import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { useCallback, useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { useL, useLocale } from "@/lib/i18n";
import { IconBox } from "@/components/admin/IconBox";
import { CountUp } from "@/components/admin/CountUp";
import { PlatformIcon } from "@/components/social/PlatformBadge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { hasFeature, toastError, UpgradeCard } from "@/components/admin/PlanGate";
import { refreshWorkspace, useWorkspace } from "@/lib/workspace";
import type { Company, Post, Platform, PostType, Highlight } from "@/lib/types";
import { PLATFORMS, POST_TYPES } from "@/lib/types";
import { PhonePreview } from "@/components/PhonePreview";
import { PostDialog } from "@/components/PostDialog";
import { MarkPostedDialog } from "@/components/MarkPostedDialog";
import { safeStorageName, splitBySize, MAX_UPLOAD_MB } from "@/lib/utils";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Media } from "@/components/Media";
import { ClientSocialAccounts } from "@/components/social/ClientSocialAccounts";
import { ClientAnalytics } from "@/components/analytics/ClientAnalytics";
import {
  BarChart3,
  CalendarDays,
  Check,
  CircleDashed,
  ExternalLink,
  FileText,
  GripVertical,
  ImagePlus,
  Images,
  KeyRound,
  LayoutGrid,
  Link2,
  Loader2,
  Play,
  Plus,
  Rocket,
  Send,
  Trash2,
  Upload,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/companies/$slug")({
  validateSearch: (search: Record<string, unknown>): { tab?: "analytics" } => ({
    tab: search.tab === "analytics" ? "analytics" : undefined,
  }),
  component: CompanyAdmin,
});

function normalizePost(row: Record<string, unknown>): Post {
  return {
    ...(row as unknown as Post),
    extra_media: Array.isArray(row.extra_media) ? (row.extra_media as string[]) : [],
    post_url: typeof row.post_url === "string" ? (row.post_url as string) : null,
    posted_at: typeof row.posted_at === "string" ? (row.posted_at as string) : null,
  };
}

type ViewGroup = "posts" | "reels" | "stories";
const VIEW_GROUPS: { id: ViewGroup; label: string; fr: string }[] = [
  { id: "posts", label: "Posts", fr: "Publications" },
  { id: "reels", label: "Reels", fr: "Reels" },
  { id: "stories", label: "Stories", fr: "Stories" },
];
/** French names for post types (singular, plural), keyed by the database value. */
const TYPE_FR: Record<string, [string, string]> = {
  post: ["Publication", "publications"],
  reel: ["Reel", "reels"],
  story: ["Story", "stories"],
  carousel: ["Carrousel", "carrousels"],
};
const typeFr = (t: string) => TYPE_FR[t]?.[0] ?? t;
/** "Publication ajoutée", "Reels ajoutés"… for the upload toast. */
function addedFr(t: string, many: boolean) {
  if (t === "carousel") return "Carrousel ajouté";
  if (t === "reel") return many ? "Reels ajoutés" : "Reel ajouté";
  if (t === "story") return many ? "Stories ajoutées" : "Story ajoutée";
  return many ? "Publications ajoutées" : "Publication ajoutée";
}
function inGroup(p: Post, g: ViewGroup): boolean {
  if (g === "posts") return p.post_type === "post" || p.post_type === "carousel";
  if (g === "reels") return p.post_type === "reel";
  return p.post_type === "story";
}

function CompanyAdmin() {
  const L = useL();
  const locale = useLocale();
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [company, setCompany] = useState<Company | null>(null);
  const ws = useWorkspace();
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [posts, setPosts] = useState<Post[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [selected, setSelected] = useState<Post | null>(null);
  const [postedFor, setPostedFor] = useState<Post | null>(null);
  const [uploading, setUploading] = useState(false);
  const [addType, setAddType] = useState<PostType>("post");
  const [viewFilter, setViewFilter] = useState<ViewGroup>("posts");
  const [coverBusy, setCoverBusy] = useState(false);
  const [picBusy, setPicBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [dropOver, setDropOver] = useState(false);
  const [tab, setTab] = useState<"content" | "analytics">(
    search.tab === "analytics" ? "analytics" : "content",
  );

  const loadPosts = useCallback(async (companyId: string, pf: Platform) => {
    const { data: ps } = await supabase
      .from("posts")
      .select("*")
      .eq("company_id", companyId)
      .eq("platform", pf)
      .order("position");
    setPosts((ps ?? []).map((p) => normalizePost(p as Record<string, unknown>)));
  }, []);

  const loadHighlights = useCallback(async (companyId: string) => {
    const { data } = await supabase
      .from("highlights")
      .select("*")
      .eq("company_id", companyId)
      .order("position");
    setHighlights((data ?? []) as Highlight[]);
  }, []);

  const load = useCallback(async () => {
    const { data: c } = await supabase.from("companies").select("*").eq("slug", slug).maybeSingle();
    if (!c) {
      toast.error(L("Company not found", "Client introuvable"));
      return navigate({ to: "/admin" });
    }
    setCompany(c as Company);
    await Promise.all([loadPosts((c as Company).id, platform), loadHighlights((c as Company).id)]);
  }, [slug, platform, loadPosts, loadHighlights, navigate, L]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime: reflect client approvals/rejections as they happen.
  useEffect(() => {
    if (!company) return;
    const channel = supabase
      .channel(`posts:${company.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "posts", filter: `company_id=eq.${company.id}` },
        () => {
          void loadPosts(company.id, platform);
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [company, platform, loadPosts]);

  async function uploadFiles(fileList: FileList) {
    if (!company || fileList.length === 0) return;

    // Friendly size check before we hit the network.
    const { ok: files, tooBig } = splitBySize(Array.from(fileList));
    if (tooBig.length) {
      const names = tooBig
        .map((f) => `${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`)
        .join(", ");
      toast.error(
        L(
          `Skipped - over the ${MAX_UPLOAD_MB} MB limit: ${names}. Compress the file or raise the cap in Supabase → Storage settings.`,
          `Fichiers ignorés, au-delà de ${MAX_UPLOAD_MB} Mo : ${names}. Compressez le fichier ou relevez la limite dans Supabase → Storage settings.`,
        ),
      );
    }
    if (files.length === 0) return;

    setUploading(true);
    try {
      // Upload every file to storage first, collecting permanent URLs.
      const media: { url: string; isVideo: boolean }[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const path = `${company.id}/${platform}/${Date.now()}-${i}-${safeStorageName(file.name)}`;
        const { error: upErr } = await supabase.storage.from("media").upload(path, file);
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("media").getPublicUrl(path);
        media.push({ url: pub.publicUrl, isVideo: file.type.startsWith("video") });
      }

      const startPos = posts.length;
      if (addType === "carousel") {
        // Multiple files become ONE carousel (first = cover, rest = extra_media).
        const [cover, ...rest] = media;
        const { error } = await supabase.from("posts").insert({
          company_id: company.id,
          platform,
          post_type: "carousel",
          media_url: cover.url,
          media_type: cover.isVideo ? "video" : "image",
          extra_media: rest.map((m) => m.url),
          position: startPos,
        });
        if (error) throw error;
      } else {
        // One post/reel/story per file.
        const rows = media.map((m, i) => ({
          company_id: company.id,
          platform,
          post_type: addType,
          media_url: m.url,
          media_type: m.isVideo ? "video" : "image",
          position: startPos + i,
        }));
        const { error } = await supabase.from("posts").insert(rows);
        if (error) throw error;
      }
      toast.success(
        L(
          `Added ${addType}${addType !== "carousel" && media.length > 1 ? "s" : ""}`,
          addedFr(addType, media.length > 1),
        ),
      );
      await loadPosts(company.id, platform);
    } catch (err) {
      toastError(err, locale);
    } finally {
      setUploading(false);
    }
  }

  async function saveCompany(patch: Partial<Company>) {
    if (!company) return;
    const { error } = await supabase.from("companies").update(patch).eq("id", company.id);
    if (error) return toastError(error, locale);
    setCompany({ ...company, ...patch });
    toast.success(L("Saved", "Enregistré"));
  }

  async function uploadCover(file: File) {
    if (!company) return;
    const { tooBig } = splitBySize([file]);
    if (tooBig.length)
      return toast.error(
        L(
          `Cover is over the ${MAX_UPLOAD_MB} MB limit.`,
          `La couverture dépasse la limite de ${MAX_UPLOAD_MB} Mo.`,
        ),
      );
    setCoverBusy(true);
    try {
      const path = `${company.id}/cover/${Date.now()}-${safeStorageName(file.name)}`;
      const { error } = await supabase.storage.from("media").upload(path, file);
      if (error) throw error;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      await saveCompany({ cover_url: url });
    } catch (err) {
      toastError(err, locale);
    } finally {
      setCoverBusy(false);
    }
  }

  async function uploadProfilePic(file: File) {
    if (!company) return;
    const { tooBig } = splitBySize([file]);
    if (tooBig.length)
      return toast.error(
        L(
          `Logo is over the ${MAX_UPLOAD_MB} MB limit.`,
          `Le logo dépasse la limite de ${MAX_UPLOAD_MB} Mo.`,
        ),
      );
    setPicBusy(true);
    try {
      const path = `${company.id}/logo/${Date.now()}-${safeStorageName(file.name)}`;
      const { error } = await supabase.storage.from("media").upload(path, file);
      if (error) throw error;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      await saveCompany({ profile_pic_url: url });
    } catch (err) {
      toastError(err, locale);
    } finally {
      setPicBusy(false);
    }
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    // Reorder happens within the currently-viewed group; we then weave the new
    // group order back into the full list so global positions stay consistent.
    const view = posts.filter((p) => inGroup(p, viewFilter));
    const oldIndex = view.findIndex((p) => p.id === active.id);
    const newIndex = view.findIndex((p) => p.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const newView = arrayMove(view, oldIndex, newIndex);
    let vi = 0;
    const inView = new Set(view.map((p) => p.id));
    const reordered = posts.map((p) => (inView.has(p.id) ? newView[vi++] : p));
    setPosts(reordered);
    const updates = reordered
      .map((p, idx) => ({ p, idx }))
      .filter(({ p, idx }) => p.position !== idx)
      .map(({ p, idx }) => supabase.from("posts").update({ position: idx }).eq("id", p.id));
    const results = await Promise.all(updates);
    if (results.some((r) => r.error))
      toast.error(
        L("Couldn't save the new order", "Impossible d’enregistrer le nouvel ordre. Réessayez."),
      );
  }

  async function copyClientLink() {
    if (!company) return;
    const url = `${window.location.origin}/c/${company.slug}`;
    await navigator.clipboard.writeText(url);
    toast.success(L("Client link copied", "Lien client copié"));
  }

  async function deleteCompany() {
    if (!company) return;
    setDeleteBusy(true);
    // Posts, highlights and the client role cascade via ON DELETE CASCADE.
    const { error } = await supabase.from("companies").delete().eq("id", company.id);
    setDeleteBusy(false);
    if (error) return toastError(error, locale);
    toast.success(L(`Deleted ${company.name}`, `${company.name} supprimé`));
    await refreshWorkspace();
    navigate({ to: "/admin" });
  }

  /** Archive keeps every post but frees the room on the plan; restore needs a free room. */
  async function setArchived(archived: boolean) {
    if (!company) return;
    setDeleteBusy(true);
    const archived_at = archived ? new Date().toISOString() : null;
    const { error } = await supabase.from("companies").update({ archived_at }).eq("id", company.id);
    setDeleteBusy(false);
    if (error) return toastError(error, locale);
    setConfirmDelete(false);
    setCompany({ ...company, archived_at });
    await refreshWorkspace();
    toast.success(
      archived
        ? L(
            `${company.name} archived. Its review link is closed.`,
            `${company.name} archivé. Son lien de validation est fermé.`,
          )
        : L(`${company.name} restored.`, `${company.name} restauré.`),
    );
  }

  if (!company)
    return (
      <main className="studio-page min-h-screen" aria-busy="true">
        <div className="studio-body mx-auto space-y-4 pt-7">
          <div className="h-56 animate-pulse rounded-[28px] bg-white" />
          <div className="h-12 w-64 animate-pulse rounded-full bg-white" />
          <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
            <div className="h-[560px] animate-pulse rounded-[24px] bg-white" />
            <div className="h-[560px] animate-pulse rounded-[24px] bg-white" />
          </div>
        </div>
      </main>
    );

  const counts = {
    pending: posts.filter((p) => p.status === "pending").length,
    approved: posts.filter((p) => p.status === "approved").length,
    rejected: posts.filter((p) => p.status === "rejected").length,
    posted: posts.filter((p) => p.status === "posted").length,
  };
  const view = posts.filter((p) => inGroup(p, viewFilter));
  const platformLabel = PLATFORMS.find((p) => p.id === platform)?.label ?? platform;
  // Approved / posted posts open the "mark as posted" modal; everything else the full editor.
  const openPost = (p: Post) => {
    if (p.status === "approved" || p.status === "posted") setPostedFor(p);
    else setSelected(p);
  };

  return (
    <main className="studio-page min-h-screen pb-16">
      {company.archived_at && (
        <div className="flex flex-wrap items-center gap-3 bg-canvas px-4 py-3 text-[14px] text-ink-2 sm:px-6">
          <span className="min-w-0 flex-1">
            {L(
              <>
                <strong className="text-ink">Archived.</strong> Posts are kept, the review link is
                closed and the client doesn&rsquo;t count toward your plan.
              </>,
              <>
                <strong className="text-ink">Archivé.</strong> Les publications sont conservées, le
                lien de validation est fermé et ce client ne compte plus dans votre abonnement.
              </>,
            )}
          </span>
          <button
            disabled={deleteBusy}
            onClick={() => setArchived(false)}
            className="h-9 rounded-full bg-ink px-4 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {L("Restore", "Restaurer")}
          </button>
        </div>
      )}
      <div className="studio-body mx-auto space-y-6 pt-7">
        {/* Client header card */}
        <section className="relative overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow-card)]">
          <div className="relative h-28 overflow-hidden bg-gradient-to-r from-[#FFE4DA] via-[#FFD2C2] to-[#FDA788] sm:h-36">
            {company.cover_url && (
              <img src={company.cover_url} alt="" className="h-full w-full object-cover" />
            )}
          </div>
          <div className="flex flex-col gap-5 px-5 pb-5 sm:px-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-end gap-4">
              <span className="relative z-10 -mt-10 grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-ink text-xl font-bold uppercase text-white ring-4 ring-white sm:-mt-12 sm:h-24 sm:w-24">
                {company.profile_pic_url ? (
                  <img
                    src={company.profile_pic_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  company.name.slice(0, 2)
                )}
              </span>
              <div className="min-w-0 pb-1">
                <h1 className="truncate font-display text-[1.75rem] leading-tight tracking-[-0.03em] text-ink sm:text-[2.1rem]">
                  {company.name}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-slate">
                  <span className="rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[12px] text-ink-2">
                    /c/{company.slug}
                  </span>
                  {company.category && <span>{company.category}</span>}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={copyClientLink}
                className={pillClass("coral", "md", "w-full sm:w-auto")}
              >
                <span className="tw-pill-label relative whitespace-nowrap">
                  {L(
                    <>
                      Copy <span className="hidden sm:inline">client </span>link
                    </>,
                    <>
                      Copier le lien<span className="hidden sm:inline"> client</span>
                    </>,
                  )}
                </span>
                <PillKnob tone="coral" size="md" icon={Link2} />
              </button>
              <RoundAction
                label={L("Open client view", "Ouvrir la vue client")}
                href={`/c/${company.slug}`}
                icon={ExternalLink}
              />
              <Link
                to="/report/$slug"
                params={{ slug: company.slug }}
                search={{ month: undefined }}
                aria-label={L("Monthly report", "Rapport mensuel")}
                title={L("Monthly report", "Rapport mensuel")}
                className={ROUND}
              >
                <FileText className="h-[18px] w-[18px]" />
              </Link>
              <Link
                to="/admin/calendar"
                search={{ company: company.slug }}
                aria-label={L("Posted calendar", "Calendrier des publications")}
                title={L("Posted calendar", "Calendrier des publications")}
                className={ROUND}
              >
                <CalendarDays className="h-[18px] w-[18px]" />
              </Link>
              <button
                onClick={() => setConfirmDelete(true)}
                aria-label={L("Delete client", "Supprimer le client")}
                title={L("Delete client", "Supprimer le client")}
                className={cn(
                  ROUND,
                  "hover:border-danger-ink/30 hover:bg-danger-soft hover:text-danger-ink",
                )}
              >
                <Trash2 className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-mist bg-mist sm:grid-cols-4">
            {(
              [
                ["pending", counts.pending, CircleDashed],
                ["approved", counts.approved, Check],
                ["rejected", counts.rejected, X],
                ["posted", counts.posted, Send],
              ] as const
            ).map(([s, n, Icon]) => (
              <div key={s} className="flex items-center gap-3 bg-white px-5 py-4 sm:px-7">
                <span
                  aria-hidden
                  className={cn("grid h-9 w-9 place-items-center rounded-full", STATUS[s].chip)}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.5} />
                </span>
                <div className="leading-tight">
                  <p className="font-display text-2xl tabular-nums text-ink">
                    <CountUp value={n} />
                  </p>
                  <p className="text-[12px] text-slate">
                    {L(
                      `${STATUS[s].label} on ${platformLabel}`,
                      `${STATUS[s].fr} sur ${platformLabel}`,
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <Segmented
          label={L("Workspace section", "Section de l’espace")}
          value={tab}
          onChange={setTab}
          options={[
            { id: "content", label: L("Content", "Contenu"), icon: LayoutGrid },
            { id: "analytics", label: L("Analytics", "Statistiques"), icon: BarChart3 },
          ]}
        />

        {tab === "analytics" &&
          (hasFeature(ws, "analytics") ? (
            <ClientAnalytics company={company} />
          ) : (
            <UpgradeCard
              title={L("Analytics", "Statistiques")}
              body={L(
                "Followers, reach and what each post did, for every connected account.",
                "Abonnés, portée et résultats de chaque publication, pour chaque compte connecté.",
              )}
              plan="Solo"
            />
          ))}

        <div
          className={
            tab === "content"
              ? "grid grid-cols-1 gap-6 lg:grid-cols-[400px_minmax(0,1fr)]"
              : "hidden"
          }
        >
          {/* LEFT - live phone preview */}
          <aside className="lg:sticky lg:top-[84px] lg:self-start">
            <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-canvas">
                    <PlatformIcon platform={platform} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[14px] font-semibold text-ink">
                      {L("Live preview", "Aperçu en direct")}
                    </p>
                    <p className="text-[12px] text-slate">
                      {L(
                        `What the client sees on ${platformLabel}`,
                        `Ce que votre client voit sur ${platformLabel}`,
                      )}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />{" "}
                  {L("Synced", "Synchronisé")}
                </span>
              </div>
              <div
                className="mx-auto mt-4"
                style={{ maxWidth: "min(100%, calc((100vh - 250px) * 0.4615 + 24px))" }}
              >
                <PhonePreview
                  platform={platform}
                  company={company}
                  posts={posts}
                  highlights={highlights}
                  onTap={openPost}
                  frameClassName="max-w-none"
                />
              </div>
              <p className="mt-3 text-center text-[12px] text-slate">
                {L("Tap a post to open it.", "Touchez une publication pour l’ouvrir.")}
              </p>
            </div>
          </aside>

          {/* RIGHT - content management */}
          <section className="min-w-0 space-y-5">
            <div
              role="group"
              aria-label={L("Platform", "Plateforme")}
              className="-mx-2 -my-2 flex gap-2 overflow-x-auto px-2 py-2 [scrollbar-width:none]"
            >
              {PLATFORMS.map((p) => {
                const on = platform === p.id;
                return (
                  <button
                    key={p.id}
                    aria-pressed={on}
                    onClick={() => setPlatform(p.id)}
                    className={cn(
                      "inline-flex h-11 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-200",
                      on
                        ? "bg-ink text-white shadow-[0_10px_24px_-12px_rgba(34,34,34,0.6)]"
                        : "bg-white text-ink-2 shadow-[var(--shadow-card)] hover:text-ink",
                    )}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white">
                      <PlatformIcon platform={p.id} className="h-4 w-4" />
                    </span>
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Upload */}
            <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px] font-semibold text-ink">
                  {L(`Add to ${platformLabel}`, `Ajouter sur ${platformLabel}`)}
                </p>
                <Segmented
                  label={L("Type to add", "Type à ajouter")}
                  value={addType}
                  onChange={setAddType}
                  options={POST_TYPES.map((t) => ({ id: t.id, label: L(t.label, typeFr(t.id)) }))}
                  small
                />
              </div>
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!dropOver) setDropOver(true);
                }}
                onDragLeave={() => setDropOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropOver(false);
                  if (e.dataTransfer.files.length) void uploadFiles(e.dataTransfer.files);
                }}
                className={cn(
                  "mt-4 flex cursor-pointer flex-col items-center gap-3 rounded-[20px] border-2 border-dashed px-6 py-8 text-center transition-colors duration-200 focus-within:border-coral sm:flex-row sm:text-left",
                  dropOver
                    ? "border-coral bg-coral-soft"
                    : "border-mist bg-[#FAFAF8] hover:border-coral/50 hover:bg-cream",
                  uploading && "pointer-events-none opacity-70",
                )}
              >
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files) void uploadFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <span
                  aria-hidden
                  className={cn(
                    "grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-coral-text shadow-[var(--shadow-card)] transition-transform duration-300",
                    dropOver && "scale-110",
                  )}
                >
                  {uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <ImagePlus className="h-6 w-6" />
                  )}
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold text-ink">
                    {uploading
                      ? L("Uploading…", "Import en cours…")
                      : dropOver
                        ? L("Drop to upload", "Déposez pour importer")
                        : addType === "carousel"
                          ? L(
                              "Drop files for one carousel, or browse",
                              "Déposez les fichiers d’un carrousel, ou parcourez",
                            )
                          : L(
                              `Drop ${addType}s here, or browse`,
                              `Déposez vos ${TYPE_FR[addType]?.[1] ?? addType} ici, ou parcourez`,
                            )}
                  </span>
                  <span className="mt-1 block text-[13px] text-slate">
                    {addType === "carousel"
                      ? L(
                          "Several files become one carousel; the first is the cover.",
                          "Plusieurs fichiers forment un seul carrousel ; le premier sert de couverture.",
                        )
                      : L(
                          `Each file becomes its own ${addType}.`,
                          `Chaque fichier devient ${addType === "reel" ? "un" : "une"} ${(TYPE_FR[addType]?.[0] ?? addType).toLowerCase()}.`,
                        )}{" "}
                    {L(
                      `Images or videos, up to ${MAX_UPLOAD_MB} MB each.`,
                      `Images ou vidéos, jusqu’à ${MAX_UPLOAD_MB} Mo chacune.`,
                    )}
                  </span>
                </span>
                <span className={pillClass("ink", "sm", "pointer-events-none")}>
                  <span className="tw-pill-label relative whitespace-nowrap">
                    {L("Browse", "Parcourir")}
                  </span>
                  <PillKnob tone="ink" size="sm" icon={Upload} />
                </span>
              </label>
            </div>

            {/* Grid */}
            <div className="rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Segmented
                  label={L("Show", "Afficher")}
                  value={viewFilter}
                  onChange={setViewFilter}
                  options={VIEW_GROUPS.map((g) => ({
                    id: g.id,
                    label: L(g.label, g.fr),
                    count: posts.filter((p) => inGroup(p, g.id)).length,
                  }))}
                />
                {view.length > 1 && (
                  <p className="inline-flex items-center gap-1.5 text-[12px] text-slate">
                    <GripVertical className="h-3.5 w-3.5" aria-hidden />{" "}
                    {L("Drag tiles to reorder", "Glissez les vignettes pour les réordonner")}
                  </p>
                )}
              </div>

              {view.length === 0 ? (
                <div className="mt-5 flex flex-col items-center rounded-[20px] bg-canvas px-6 py-12 text-center">
                  <IconBox icon={Images} tone="coral" size="lg" />
                  <p className="mt-4 font-display text-xl text-ink">
                    {L(
                      `No ${viewFilter} on ${platformLabel} yet`,
                      viewFilter === "reels"
                        ? `Aucun reel sur ${platformLabel} pour l’instant`
                        : viewFilter === "stories"
                          ? `Aucune story sur ${platformLabel} pour l’instant`
                          : `Aucune publication sur ${platformLabel} pour l’instant`,
                    )}
                  </p>
                  <p className="mt-1 max-w-sm text-[13px] text-slate">
                    {L(
                      "Pick a type above and drop your files. They show up here and in the preview.",
                      "Choisissez un type ci-dessus et déposez vos fichiers. Ils apparaissent ici et dans l’aperçu.",
                    )}
                  </p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={onDragEnd}
                >
                  <SortableContext items={view.map((p) => p.id)} strategy={rectSortingStrategy}>
                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                      {view.map((p) => (
                        <SortableTile key={p.id} post={p} onOpen={() => openPost(p)} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 2xl:grid-cols-2">
              <Panel icon={KeyRound} title={L("Client access", "Accès client")}>
                <ProfileField
                  label={L("Client password", "Mot de passe client")}
                  value={company.client_password ?? ""}
                  onSave={(v) => saveCompany({ client_password: v })}
                />
                <p className="mt-3 rounded-[14px] bg-canvas px-3.5 py-3 text-[13px] leading-snug text-ink-2">
                  {L(
                    <>
                      Your client opens{" "}
                      <span className="font-mono text-ink">/c/{company.slug}</span> and enters this
                      password. No account needed.
                    </>,
                    <>
                      Votre client ouvre{" "}
                      <span className="font-mono text-ink">/c/{company.slug}</span> et saisit ce mot
                      de passe. Aucun compte à créer.
                    </>,
                  )}
                </p>
              </Panel>

              <Panel icon={UserRound} title={L("Profile", "Profil")} className="2xl:row-span-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <ProfileField
                    label={L("Username", "Nom d’utilisateur")}
                    value={company.username ?? ""}
                    onSave={(v) => saveCompany({ username: v })}
                  />
                  <ProfileField
                    label={L("Category", "Catégorie")}
                    value={company.category ?? ""}
                    onSave={(v) => saveCompany({ category: v })}
                  />
                  <ProfileField
                    label={L("Followers", "Abonnés")}
                    value={company.followers ?? "0"}
                    onSave={(v) => saveCompany({ followers: v })}
                  />
                  <ProfileField
                    label={L("Following", "Abonnements")}
                    value={String(company.following ?? 0)}
                    onSave={(v) => saveCompany({ following: Number(v) || 0 })}
                  />
                  <div className="sm:col-span-2">
                    <ProfileField
                      label={L("Link", "Lien")}
                      value={company.link ?? ""}
                      onSave={(v) => saveCompany({ link: v })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <ProfileField
                      label={L("Bio", "Bio")}
                      value={company.bio ?? ""}
                      multiline
                      onSave={(v) => saveCompany({ bio: v })}
                    />
                  </div>
                </div>
                <div className="mt-5 space-y-3 border-t border-mist pt-5">
                  <ImageRow
                    title={L("Logo", "Logo")}
                    help={L(
                      "Square image, used as the avatar on every platform.",
                      "Image carrée, utilisée comme photo de profil sur chaque plateforme.",
                    )}
                    url={company.profile_pic_url}
                    busy={picBusy}
                    round
                    onFile={uploadProfilePic}
                    onRemove={() => saveCompany({ profile_pic_url: null })}
                  />
                  <ImageRow
                    title={L("Cover", "Couverture")}
                    help={L(
                      "Banner on Facebook, X and LinkedIn pages.",
                      "Bannière des pages Facebook, X et LinkedIn.",
                    )}
                    url={company.cover_url}
                    busy={coverBusy}
                    onFile={uploadCover}
                    onRemove={() => saveCompany({ cover_url: null })}
                  />
                </div>
              </Panel>

              <HighlightsCard
                company={company}
                highlights={highlights}
                onChanged={() => loadHighlights(company.id)}
              />

              <div className="min-w-0 overflow-x-auto rounded-[24px] 2xl:col-span-2">
                {hasFeature(ws, "publishing") ? (
                  <ClientSocialAccounts company={company} />
                ) : (
                  <UpgradeCard
                    title={L("Connect accounts and publish", "Connecter vos comptes et publier")}
                    body={L(
                      "Link Instagram, Facebook, LinkedIn or X and publish approved posts from Twino.",
                      "Reliez Instagram, Facebook, LinkedIn ou X et publiez les publications validées depuis Twino.",
                    )}
                    plan="Solo"
                  />
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {postedFor && (
        <MarkPostedDialog
          key={postedFor.id}
          post={postedFor}
          onClose={() => setPostedFor(null)}
          onChanged={() => loadPosts(company.id, platform)}
          onEditDetails={() => {
            setSelected(postedFor);
            setPostedFor(null);
          }}
        />
      )}

      {selected && (
        <PostDialog
          key={selected.id}
          post={selected}
          mode="admin"
          open={!!selected}
          onClose={() => setSelected(null)}
          onChanged={() => loadPosts(company.id, platform)}
        />
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
          onClick={() => !deleteBusy && setConfirmDelete(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="del-title"
            className="tw-page-in w-full max-w-md rounded-[28px] bg-white p-7 shadow-[var(--shadow-floating)]"
            onClick={(e) => e.stopPropagation()}
          >
            <IconBox icon={Trash2} tone="danger" size="lg" />
            <h2 id="del-title" className="mt-5 font-display text-[1.75rem] leading-tight text-ink">
              {L(`Delete ${company.name}?`, `Supprimer ${company.name} ?`)}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
              {L(
                <>
                  This removes{" "}
                  <strong className="text-ink">
                    all its posts, highlights and the client login
                  </strong>
                  . It can&rsquo;t be undone.
                </>,
                <>
                  Cette action supprime{" "}
                  <strong className="text-ink">
                    toutes ses publications, ses stories à la une et l’accès client
                  </strong>
                  . Elle est définitive.
                </>,
              )}
            </p>
            <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row">
              <button
                autoFocus
                disabled={deleteBusy}
                onClick={() => setConfirmDelete(false)}
                className="h-12 rounded-full bg-[#F0EEEA] px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-mist"
              >
                {L("Keep it", "Conserver")}
              </button>
              {!company.archived_at && (
                <button
                  disabled={deleteBusy}
                  onClick={() => setArchived(true)}
                  title={L(
                    "Keeps the posts, closes the review link and frees the room",
                    "Conserve les publications, ferme le lien de validation et libère l’espace client",
                  )}
                  className="h-12 rounded-full border border-mist px-6 text-[15px] font-semibold text-ink transition-colors hover:border-ink"
                >
                  {L("Archive instead", "Archiver plutôt")}
                </button>
              )}
              <button
                disabled={deleteBusy}
                onClick={deleteCompany}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-danger-ink px-6 text-[15px] font-semibold text-white transition-[background-color,transform] hover:bg-[#861830] active:scale-[0.97] disabled:opacity-60"
              >
                {deleteBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deleteBusy
                  ? L("Deleting…", "Suppression…")
                  : L("Delete client", "Supprimer le client")}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

const ROUND =
  "grid h-12 w-12 shrink-0 place-items-center rounded-full border border-mist bg-white text-ink-2 transition-[background-color,color,transform,border-color] duration-200 hover:-translate-y-0.5 hover:text-ink active:scale-95";

function RoundAction({
  label,
  href,
  icon: Icon,
}: {
  label: string;
  href: string;
  icon: LucideIcon;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
      className={ROUND}
    >
      <Icon className="h-[18px] w-[18px]" />
    </a>
  );
}

const STATUS: Record<
  string,
  { label: string; fr: string; short?: string; chip: string; ring: string }
> = {
  pending: {
    label: "Waiting",
    fr: "En attente",
    chip: "bg-pending-soft text-pending-ink",
    ring: "",
  },
  approved: {
    label: "Approved",
    fr: "Validé",
    chip: "bg-success-soft text-success-ink",
    ring: "ring-2 ring-success ring-offset-2",
  },
  rejected: {
    label: "Rejected",
    fr: "Modifications demandées",
    // Tiles are narrow on phones: the chip uses the short form.
    short: "Modifs demandées",
    chip: "bg-danger-soft text-danger-ink",
    ring: "ring-2 ring-danger-ink/70 ring-offset-2",
  },
  posted: {
    label: "Posted",
    fr: "Publié",
    chip: "bg-[#EAF0FC] text-[#2349A3]",
    ring: "ring-2 ring-[#2349A3]/60 ring-offset-2",
  },
};
const statusOf = (s: string) => STATUS[s] ?? STATUS.pending;

function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  small = false,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; icon?: LucideIcon; count?: number }[];
  small?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-[#EDEBE6] p-1 [scrollbar-width:none]"
    >
      {options.map((o) => {
        const on = value === o.id;
        const Icon = o.icon;
        return (
          <button
            key={o.id}
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow] duration-200",
              small ? "h-8 px-3 text-[13px]" : "h-10 px-3 text-[14px] sm:px-4",
              on
                ? "bg-white text-ink shadow-[0_2px_10px_-3px_rgba(34,34,34,0.25)]"
                : "text-ink-2 hover:text-ink",
            )}
          >
            {Icon && <Icon className={cn("h-4 w-4", on && "text-coral-text")} aria-hidden />}
            {o.label}
            {o.count !== undefined && (
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 text-center text-[11px] tabular-nums",
                  on ? "bg-coral-soft text-coral-text" : "bg-black/5",
                )}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Panel({
  icon,
  title,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn("rounded-[24px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6", className)}
    >
      <div className="mb-4 flex items-center gap-3">
        <IconBox icon={icon} size="sm" />
        <p className="text-[15px] font-semibold text-ink">{title}</p>
      </div>
      {children}
    </div>
  );
}

function ImageRow({
  title,
  help,
  url,
  busy,
  round = false,
  onFile,
  onRemove,
}: {
  title: string;
  help: string;
  url: string | null | undefined;
  busy: boolean;
  round?: boolean;
  onFile: (f: File) => void;
  onRemove: () => void;
}) {
  const L = useL();
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "grid shrink-0 place-items-center overflow-hidden bg-canvas text-slate",
          round ? "h-12 w-12 rounded-full" : "h-12 w-20 rounded-[12px]",
        )}
      >
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-4 w-4" aria-hidden />
        )}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="text-[12px] text-slate">{help}</p>
      </div>
      <label className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#F0EEEA] px-4 text-[13px] font-semibold text-ink transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-ink hover:bg-mist">
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
        />
        {busy
          ? L("Uploading…", "Import…")
          : url
            ? L("Replace", "Remplacer")
            : L("Upload", "Importer")}
      </label>
      {url && (
        <button
          onClick={onRemove}
          aria-label={L(`Remove ${title.toLowerCase()}`, `Retirer : ${title.toLowerCase()}`)}
          className="grid h-9 w-9 place-items-center rounded-full text-slate transition-colors hover:bg-danger-soft hover:text-danger-ink"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function SortableTile({ post, onOpen }: { post: Post; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: post.id,
  });
  const L = useL();
  const st = statusOf(post.status);
  return (
    <button
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onClick={onOpen}
      className={cn(
        "tw-drag group relative aspect-square touch-none overflow-hidden rounded-[18px] bg-canvas transition-[box-shadow,opacity] duration-200 hover:shadow-[0_18px_34px_-18px_rgba(34,34,34,0.55)]",
        st.ring,
        isDragging && "z-10 opacity-60 shadow-[0_24px_40px_-16px_rgba(212,61,26,0.55)]",
      )}
    >
      <Media
        post={post}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
      />
      <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold capitalize text-ink">
        {L(post.post_type, typeFr(post.post_type))}
      </span>
      {(post.post_type === "reel" || post.media_type === "video") && (
        <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink/60">
          <Play className="h-3 w-3 fill-white text-white" />
        </span>
      )}
      {post.post_type === "carousel" && (
        <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink/60">
          <Images className="h-3 w-3 text-white" />
        </span>
      )}
      <span
        className={cn(
          "absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-semibold",
          st.chip,
        )}
      >
        {L(st.label, st.short ?? st.fr)}
      </span>
      {post.status === "approved" && (
        <span className="absolute inset-x-2 bottom-2 hidden h-8 items-center justify-center gap-1.5 rounded-full bg-ink text-[12px] font-semibold text-white group-hover:flex group-focus-visible:flex">
          <Rocket className="h-3.5 w-3.5 text-coral" /> {L("Mark posted", "Marquer publiée")}
        </span>
      )}
    </button>
  );
}

function HighlightsCard({
  company,
  highlights,
  onChanged,
}: {
  company: Company;
  highlights: Highlight[];
  onChanged: () => void;
}) {
  const L = useL();
  const locale = useLocale();
  const [emoji, setEmoji] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(image?: string) {
    if (!emoji && !label && !image) return;
    setBusy(true);
    const { error } = await supabase.from("highlights").insert({
      company_id: company.id,
      emoji: emoji || null,
      label: label || null,
      image: image || null,
      position: highlights.length,
    });
    setBusy(false);
    if (error) return toastError(error, locale);
    setEmoji("");
    setLabel("");
    onChanged();
  }

  async function uploadAndAdd(file: File) {
    setBusy(true);
    try {
      const path = `${company.id}/highlights/${Date.now()}-${safeStorageName(file.name)}`;
      const { error: upErr } = await supabase.storage.from("media").upload(path, file);
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("media").getPublicUrl(path);
      await add(data.publicUrl);
    } catch (err) {
      toastError(err, locale);
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("highlights").delete().eq("id", id);
    if (error) return toastError(error, locale);
    onChanged();
  }

  return (
    <Panel icon={CircleDashed} title={L("Highlights", "Stories à la une")}>
      {highlights.length > 0 ? (
        <div className="flex flex-wrap gap-4">
          {highlights.map((h) => (
            <div key={h.id} className="group flex w-16 flex-col items-center gap-1.5">
              <div className="relative">
                <span className="grid h-14 w-14 place-items-center overflow-hidden rounded-full bg-canvas ring-2 ring-coral/40 ring-offset-2">
                  {h.image ? (
                    <img src={h.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xl">{h.emoji || "○"}</span>
                  )}
                </span>
                <button
                  onClick={() => remove(h.id)}
                  aria-label={L(
                    `Remove ${h.label || "highlight"}`,
                    `Retirer ${h.label ? `« ${h.label} »` : "la story à la une"}`,
                  )}
                  className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-white text-slate shadow-[var(--shadow-card)] transition-colors hover:bg-danger-soft hover:text-danger-ink"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <span className="max-w-[64px] truncate text-[11px] text-ink-2">{h.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-slate">
          {L(
            "The round stories under the bio. Add one with an emoji or an image.",
            "Les stories rondes sous la bio. Ajoutez-en une avec un emoji ou une image.",
          )}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <input
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          placeholder={L("Emoji", "Emoji")}
          aria-label={L("Highlight emoji", "Emoji de la story à la une")}
          className={cn(FIELD, "w-20 text-center")}
        />
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void add()}
          placeholder={L("Label", "Titre")}
          aria-label={L("Highlight label", "Titre de la story à la une")}
          className={cn(FIELD, "min-w-0 flex-1")}
        />
        <label className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-[#F0EEEA] px-4 text-[13px] font-semibold text-ink transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-ink hover:bg-mist">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && uploadAndAdd(e.target.files[0])}
          />
          <ImagePlus className="h-4 w-4" aria-hidden /> {L("Image", "Image")}
        </label>
        <button disabled={busy} onClick={() => add()} className={pillClass("ink", "sm")}>
          <span className="tw-pill-label relative whitespace-nowrap">{L("Add", "Ajouter")}</span>
          <PillKnob tone="ink" size="sm" icon={Plus} busy={busy} />
        </button>
      </div>
    </Panel>
  );
}

const FIELD =
  "h-11 rounded-[12px] border border-mist bg-[#FAFAF8] px-3.5 text-[14px] text-ink outline-none transition-[border-color,background-color,box-shadow] placeholder:text-slate focus:border-ink focus:bg-white focus:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]";

function ProfileField({
  label,
  value,
  multiline,
  onSave,
}: {
  label: string;
  value: string;
  multiline?: boolean;
  onSave: (v: string) => void;
}) {
  const L = useL();
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const id = useId();
  const dirty = v !== value;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium text-ink-2">
        {label}
      </label>
      <div className="relative">
        {multiline ? (
          <textarea
            id={id}
            value={v}
            onChange={(e) => setV(e.target.value)}
            rows={3}
            className={cn(FIELD, "h-auto w-full resize-none py-2.5 pr-20")}
          />
        ) : (
          <input
            id={id}
            value={v}
            onChange={(e) => setV(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && dirty && onSave(v)}
            className={cn(FIELD, "w-full", dirty && "pr-20")}
          />
        )}
        {dirty && (
          <button
            onClick={() => onSave(v)}
            className="tw-page-in absolute right-1.5 top-1.5 inline-flex h-8 items-center gap-1 rounded-full bg-coral-strong px-3 text-[12px] font-semibold text-white transition-colors hover:bg-coral-hover"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> {L("Save", "OK")}
          </button>
        )}
      </div>
    </div>
  );
}
