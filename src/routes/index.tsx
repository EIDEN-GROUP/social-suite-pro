import { createFileRoute, redirect } from "@tanstack/react-router";
import { TwinoMarketingPage } from "@/components/twino/marketing-page";
import { getPublicPricing } from "@/lib/pricing.functions";
import { marketingHead } from "@/lib/seo";
import { readLangCookie } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  // A pricing outage must never take the homepage down.
  loader: () => getPublicPricing().catch(() => null),
  // Visitors who chose French get the French page.
  beforeLoad: () => {
    if (readLangCookie() === "fr") throw redirect({ to: "/fr", hash: true });
  },
  head: () => marketingHead("en", "/"),
  component: Home,
});

function Home() {
  return <TwinoMarketingPage pricing={Route.useLoaderData()} />;
}
