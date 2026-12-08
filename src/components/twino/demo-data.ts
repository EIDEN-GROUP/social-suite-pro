import type { Company } from "@/lib/types";
import type { DashboardRow } from "@/components/admin/StudioDashboard";
import { imgUrl, type Shot } from "./shared";
import type { Locale } from "@/lib/i18n";

/** Demo studio data for the homepage: four clients and a year of posts. Never saved anywhere. */
const pic = (s: Shot) => imgUrl(`${s}-sq`) ?? null;
export const DEMO_COMPANIES = [
  { id: "c1", slug: "maison-ambre", name: "Maison Ambre", profile_pic_url: pic("atlas-tea") },
  {
    id: "c2",
    slug: "atelier-nacre",
    name: "Atelier Nacre",
    profile_pic_url: pic("atelier-portrait"),
  },
  { id: "c3", slug: "studio-safran", name: "Studio Safran", profile_pic_url: pic("riad-pool") },
  { id: "c4", slug: "noor-eyewear", name: "Noor Eyewear", profile_pic_url: pic("surf-wave") },
] as unknown as Company[];

const SHOTS: Shot[] = [
  "atlas-table",
  "atelier-window",
  "riad-pool",
  "atlas-tea",
  "surf-rider",
  "riad-arch",
  "surf-town",
  "atelier-rail",
  "surf-wave",
  "riad-tree",
];
const PLATS = [
  "instagram",
  "instagram",
  "facebook",
  "tiktok",
  "linkedin",
  "instagram",
  "tiktok",
  "twitter",
] as const;
const CAPS = [
  "Winter collection drop",
  "Behind the scenes in the studio",
  "New frames, same craft",
  "Customer story: Salma",
  "Weekend market recap",
  "Five ways to style round frames",
  "Holiday gift guide",
  "Workshop tour reel",
];
/** Same captions for the French site, line for line with CAPS. */
const CAPS_FR = [
  "Lancement de la collection d’hiver",
  "Dans les coulisses de l’atelier",
  "Nouvelles montures, même savoir-faire",
  "Histoire de cliente : Salma",
  "Retour sur le marché du week-end",
  "Cinq façons de porter les montures rondes",
  "Guide cadeaux des fêtes",
  "Reel : visite de l’atelier",
];
/** Demo captions in the page's language. */
export const demoCaptions = (locale: Locale = "en") => (locale === "fr" ? CAPS_FR : CAPS);

/** A year of demo posts; captions follow `locale` (English when omitted). */
export function demoRows(locale: Locale = "en"): DashboardRow[] {
  return busyNow(baseRows(locale));
}

function baseRows(locale: Locale): DashboardRow[] {
  const caps = demoCaptions(locale);
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const now = Date.now();
  const D = 86_400_000;
  return Array.from({ length: 120 }, (_, i) => {
    const created = now - Math.floor(rnd() * 320) * D - Math.floor(rnd() * 9) * 3_600_000;
    const r = rnd();
    const status =
      created > now - 6 * D
        ? r < 0.6
          ? "pending"
          : "approved"
        : r < 0.1
          ? "pending"
          : r < 0.22
            ? "rejected"
            : r < 0.5
              ? "approved"
              : "posted";
    const decided =
      status === "pending"
        ? null
        : new Date(Math.min(now, created + (1 + Math.floor(rnd() * 3)) * D)).toISOString();
    // Keep some posts live this month so the demo never shows an empty month.
    const posted =
      status === "posted" && decided
        ? new Date(
            i % 2 === 0 ? now - (i % 9) * 3_600_000 * 20 : Math.min(now, Date.parse(decided) + D),
          ).toISOString()
        : null;
    return {
      id: `d${i}`,
      company_id: DEMO_COMPANIES[i % 4]!.id,
      platform: PLATS[i % PLATS.length]!,
      post_type: ["post", "reel", "carousel", "story"][i % 4]!,
      status,
      caption: caps[i % caps.length]!,
      media_url: imgUrl(`${SHOTS[i % SHOTS.length]}-sq`) ?? null,
      media_type: "image",
      created_at: new Date(created).toISOString(),
      decided_at: decided,
      posted_at: posted,
    } as DashboardRow;
  });
}

/**
 * Make the numbers read like a healthy studio, whatever today's date:
 * 14 posted this month (12 last month), 12 approved this week (10 the week before).
 */
function busyNow(rows: DashboardRow[]): DashboardRow[] {
  const now = Date.now();
  const H = 3_600_000;
  const D = 24 * H;
  const d = new Date();
  const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const prevStart = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime();
  const span = Math.max(H, now - monthStart);
  const iso = (t: number) => new Date(t).toISOString();
  return rows.map((r, i) => {
    if (i < 14) {
      const at = monthStart + ((i + 1) / 15) * span;
      return { ...r, status: "posted", decided_at: iso(at - 40 * D), posted_at: iso(at) };
    }
    if (i < 26)
      return {
        ...r,
        status: "approved",
        decided_at: iso(now - (i - 13) * 11 * H),
        posted_at: null,
      };
    if (i < 36)
      return {
        ...r,
        status: "approved",
        decided_at: iso(now - (8 + ((i - 26) % 6)) * D),
        posted_at: null,
      };
    if (i < 48) {
      const at = prevStart + ((i - 35) / 13) * (monthStart - prevStart);
      return { ...r, status: "posted", decided_at: iso(at - 40 * D), posted_at: iso(at) };
    }
    if (r.decided_at && now - Date.parse(r.decided_at) < 15 * D)
      return { ...r, decided_at: iso(now - 20 * D) };
    if (r.posted_at && Date.parse(r.posted_at) >= prevStart)
      return { ...r, posted_at: iso(prevStart - 5 * D) };
    return r;
  });
}
