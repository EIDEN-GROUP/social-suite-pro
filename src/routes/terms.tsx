import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/twino/legal";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => marketingHead("en", "/terms"),
  component: () => <LegalPage kind="terms" />,
});
