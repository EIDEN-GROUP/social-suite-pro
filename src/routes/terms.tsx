import { createFileRoute, redirect } from "@tanstack/react-router";
import { TermsPage } from "@/components/twino/legal-terms";
import { marketingHead } from "@/lib/seo";
import { readLangCookie } from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  // Visitors who chose French get the French page.
  beforeLoad: () => {
    if (readLangCookie() === "fr") throw redirect({ to: "/fr/terms", hash: true });
  },
  head: () => marketingHead("en", "/terms"),
  component: Terms,
});

function Terms() {
  return <TermsPage />;
}
