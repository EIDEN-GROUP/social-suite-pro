import { createFileRoute } from "@tanstack/react-router";
import { TwinoMarketingPage } from "@/components/twino/marketing-page";
import { getPublicPricing } from "@/lib/pricing.functions";

export const Route = createFileRoute("/")({
  // A pricing outage must never take the homepage down.
  loader: () => getPublicPricing().catch(() => null),
  head: () => ({
    meta: [
      { title: "Twino — The work is ready. Get it approved." },
      {
        name: "description",
        content:
          "Stage your client's feed, preview it as it will appear, and get approval from one link. No client account.",
      },
      { property: "og:title", content: "Twino — The work is ready. Get it approved." },
      {
        property: "og:description",
        content:
          "Stage your client's feed, preview it as it will appear, and get approval from one link. No client account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return <TwinoMarketingPage pricing={Route.useLoaderData()} />;
}
