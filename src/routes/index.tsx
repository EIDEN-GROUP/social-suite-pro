import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, ArrowUpRight, Check, MapPin, Phone, Send, X } from "lucide-react";
import { PhonePreview } from "@/components/PhonePreview";
import { Media } from "@/components/Media";
import logoUrl from "@/assets/logo.jpg";
import { submitContact } from "@/lib/contact.functions";
import {
  PLATFORMS,
  type Platform,
  type Post,
  type PostType,
  type Company,
  type Highlight,
} from "@/lib/types";

// ---- Studio contact details ------------------------------------------------
const WHATSAPP_NUMBER = "212777777428"; // Morocco line - WhatsApp
const WHATSAPP_PREFILL =
  "Hi Simulator, I'd like to see how the approval studio works for my agency.";
const waLink = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
const CONTACT = {
  address: "Agadir Bay, Technopole 1 Bloc B, Agadir 80000",
  phones: [
    { label: "US / Canada", display: "+1 613 706 9011", tel: "+16137069011" },
    { label: "Morocco", display: "+212 7 77 77 74 28", tel: "+212777777428" },
  ],
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Simulator - Show the post before it's posted" },
      {
        name: "description",
        content:
          "Agencies present Instagram, TikTok, Facebook, X and LinkedIn campaigns exactly as they will appear. Clients approve each post, or leave a note, from one link.",
      },
      { property: "og:title", content: "Simulator - Social media approval studio" },
      {
        property: "og:description",
        content:
          "Your client sees the real feed, taps a post, approves it or asks for a change. You see the answer the moment they decide.",
      },
    ],
  }),
  component: Index,
});

// ---- Demo content so visitors can play with every platform on the homepage ----
const demoCompany: Company = {
  id: "demo",
  slug: "simulator",
  name: "Simulator Studio",
  accent_color: "#dc2743",
  logo_url: null,
  bio: "Where social campaigns get the green light",
  username: "simulator.studio",
  profile_pic_url: "https://picsum.photos/seed/atelieravatar/200/200",
  followers: "64.4k",
  following: 128,
  link: "https://simulator.eiden-group.com",
  category: "Creative Studio",
  cover_url: "https://picsum.photos/seed/ateliercover/1200/400",
};
let _n = 0;
const mk = (platform: Platform, post_type: PostType, seed: string, caption = ""): Post => ({
  id: `demo-${_n++}`,
  company_id: "demo",
  platform,
  post_type,
  media_url: `https://picsum.photos/seed/${seed}/600/800`,
  media_type: "image",
  extra_media: [],
  caption,
  position: _n,
  status: "approved",
  client_comment: null,
  decided_at: null,
  scheduled_at: null,
  post_url: null,
  posted_at: null,
  created_at: "",
});
const demoPosts: Post[] = [
  ...Array.from({ length: 6 }).map((_, i) =>
    mk("instagram", "post", `igp${i}`, `Campaign frame ${i + 1} - autumn drop.`),
  ),
  mk("instagram", "reel", "igr1", "Behind the scenes"),
  mk("instagram", "reel", "igr2", "Launch teaser"),
  mk("instagram", "story", "igs1", "Weekend teaser"),
  ...["t1", "t2", "t3"].map((s) => mk("tiktok", "reel", s, "New drop just landed")),
  ...["f1", "f2"].map((s) => mk("facebook", "post", s, "Big news for our community today.")),
  ...["x1", "x2", "x3"].map((s) => mk("twitter", "post", s, "Shipping something special today.")),
  ...["l1", "l2"].map((s) =>
    mk("linkedin", "post", s, "We're proud to announce our latest campaign."),
  ),
];
const demoHighlights: Highlight[] = [
  {
    id: "h1",
    company_id: "demo",
    label: "Launch",
    emoji: "🚀",
    image: "https://picsum.photos/seed/hll/200/200",
    position: 0,
    created_at: "",
  },
  {
    id: "h2",
    company_id: "demo",
    label: "BTS",
    emoji: "🎬",
    image: "https://picsum.photos/seed/hlb/200/200",
    position: 1,
    created_at: "",
  },
  {
    id: "h3",
    company_id: "demo",
    label: "Press",
    emoji: "📰",
    image: null,
    position: 2,
    created_at: "",
  },
];

const inkButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] bg-ink px-6 text-sm font-semibold text-paper transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50";
const lineButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius)] border border-ink/25 px-6 text-sm font-semibold text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const navLink =
  "inline-flex h-10 items-center text-sm text-muted-foreground transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Index() {
  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-rule bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="/"
            className="flex h-10 items-center gap-2.5 font-display text-2xl tracking-tight"
          >
            <img src={logoUrl} alt="" className="h-8 w-8 rounded-[var(--radius)] object-cover" />
            Simulator
          </a>
          <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
            <a href="#how" className={navLink}>
              How it works
            </a>
            <a href="#client" className={navLink}>
              What clients see
            </a>
            <a href="#contact" className={navLink}>
              Contact
            </a>
          </nav>
          <a href="#contact" className={`${inkButton} h-10 px-4`}>
            Book a demo
          </a>
        </div>
      </header>

      <Hero />
      <Problem />
      <HowItWorks />
      <ClientRoom />
      <ContactSection />

      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="font-display text-xl text-ink">Simulator</span>
          <span>Approval workflow for social media agencies. Agadir, Morocco.</span>
        </div>
      </footer>
    </main>
  );
}

/* ---------------------------------------------------------------- Hero */

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-14 px-4 pb-20 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10 lg:pb-28">
      <div className="max-w-xl">
        <p className="text-sm font-medium text-muted-foreground">
          Social media approval studio for agencies
        </p>
        <h1 className="mt-5 font-display text-[3.4rem] leading-[0.92] sm:text-7xl lg:text-[5.5rem]">
          Show the post <span className="marker">before</span> it&apos;s posted.
        </h1>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-foreground/75">
          Your client opens one link and sees the campaign as it will look on Instagram, TikTok,
          Facebook, X and LinkedIn. They tap a post, approve it or leave a note. You see the answer
          the moment they decide.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <a href="#contact" className={inkButton}>
            Book a demo <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <a href="#client" className={lineButton}>
            Try the approval card
          </a>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[340px] lg:mx-0 lg:mr-36">
        <LivePhone />
        <MarginNotes />
      </div>
    </section>
  );
}

/** Client decisions written in the margin of the proof, like a proofreader's marks. */
function MarginNotes() {
  const notes = [
    {
      tone: "approve" as const,
      title: "Approved",
      meta: "Reel, autumn drop",
      className: "lg:-left-44 lg:top-40",
      delay: "0.4s",
    },
    {
      tone: "proof" as const,
      title: "“Can the logo be brighter?”",
      meta: "Post 3, client note",
      className: "lg:-right-40 lg:top-[19rem]",
      delay: "0.9s",
    },
  ];
  return (
    <ul className="mt-6 grid gap-2 lg:mt-0" aria-label="Example client decisions">
      {notes.map((n) => (
        <li
          key={n.title}
          style={{ animationDelay: n.delay }}
          className={`proof-mark flex items-start gap-3 border border-rule bg-card px-3.5 py-3 text-sm lg:absolute lg:w-48 ${n.className}`}
        >
          <span
            aria-hidden
            className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${n.tone === "approve" ? "bg-approve" : "bg-proof"}`}
          />
          <span>
            <span className="block font-medium text-ink">{n.title}</span>
            <span className="block text-muted-foreground">{n.meta}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Live phone - cycles platforms slowly until the visitor picks one. */
function LivePhone() {
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [interacted, setInteracted] = useState(false);
  const [open, setOpen] = useState<Post | null>(null);

  useEffect(() => {
    if (interacted) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      setPlatform((prev) => {
        const i = PLATFORMS.findIndex((p) => p.id === prev);
        return PLATFORMS[(i + 1) % PLATFORMS.length].id;
      });
    }, 4000);
    return () => clearInterval(id);
  }, [interacted]);

  const posts = demoPosts.filter((p) => p.platform === platform);

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        role="tablist"
        aria-label="Platform"
        className="grid w-full grid-cols-5 border border-rule bg-card p-1"
      >
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={platform === p.id}
            onClick={() => {
              setInteracted(true);
              setPlatform(p.id);
            }}
            className={`h-10 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink ${platform === p.id ? "bg-ink text-paper" : "text-muted-foreground hover:text-ink"}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="w-full drop-shadow-[0_30px_40px_rgba(13,13,13,0.18)]">
        <PhonePreview
          platform={platform}
          company={demoCompany}
          posts={posts}
          highlights={demoHighlights}
          onTap={(p) => {
            setInteracted(true);
            setOpen(p);
          }}
        />
      </div>

      <p className="text-sm text-muted-foreground">Tap any post to review it.</p>

      {open && <DemoViewer post={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Lets homepage visitors open any demo post and try the approve / change flow. */
function DemoViewer({ post, onClose }: { post: Post; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function act(kind: "approved" | "changes") {
    toast.success(kind === "approved" ? "Approved" : "Changes requested", {
      description: "That's the whole flow. Your clients do exactly this on real campaigns.",
    });
    onClose();
  }
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Review this post"
        className="flex max-h-[90vh] w-full max-w-sm flex-col overflow-hidden bg-ink text-paper"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-sm capitalize text-paper/70">
            {post.platform === "twitter" ? "X" : post.platform} {post.post_type}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid h-10 w-10 place-items-center focus-visible:outline-2 focus-visible:outline-paper"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <Media
          post={post}
          className="max-h-[55vh] w-full object-contain"
          controls={post.media_type === "video"}
          autoPlay={post.media_type === "video"}
          loop
          muted={false}
        />
        {post.caption && <p className="px-4 py-3 text-sm text-paper/85">{post.caption}</p>}
        <div className="grid grid-cols-2 gap-2 border-t border-paper/10 p-3">
          <button
            onClick={() => act("approved")}
            className="h-11 bg-approve text-sm font-semibold text-paper focus-visible:outline-2 focus-visible:outline-paper"
          >
            Approve
          </button>
          <button
            onClick={() => act("changes")}
            className="h-11 border border-paper/30 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-paper"
          >
            Request changes
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Problem */

function Problem() {
  return (
    <section className="border-y border-rule bg-card">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
        <p className="max-w-4xl font-display text-4xl leading-[1.02] text-ink/50 sm:text-5xl md:text-6xl">
          Screenshots pasted into a PDF. A message thread forty replies long. &ldquo;Wait, which
          version did we approve?&rdquo;
        </p>
        <p className="mt-8 max-w-4xl font-display text-4xl leading-[1.02] sm:text-5xl md:text-6xl">
          Simulator replaces all of it with one link per client.
        </p>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- How it works */

function HowItWorks() {
  const steps = [
    {
      verb: "Upload",
      text: "Add images, videos and captions to the client's workspace. Choose the platform and the format: feed post, carousel, reel, story or timeline post.",
      artefact: <Chip>Instagram, reel</Chip>,
    },
    {
      verb: "Share",
      text: "Send the client their link and password. They see their own name, logo and profile, laid out like the real app, on their phone or their laptop.",
      artefact: <Chip>Link and password</Chip>,
    },
    {
      verb: "Decide",
      text: "The client taps a post and approves it, or asks for a change with a note. The decision lands in your studio straight away, with the time it was made.",
      artefact: (
        <span className="flex flex-wrap gap-2">
          <Chip tone="approve">Approved</Chip>
          <Chip tone="proof">Changes requested</Chip>
        </span>
      ),
    },
  ];
  return (
    <section id="how" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
        <div className="grid gap-4 md:grid-cols-[1fr_2fr] md:gap-10">
          <h2 className="font-display text-5xl leading-none md:text-6xl">How it works</h2>
          <p className="max-w-lg text-lg text-foreground/75 md:pt-2">
            Three steps, and the client only ever does the last one.
          </p>
        </div>
        <ol className="mt-14 border-t border-ink">
          {steps.map((s) => (
            <li
              key={s.verb}
              className="grid gap-4 border-b border-rule py-8 md:grid-cols-[1fr_2fr] md:gap-10 md:py-10"
            >
              <h3 className="font-display text-4xl leading-none md:text-5xl">{s.verb}</h3>
              <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-start lg:gap-10">
                <p className="max-w-lg leading-relaxed text-foreground/75">{s.text}</p>
                <div>{s.artefact}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "approve" | "proof" }) {
  const dot = tone === "approve" ? "bg-approve" : tone === "proof" ? "bg-proof" : "bg-ink/30";
  return (
    <span className="inline-flex h-9 items-center gap-2 whitespace-nowrap border border-rule bg-card px-3 text-sm">
      <span aria-hidden className={`h-2 w-2 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

/* ------------------------------------------------- What the client sees */

function ClientRoom() {
  const points = [
    "Instagram grids, reels and stories, TikTok, Facebook pages, X and LinkedIn timelines, each in its real layout.",
    "Branded to the client: their name, logo, profile picture and bio.",
    "A link and a password. No account for the client to create.",
    "Every decision and note is saved with its date, so nobody has to ask which version was final.",
  ];
  return (
    <section id="client" className="scroll-mt-20 bg-ink text-paper">
      <div className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1fr_380px] lg:items-center lg:gap-20">
        <div>
          <h2 className="font-display text-5xl leading-none md:text-6xl">What your client sees</h2>
          <p className="mt-6 max-w-md text-lg text-paper/70">
            One post at a time, and two choices. Try the card: it works the way it does for your
            clients.
          </p>
          <ul className="mt-10 max-w-lg border-t border-paper/15">
            {points.map((p) => (
              <li key={p} className="flex gap-4 border-b border-paper/15 py-4 text-paper/85">
                <Check className="mt-1 h-4 w-4 shrink-0 text-marker" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <ApprovalCard />
      </div>
    </section>
  );
}

/** A working copy of the client's decision card. */
function ApprovalCard() {
  const [state, setState] = useState<"pending" | "approved" | "writing" | "changes">("pending");
  const [note, setNote] = useState("");
  const post = demoPosts[2];

  const status =
    state === "approved"
      ? { label: "Approved", dot: "bg-approve" }
      : state === "changes"
        ? { label: "Changes requested", dot: "bg-proof" }
        : { label: "Waiting for you", dot: "bg-marker" };

  return (
    <div className="mx-auto w-full max-w-[380px] bg-paper text-ink">
      <div className="flex items-center justify-between border-b border-rule px-4 py-3">
        <div className="flex items-center gap-2.5">
          <img
            src={demoCompany.profile_pic_url ?? ""}
            alt=""
            className="h-8 w-8 rounded-full object-cover"
          />
          <div className="text-sm leading-tight">
            <div className="font-semibold">{demoCompany.username}</div>
            <div className="text-muted-foreground">Instagram post, Thu 10:00</div>
          </div>
        </div>
      </div>

      <div className="relative">
        <img
          src={post.media_url ?? undefined}
          alt="Campaign image awaiting approval"
          className="aspect-[4/5] w-full object-cover"
        />
        {state === "approved" && (
          <span className="proof-stamp absolute right-4 top-4 border-2 border-approve bg-paper/90 px-3 py-1 font-display text-2xl uppercase tracking-wide text-approve">
            Approved
          </span>
        )}
      </div>

      <div className="px-4 py-4">
        <p className="text-sm">
          <span className="font-semibold">{demoCompany.username}</span> {post.caption}
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm" aria-live="polite">
          <span aria-hidden className={`h-2 w-2 rounded-full ${status.dot}`} />
          {status.label}
        </p>
        {state === "changes" && note && (
          <p className="mt-3 border-l-2 border-proof pl-3 text-sm text-foreground/80">{note}</p>
        )}

        {state === "writing" ? (
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!note.trim()) return;
              setState("changes");
            }}
          >
            <label className="block text-sm font-medium" htmlFor="demo-note">
              What should change?
            </label>
            <textarea
              id="demo-note"
              autoFocus
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Can the logo be brighter?"
              className="mt-1.5 w-full resize-none border border-rule bg-card px-3 py-2 text-sm focus-visible:border-ink focus-visible:outline-none"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="submit" disabled={!note.trim()} className={`${inkButton} h-11`}>
                Send note
              </button>
              <button
                type="button"
                onClick={() => setState("pending")}
                className={`${lineButton} h-11`}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : state === "pending" ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={() => setState("approved")}
              className="h-11 bg-approve text-sm font-semibold text-paper transition-colors hover:bg-approve/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-approve"
            >
              Approve
            </button>
            <button onClick={() => setState("writing")} className={`${lineButton} h-11 px-2`}>
              Request changes
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              setState("pending");
              setNote("");
            }}
            className="mt-4 inline-flex h-10 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-ink"
          >
            Reset the demo
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Contact */

/** Capture the lead, then open a WhatsApp chat with the message already written. */
function ContactSection() {
  const send = useServerFn(submitContact);
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [busy, setBusy] = useState(false);
  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      toast.error("Add your name and a short message.");
      return;
    }
    setBusy(true);
    try {
      await send({ data: form });
      const text = `Hi Simulator, I'm ${form.name.trim()}.${form.email.trim() ? ` (${form.email.trim()})` : ""}\n\n${form.message.trim()}`;
      window.open(waLink(text), "_blank", "noopener,noreferrer");
      toast.success("Thanks. Opening WhatsApp so we can reply.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      toast.error((err as Error).message || "Couldn't send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field =
    "mt-1.5 w-full border border-rule bg-card px-3.5 py-3 text-base focus-visible:border-ink focus-visible:outline-none sm:text-sm";
  const label = "text-sm font-medium";

  return (
    <section id="contact" className="scroll-mt-20">
      <div className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <h2 className="font-display text-5xl leading-none md:text-6xl">
            See it with your own clients
          </h2>
          <p className="mt-6 max-w-md text-lg text-foreground/75">
            Tell us about your studio and we&apos;ll set up a workspace with your branding. We reply
            on WhatsApp, usually the same day.
          </p>

          <div className="mt-10 flex items-center gap-5 border-t border-rule pt-8">
            <a
              href={waLink(WHATSAPP_PREFILL)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open a WhatsApp chat with Simulator"
              className="shrink-0 border border-rule bg-white p-2 transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <QRCodeSVG
                value={waLink(WHATSAPP_PREFILL)}
                size={104}
                bgColor="#ffffff"
                fgColor="#0d0d0d"
                level="M"
              />
            </a>
            <div className="text-sm">
              <p className="font-medium">Prefer to just message us?</p>
              <p className="mt-1 text-muted-foreground">Scan the code with your phone camera.</p>
              <a
                href={waLink(WHATSAPP_PREFILL)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex h-10 items-center gap-1 font-medium underline underline-offset-4"
              >
                Open WhatsApp <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </div>

          <address className="mt-8 space-y-1 text-sm not-italic">
            <p className="flex items-start gap-3 py-1.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              {CONTACT.address}
            </p>
            {CONTACT.phones.map((p) => (
              <a
                key={p.tel}
                href={`tel:${p.tel}`}
                className="flex min-h-10 items-center gap-3 hover:underline"
              >
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="tabular-nums">{p.display}</span>
                <span className="text-muted-foreground">{p.label}</span>
              </a>
            ))}
          </address>
        </div>

        <form onSubmit={onSubmit} className="border border-rule bg-card/60 p-5 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={label}>Name</span>
              <input
                value={form.name}
                onChange={set("name")}
                required
                autoComplete="name"
                className={field}
              />
            </label>
            <label className="block">
              <span className={label}>
                Email <span className="font-normal text-muted-foreground">(optional)</span>
              </span>
              <input
                value={form.email}
                onChange={set("email")}
                type="email"
                autoComplete="email"
                className={field}
              />
            </label>
          </div>
          <label className="mt-5 block">
            <span className={label}>
              Phone <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <input
              value={form.phone}
              onChange={set("phone")}
              type="tel"
              autoComplete="tel"
              className={field}
            />
          </label>
          <label className="mt-5 block">
            <span className={label}>What would you like to show your clients?</span>
            <textarea
              value={form.message}
              onChange={set("message")}
              required
              rows={5}
              placeholder="We run Instagram and TikTok for six restaurants and approvals take a week."
              className={`${field} resize-none`}
            />
          </label>
          <button disabled={busy} className={`${inkButton} mt-6 w-full`}>
            {busy ? (
              "Sending..."
            ) : (
              <>
                Send and open WhatsApp <Send className="h-4 w-4" aria-hidden />
              </>
            )}
          </button>
          <p className="mt-3 text-sm text-muted-foreground">
            We keep your message, then open WhatsApp so the conversation can continue there.
          </p>
        </form>
      </div>
    </section>
  );
}
