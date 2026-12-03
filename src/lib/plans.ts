import type { Plan } from "@/lib/workspace";
import type { Locale } from "@/lib/i18n";

/** What each plan gives, in the order the pricing page lists it. */
export function planFeatures(p: Plan, locale: Locale = "en"): string[] {
  if (locale === "fr") {
    const rooms = `${p.rooms} ${p.rooms === 1 ? "espace client" : "espaces clients"}`;
    const team =
      p.members == null
        ? "Équipe illimitée"
        : `${p.members} ${p.members === 1 ? "membre d’équipe" : "membres d’équipe"}`;
    const out = [rooms, team];
    if (p.review_posts_month != null)
      out.push(`${p.review_posts_month} publications en validation par mois`);
    out.push(
      p.publishing ? "Validation, programmation et publication" : "Espace de validation seul",
    );
    if (p.analytics) out.push("Statistiques");
    if (p.two_step) out.push("Validation en deux étapes : équipe, puis client");
    if (p.client_report) out.push("Rapport client mensuel");
    if (p.white_label) out.push("Votre logo sur les liens de validation");
    if (p.badge) out.push("« Validé avec Twino » sur les liens");
    if (p.extra_rooms_allowed) out.push("Espaces supplémentaires à tout moment");
    return out;
  }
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
