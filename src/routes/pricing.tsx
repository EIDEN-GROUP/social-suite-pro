import { createFileRoute, redirect } from "@tanstack/react-router";
import { getPublicPricing } from "@/lib/pricing.functions";
import { PricingPage } from "@/components/twino/pricing-page";
import { marketingHead } from "@/lib/seo";
import { readLangCookie } from "@/lib/i18n";

export const Route = createFileRoute("/pricing")({
  loader: () => getPublicPricing(),
  // Visitors who chose French get the French page.
  beforeLoad: () => {
    if (readLangCookie() === "fr") throw redirect({ to: "/fr/pricing", hash: true });
  },
  head: () => marketingHead("en", "/pricing"),
  component: Pricing,
});

function Pricing() {
  return <PricingPage data={Route.useLoaderData()} />;
}
