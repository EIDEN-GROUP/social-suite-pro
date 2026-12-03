import { Navbar } from "./navbar";
import { Hero } from "./hero";
import { Problem } from "./problem";
import { Workspace } from "./workspace";
import { How } from "./how";
import { Mobile } from "./mobile";
import { Features } from "./features";
import { Platforms } from "./platforms";
import { FinalCta } from "./cta";
import { Pricing } from "./pricing";
import type { PublicPricing } from "@/lib/pricing.functions";
import { Footer } from "./footer";
import { Faq } from "./faq";
import { useReveals } from "./shared";
import { useSmoothScroll } from "./smooth-scroll";
import { FrenchOffer } from "./lang-switch";

/**
 * Story order: the problem, how Twino solves it, the product itself, the client's
 * side, then detail, price, doubts answered, and the ask.
 */
export function TwinoMarketingPage({ pricing = null }: { pricing?: PublicPricing | null }) {
  useReveals();
  useSmoothScroll();
  return (
    <div id="top" className="twino min-h-screen overflow-x-clip bg-white text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-btn focus:bg-ink focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <Problem />
        <How />
        <Workspace />
        <Mobile />
        <Platforms />
        <Features />
        <Pricing pricing={pricing} />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <FrenchOffer />
    </div>
  );
}
