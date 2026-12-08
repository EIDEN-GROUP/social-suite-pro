import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/twino/legal";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/refund")({
  head: () => marketingHead("en", "/refund"),
  component: () => <LegalPage kind="refund" />,
});
