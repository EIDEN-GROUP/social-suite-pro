import { createFileRoute } from "@tanstack/react-router";
import { getPublicPricing } from "@/lib/pricing.functions";
import { PricingPage } from "@/components/twino/pricing-page";
import { marketingHead } from "@/lib/seo";

export const Route = createFileRoute("/fr/pricing")({
  loader: () => getPublicPricing(),
  head: () => marketingHead("fr", "/pricing"),
  component: PricingFr,
});

function PricingFr() {
  return <PricingPage data={Route.useLoaderData()} />;
}
