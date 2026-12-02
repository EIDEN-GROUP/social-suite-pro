import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { CommentsApi } from "@/components/comments/Pins";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { Company, Post, Highlight } from "@/lib/types";
import {
  getClientWorkspace,
  clientDecide,
  getCompanyBranding,
  getClientSnapshot,
  clientListComments,
  clientAddComment,
  type CompanyBranding,
  type ClientSnapshot,
  type RoomInfo,
} from "@/lib/client.functions";
import { ApprovalRoom } from "@/components/client/ApprovalRoom";
import { artUrl } from "@/components/twino/art";
import { TwinoLogo } from "@/components/twino/logo";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { Lock, Eye, EyeOff, Check, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/c/$slug")({
  ssr: false,
  head: () => ({ meta: [{ title: "For your approval - Twino" }] }),
  component: ClientRoom,
});

function ClientRoom() {
  const { slug } = Route.useParams();
  const loadWorkspace = useServerFn(getClientWorkspace);
  const decide = useServerFn(clientDecide);
  const loadBranding = useServerFn(getCompanyBranding);
  const loadSnapshot = useServerFn(getClientSnapshot);
  const listComments = useServerFn(clientListComments);
  const addComment = useServerFn(clientAddComment);

  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [company, setCompany] = useState<Company | null>(null);
  const [branding, setBranding] = useState<CompanyBranding | null>(null);
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [snapshot, setSnapshot] = useState<ClientSnapshot | null>(null);

  const storageKey = `atelier_pw:${slug}`;

  const commentsApi = useMemo<CommentsApi>(
    () => ({
      me: "client",
      list: (postId) => listComments({ data: { slug, password: pw, postId } }),
      add: async (input) => {
        await addComment({ data: { slug, password: pw, ...input } });
      },
    }),
    [slug, pw, listComments, addComment],
  );

  async function load(password: string) {
    const res = await loadWorkspace({ data: { slug, password } });
    setCompany(res.company);
    setPosts(res.posts);
    setHighlights(res.highlights);
    setRoom(res.room);
    setAuthed(true);
    sessionStorage.setItem(storageKey, password);
    setPw(password);
  }

  useEffect(() => {
    // Greet the client in their own colours/logo before they sign in.
    loadBranding({ data: { slug } })
      .then((r) => {
        setBranding(r.branding);
        setRoom(r.room);
      })
      .catch(() => setBranding(null));

    const saved = sessionStorage.getItem(storageKey);
    if (!saved) {
      setLoading(false);
      return;
    }
    load(saved)
      .catch(() => sessionStorage.removeItem(storageKey))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Light insights snapshot (followers / totals) once the client is signed in.
  useEffect(() => {
    if (!authed || !company || !pw) return;
    let alive = true;
    loadSnapshot({ data: { slug, password: pw } })
      .then((s) => alive && setSnapshot(s))
      .catch(() => alive && setSnapshot(null));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed, company?.id]);

  async function refresh() {
    if (!pw) return;
    try {
      const res = await loadWorkspace({ data: { slug, password: pw } });
      setPosts(res.posts);
      setHighlights(res.highlights);
      setCompany(res.company);
      setRoom(res.room);
    } catch {
      /* ignore transient refresh errors */
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await load(pw);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  function logout() {
    sessionStorage.removeItem(storageKey);
    setAuthed(false);
    setCompany(null);
    setPw("");
    setSnapshot(null);
  }

  if (loading)
    return (
      <div className="twino grid min-h-screen place-items-center bg-[#FBFAF8]">
        <span className="animate-pulse text-[28px]">
          <TwinoLogo />
        </span>
      </div>
    );

  if (room && !room.open) return <RoomPaused slug={slug} branding={branding} />;

  if (!authed || !company) {
    const shared: LoginProps = {
      slug,
      branding,
      room,
      pw,
      setPw,
      submitting,
      onSubmit: handleLogin,
    };
    return <StudioLogin {...shared} />;
  }

  return (
    <ApprovalRoom
      commentsApi={commentsApi}
      company={company}
      posts={posts}
      highlights={highlights}
      snapshot={snapshot}
      room={room}
      onLogout={logout}
      onDecide={async (post, status, comment) => {
        await decide({ data: { slug, password: pw, postId: post.id, status, comment } });
        await refresh();
      }}
    />
  );
}

type LoginProps = {
  slug: string;
  branding: CompanyBranding | null;
  room: RoomInfo | null;
  pw: string;
  setPw: (v: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
};

/** Turn a workspace slug into a presentable title (never shown as a raw slug). */
function prettyName(slug: string) {
  return (
    slug
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || "Your studio"
  );
}

/**
 * Shared "studio" login for every non-Lunja company client. A full-bleed
 * split-screen identity: a deep-aubergine brand stage on the left with a live,
 * auto-playing demo phone and floating review stickers, and a clean white
 * sign-in panel on the right. The company's own accent colour tints everything,
 * so the design never needs per-company edits.
 */
function StudioLogin({ slug, branding, room, pw, setPw, submitting, onSubmit }: LoginProps) {
  const [show, setShow] = useState(false);
  const accent = branding?.accent_color || "#FF5A36";
  const logo = branding?.logo_url || branding?.profile_pic_url || null;
  const brandName = branding?.name || prettyName(slug);
  const initials = (branding?.name || slug).slice(0, 2).toUpperCase();
  const scene = artUrl("cta-scene");

  const Avatar = ({ size }: { size: string }) => (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink font-bold text-white ring-[3px] ring-offset-2 ring-offset-white ${size}`}
      style={{ ["--tw-ring-color" as string]: accent }}
    >
      {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : initials}
    </span>
  );

  return (
    <main className="twino min-h-screen bg-[#FBFAF8] text-ink lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* Photo stage: desktop left panel, phone banner */}
      <section className="relative h-[230px] overflow-hidden rounded-b-[32px] bg-[#FF9C7F] sm:h-[300px] lg:m-4 lg:h-auto lg:rounded-[32px]">
        {scene && (
          <img
            src={scene}
            alt="Friends laughing over a post on a phone at a coral table"
            className="absolute inset-0 h-full w-full object-cover object-[62%_40%]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/5 to-ink/25" />

        <div className="relative flex h-full flex-col justify-between p-5 sm:p-7 lg:p-9">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-white text-[13px] font-bold text-ink shadow-[var(--shadow-card)]">
              {logo ? <img src={logo} alt="" className="h-full w-full object-cover" /> : initials}
            </span>
            <div className="leading-tight text-white">
              <p className="text-[16px] font-semibold drop-shadow">{brandName}</p>
              <p className="text-[12px] text-white/85">Approval room</p>
            </div>
          </div>

          {/* floating review cards */}
          <div className="hidden lg:block">
            <div className="studio-float mb-3 ml-auto flex w-fit items-center gap-2.5 rounded-[16px] bg-white py-2 pl-2 pr-4 shadow-[var(--shadow-floating)]">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-success-soft text-success-ink">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold text-ink">Approved</span>
                <span className="block text-[11px] text-slate">Reel · just now</span>
              </span>
            </div>
            <div
              className="studio-float flex w-fit items-center gap-2.5 rounded-[16px] bg-white py-2 pl-2 pr-4 shadow-[var(--shadow-floating)]"
              style={{ animationDelay: "-2.5s" }}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-coral-soft text-coral-text">
                <MessageCircle className="h-4 w-4" />
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold text-ink">
                  &ldquo;Can we brighten the logo?&rdquo;
                </span>
                <span className="block text-[11px] text-slate">Your comment, on the post</span>
              </span>
            </div>
          </div>

          <div className="hidden text-white lg:block">
            <p className="font-display text-[2.6rem] leading-[1.02] tracking-[-0.03em] drop-shadow-sm xl:text-[3.2rem]">
              Your content,
              <br />
              ready for your yes.
            </p>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/90">
              See every post exactly as it will appear, then approve or ask for changes in one tap.
            </p>
          </div>
        </div>
      </section>

      {/* Sign-in */}
      <section className="relative flex flex-col px-5 pb-10 sm:px-10 lg:justify-center lg:px-16">
        <div className="mx-auto -mt-10 w-full max-w-[400px] rounded-[28px] bg-white p-6 shadow-[var(--shadow-floating)] sm:p-8 lg:mt-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <Avatar size="h-16 w-16 text-lg" />
          <h1 className="mt-5 font-display text-[2rem] leading-[1.08] tracking-[-0.03em] text-ink">
            Log in to {brandName}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
            Enter the password your studio shared to open your approval room.
          </p>

          <form onSubmit={onSubmit} className="mt-7">
            <label htmlFor="room-pw" className="mb-1.5 block text-[13px] font-medium text-ink-2">
              Room password
            </label>
            <div className="flex h-14 items-center gap-3 rounded-[16px] border border-mist bg-[#FAFAF8] pl-4 pr-1.5 transition-[border-color,box-shadow,background-color] focus-within:border-ink focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(34,34,34,0.06)]">
              <Lock className="h-5 w-5 shrink-0 text-slate" />
              <input
                id="room-pw"
                type={show ? "text" : "password"}
                autoFocus
                autoComplete="current-password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="Your password"
                style={{ outline: "none" }}
                className="tw-bare h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-slate"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-slate transition-colors hover:bg-canvas hover:text-ink"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>

            <button
              disabled={submitting || !pw}
              className={pillClass("coral", "lg", "mt-5 w-full")}
            >
              <span className="tw-pill-label relative whitespace-nowrap">
                {submitting ? "Opening…" : "Enter approval room"}
              </span>
              <PillKnob tone="coral" size="lg" busy={submitting} />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-[12px] font-medium text-ink-2">
              <Lock className="h-3.5 w-3.5" /> Private link
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-[12px] font-medium text-ink-2">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> No account needed
            </span>
          </div>

          <p className="mt-7 text-[14px] text-slate">
            No password? <span className="font-semibold text-ink">Ask your studio for it.</span>
          </p>
        </div>

        <p className="mx-auto mt-10 flex items-center gap-2 text-[12px] text-slate lg:absolute lg:bottom-8 lg:left-1/2 lg:-translate-x-1/2">
          {room?.agency ? (
            <>
              Shared by
              {room.agency.logo_url ? (
                <img
                  src={room.agency.logo_url}
                  alt={room.agency.name}
                  className="h-6 max-w-[120px] object-contain"
                />
              ) : (
                <span className="font-semibold text-ink">{room.agency.name}</span>
              )}
            </>
          ) : (
            <>
              {room?.badge ? "Reviewed with" : "Powered by"}
              <a href="/?ref=room" target="_blank" rel="noopener" className="text-[16px] text-ink">
                <TwinoLogo />
              </a>
            </>
          )}
        </p>
      </section>
    </main>
  );
}

/** Shown when the agency's workspace is locked or this room is over the plan. */
function RoomPaused({ slug, branding }: { slug: string; branding: CompanyBranding | null }) {
  const name = branding?.name || prettyName(slug);
  const logo = branding?.logo_url || branding?.profile_pic_url || null;
  return (
    <main className="twino grid min-h-screen place-items-center bg-[#FBFAF8] px-5 py-10 text-ink">
      <div className="w-full max-w-[440px] rounded-[28px] bg-white p-7 text-center shadow-[var(--shadow-floating)] sm:p-9">
        <span className="mx-auto grid h-16 w-16 place-items-center overflow-hidden rounded-full bg-ink text-lg font-bold text-white">
          {logo ? (
            <img src={logo} alt="" className="h-full w-full object-cover" />
          ) : (
            name.slice(0, 2).toUpperCase()
          )}
        </span>
        <h1 className="mt-5 font-display text-[1.8rem] leading-tight tracking-[-0.03em]">
          {name}&rsquo;s approval room is paused
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          Nothing is lost. Your studio can reopen it at any time. Reach out to them if you were
          expecting posts to review.
        </p>
      </div>
    </main>
  );
}
