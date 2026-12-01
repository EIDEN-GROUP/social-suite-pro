import type { Company } from "@/lib/types";
import type { DashboardRow } from "@/components/admin/StudioDashboard";
import { imgUrl, type Shot } from "./shared";

/** Demo studio data for the homepage: four clients and a year of posts. Never saved anywhere. */
const pic = (s: Shot) => imgUrl(`${s}-sq`) ?? null;
export const DEMO_COMPANIES = [
  { id: "c1", slug: "maison-atlas", name: "Maison Atlas", profile_pic_url: pic("atlas-tea") },
  { id: "c2", slug: "atelier-nacre", name: "Atelier Nacre", profile_pic_url: pic("atelier-portrait") },
  { id: "c3", slug: "riad-zitoun", name: "Riad Zitoun", profile_pic_url: pic("riad-pool") },
  { id: "c4", slug: "surf-taghazout", name: "Surf Taghazout", profile_pic_url: pic("surf-wave") },
] as unknown as Company[];

const SHOTS: Shot[] = ["atlas-table", "atelier-window", "riad-pool", "atlas-tea", "surf-rider", "riad-arch", "surf-town", "atelier-rail", "surf-wave", "riad-tree"];
const PLATS = ["instagram", "instagram", "facebook", "tiktok", "linkedin", "instagram", "tiktok", "twitter"] as const;
const CAPS = ["Winter collection drop", "Behind the scenes in the studio", "New frames, same craft", "Customer story: Salma", "Weekend market recap", "Five ways to style round frames", "Holiday gift guide", "Workshop tour reel"];

export function demoRows(): DashboardRow[] {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const now = Date.now();
  const D = 86_400_000;
  return Array.from({ length: 120 }, (_, i) => {
    const created = now - Math.floor(rnd() * 320) * D - Math.floor(rnd() * 9) * 3_600_000;
    const r = rnd();
    const status =
      created > now - 6 * D
        ? r < 0.6 ? "pending" : "approved"
        : r < 0.1 ? "pending" : r < 0.22 ? "rejected" : r < 0.5 ? "approved" : "posted";
    const decided = status === "pending" ? null : new Date(Math.min(now, created + (1 + Math.floor(rnd() * 3)) * D)).toISOString();
    const posted = status === "posted" && decided ? new Date(Math.min(now, Date.parse(decided) + D)).toISOString() : null;
    return {
      id: `d${i}`,
      company_id: DEMO_COMPANIES[i % 4]!.id,
      platform: PLATS[i % PLATS.length]!,
      post_type: ["post", "reel", "carousel", "story"][i % 4]!,
      status,
      caption: CAPS[i % CAPS.length]!,
      media_url: imgUrl(`${SHOTS[i % SHOTS.length]}-sq`) ?? null,
      media_type: "image",
      created_at: new Date(created).toISOString(),
      decided_at: decided,
      posted_at: posted,
    } as DashboardRow;
  });
}
