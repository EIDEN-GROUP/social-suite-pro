import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/twino/legal";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => marketingHead("en", "/privacy"),
  component: () => <LegalPage kind="privacy" />,
});
