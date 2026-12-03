import { createFileRoute, redirect } from "@tanstack/react-router";
import { PrivacyPage } from "@/components/twino/legal-privacy";
import { marketingHead } from "@/lib/seo";
import { readLangCookie } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  // Visitors who chose French get the French page.
  beforeLoad: () => {
    if (readLangCookie() === "fr") throw redirect({ to: "/fr/privacy", hash: true });
  },
  head: () => marketingHead("en", "/privacy"),
  component: Privacy,
});

function Privacy() {
  return <PrivacyPage />;
}
