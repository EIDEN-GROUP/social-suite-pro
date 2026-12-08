import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/twino/legal";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/terms")({
  head: () => marketingHead("fr", "/terms"),
  component: () => <LegalPage kind="terms" />,
});
