import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/twino/legal";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/refund")({
  head: () => marketingHead("fr", "/refund"),
  component: () => <LegalPage kind="refund" />,
});
