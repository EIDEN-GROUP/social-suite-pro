import type { Plan } from "@/lib/workspace";

/** What each plan gives, in the order the pricing page lists it. */
export function planFeatures(p: Plan): string[] {
  const rooms = `${p.rooms} client room${p.rooms === 1 ? "" : "s"}`;
  const team =
    p.members == null ? "Unlimited team" : `${p.members} team seat${p.members === 1 ? "" : "s"}`;
  const out = [rooms, team];
  if (p.review_posts_month != null) out.push(`${p.review_posts_month} posts in review a month`);
  out.push(p.publishing ? "Approve, schedule and publish" : "Approval room only");
  if (p.analytics) out.push("Analytics");
  if (p.two_step) out.push("Two-step approval: team, then client");
  if (p.client_report) out.push("Monthly client report");
  if (p.white_label) out.push("Your logo on review links");
  if (p.badge) out.push("“Reviewed with Twino” on links");
  if (p.extra_rooms_allowed) out.push("Add rooms any time");
  return out;
}

/** Badge colours for a workspace's billing status. */
export const STATUS_TONE: Record<string, string> = {
  trialing: "bg-ink text-white",
  active: "bg-success-soft text-success-ink",
  past_due: "bg-pending-soft text-pending-ink",
  locked: "bg-danger-soft text-danger-ink",
  canceled: "bg-canvas text-slate",
};
