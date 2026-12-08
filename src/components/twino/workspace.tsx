import { useEffect, useState } from "react";
import { scrollToId } from "./smooth-scroll";
import { Lock } from "lucide-react";
import type { Company, Platform as AppPlatform, Post } from "@/lib/types";
import { ApprovalRoom } from "@/components/client/ApprovalRoom";
import { Container, imgUrl, type Platform, type Shot } from "./shared";
import { useL, useLocale, type Locale } from "@/lib/i18n";

/*
 * The homepage demo IS the client approval room: the same ApprovalRoom
 * component clients open from their link, running on demo posts that live
 * only in this page's state. Change the room and this demo follows.
 */

type Tab = Platform | "x";

const toApp = (t: Tab): AppPlatform => (t === "x" ? "twitter" : t);

const company = (locale: Locale) =>
  ({
    id: "demo",
    slug: "atelier-nacre",
    name: "Atelier Nacre",
    accent_color: "#FF5A36",
    logo_url: null,
    bio:
      locale === "fr" ? "Lunettes faites main à Casablanca." : "Handmade eyewear from Casablanca.",
    username: "ateliernacre",
    profile_pic_url: imgUrl("atelier-portrait-sq") ?? null,
    followers: "12.4k",
    following: 210,
    link: "ateliernacre.ma",
    category: locale === "fr" ? "Lunetterie" : "Eyewear",
    cover_url: imgUrl("demo-cover-wide") ?? null,
  }) as Company;

const SHOTS: Shot[] = [
  "atelier-window",
  "atlas-table",
  "riad-pool",
  "atelier-rail",
  "surf-rider",
  "riad-arch",
  "atlas-tea",
  "surf-town",
  "riad-tree",
];
const CAPTIONS = [
  "Winter collection drop. Handmade frames, three new colours. #AtelierNacre",
  "Behind the bench: how one pair takes eight days.",
  "Sunlight, salt air and our new round frames.",
  "Every frame starts as a sketch. Swipe to see it come alive.",
  "Out on the coast this weekend. Where are you wearing yours?",
  "Our studio, in one quiet minute.",
  "Amber tints and the new Ambre line.",
  "Last call for the summer edition.",
  "Customer story: Salma's first pair.",
];
const CAPTIONS_FR = [
  "La collection d’hiver est là. Montures faites main, trois nouveaux coloris. #AtelierNacre",
  "À l’établi : huit jours pour une seule paire.",
  "Soleil, air salin et nos nouvelles montures rondes.",
  "Chaque monture commence par un croquis. Faites défiler pour la voir prendre vie.",
  "Sur la côte ce week-end. Et vous, où portez-vous les vôtres ?",
  "Notre atelier, en une minute de calme.",
  "Verres ambrés et la nouvelle ligne Ambre.",
  "Dernier appel pour l’édition d’été.",
  "Histoire de cliente : la première paire de Salma.",
];
const TYPES: Post["post_type"][] = [
  "carousel",
  "post",
  "reel",
  "post",
  "story",
  "reel",
  "post",
  "carousel",
  "post",
];
const START: Post["status"][] = [
  "pending",
  "approved",
  "pending",
  "posted",
  "pending",
  "rejected",
  "approved",
  "pending",
  "posted",
];

function seedPosts(locale: Locale): Post[] {
  const captions = locale === "fr" ? CAPTIONS_FR : CAPTIONS;
  const out: Post[] = [];
  (["instagram", "tiktok", "facebook", "linkedin", "twitter"] as AppPlatform[]).forEach((pf, k) => {
    SHOTS.forEach((shot, i) => {
      const status = START[(i + k) % START.length]!;
      out.push({
        id: `${pf}-${i}`,
        company_id: "demo",
        platform: pf,
        post_type: TYPES[i]!,
        media_url: imgUrl(`${shot}-sq`) ?? null,
        media_type: "image",
        extra_media:
          TYPES[i] === "carousel"
            ? [SHOTS[(i + 1) % 9], SHOTS[(i + 2) % 9]].map((s) => imgUrl(`${s}-sq`) ?? "")
            : [],
        caption: captions[i]!,
        position: i,
        status,
        client_comment:
          status === "rejected"
            ? locale === "fr"
              ? "On peut essayer une légende plus courte ?"
              : "Can we try a shorter caption?"
            : null,
        decided_at: status === "pending" ? null : new Date().toISOString(),
        posted_at: status === "posted" ? new Date().toISOString() : null,
        post_url: null,
        scheduled_at: null,
        created_at: new Date().toISOString(),
      } as unknown as Post);
    });
  });
  return out;
}

const PLATFORMS: Tab[] = ["instagram", "tiktok", "facebook", "linkedin", "x"];

export function Workspace() {
  const L = useL();
  const locale = useLocale();
  const [posts, setPosts] = useState<Post[]>(() => seedPosts(locale));
  const [hint, setHint] = useState<{ platform: AppPlatform; n: number } | null>(null);

  // Platform-section and footer links switch the room's platform.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<Tab>).detail;
      if (PLATFORMS.includes(id)) setHint((h) => ({ platform: toApp(id), n: (h?.n ?? 0) + 1 }));
    };
    window.addEventListener("tw-platform", on);
    return () => window.removeEventListener("tw-platform", on);
  }, []);

  return (
    <section id="product" aria-labelledby="product-title" className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-[920px] text-center">
          <h2
            id="product-title"
            data-reveal="lines"
            className="text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
          >
            <span className="ln">
              <span>{L("Everything they need to review.", "Tout pour valider.")}</span>
            </span>
            <span className="ln">
              <span>{L("Nothing they need to learn.", "Rien à apprendre.")}</span>
            </span>
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-[17px] leading-relaxed text-ink-2">
            {L(
              "A simple, visual space to present your content, get feedback and collect approvals, across all major social platforms.",
              "Un espace simple et visuel pour présenter vos contenus, recueillir les retours et obtenir les validations, sur tous les grands réseaux sociaux.",
            )}
          </p>
          <p className="mt-3 text-sm text-slate">
            {L(
              "This is the real approval room your clients open. Switch platforms, tap a post, approve or ask for changes.",
              "Voici le vrai espace client que vos clients ouvrent. Changez de réseau, touchez une publication, validez ou demandez des modifications.",
            )}
          </p>
        </div>

        <div
          data-reveal="up"
          className="relative mt-10 rounded-[28px] bg-coral-soft p-2 sm:p-6 lg:p-10"
        >
          {/* Browser window around the real room */}
          <div className="overflow-hidden rounded-[22px] border border-mist bg-white shadow-[var(--shadow-floating)]">
            <div className="flex h-11 items-center gap-3 border-b border-[#F0EFEB] bg-[#FCFCFB] px-4">
              <span className="mx-auto inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-canvas px-3 font-mono text-[12px] text-ink-2">
                <Lock className="h-3 w-3 shrink-0" />
                <span className="truncate">twino.ma/c/atelier-nacre</span>
              </span>
            </div>
            <div className="h-[820px] lg:h-[900px]">
              <ApprovalRoom
                embedded
                platformHint={hint}
                company={company(locale)}
                posts={posts}
                highlights={[]}
                snapshot={null}
                onLogout={() => {
                  scrollToId("pricing");
                }}
                onDecide={async (post, status, comment) => {
                  setPosts((all) =>
                    all.map((p) =>
                      p.id === post.id
                        ? {
                            ...p,
                            status,
                            client_comment: comment.trim() || null,
                            decided_at: new Date().toISOString(),
                          }
                        : p,
                    ),
                  );
                }}
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
