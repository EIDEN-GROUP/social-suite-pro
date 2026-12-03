import { createFileRoute } from "@tanstack/react-router";
import { TwinoMarketingPage } from "@/components/twino/marketing-page";
import { getPublicPricing } from "@/lib/pricing.functions";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/")({
  // A pricing outage must never take the homepage down.
  loader: () => getPublicPricing().catch(() => null),
  head: () => marketingHead("fr", "/"),
  component: HomeFr,
});

function HomeFr() {
  return <TwinoMarketingPage pricing={Route.useLoaderData()} />;
}
