import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPage } from "@/components/twino/legal-privacy";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/privacy")({
  head: () => marketingHead("fr", "/privacy"),
  component: PrivacyFr,
});

function PrivacyFr() {
  return <PrivacyPage />;
}
