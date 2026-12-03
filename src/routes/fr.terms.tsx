import { createFileRoute } from "@tanstack/react-router";
import { TermsPage } from "@/components/twino/legal-terms";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/terms")({
  head: () => marketingHead("fr", "/terms"),
  component: TermsFr,
});

function TermsFr() {
  return <TermsPage />;
}
