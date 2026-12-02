import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import faviconUrl from "@/assets/twino/app-icon.svg?url";
import touchIconUrl from "@/assets/twino/apple-touch-icon.png";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";

/* Art is optional: drop lost.webp / broken.webp into src/assets/twino/art and it shows up. */
const ART = import.meta.glob<string>("../assets/twino/art/{lost,broken}.webp", {
  eager: true,
  import: "default",
});
const art = (name: string) => ART[`../assets/twino/art/${name}.webp`];

function StatusPage({
  code,
  tone,
  title,
  body,
  image,
  actions,
}: {
  code: string;
  tone: string;
  title: string;
  body: string;
  image?: string;
  actions: ReactNode;
}) {
  return (
    <main className="twino grid min-h-screen place-items-center bg-white px-4 py-10 text-ink">
      <div
        className="relative grid w-full max-w-[1080px] overflow-hidden rounded-[32px] md:grid-cols-[1.05fr_1fr]"
        style={{ background: tone }}
      >
        <div className="relative z-10 flex flex-col justify-center p-7 sm:p-12">
          <a href="/" className="font-heading text-[22px] font-bold tracking-[-0.03em] text-ink">
            twino
          </a>
          <p className="mt-10 font-display text-[5.5rem] leading-none tracking-[-0.05em] text-ink/90 sm:text-[7.5rem]">
            {code}
          </p>
          <h1 className="mt-4 font-display text-[2rem] leading-[1.08] tracking-[-0.03em] sm:text-[2.5rem]">
            {title}
          </h1>
          <p className="mt-3 max-w-[420px] text-[16px] leading-relaxed text-ink-2">{body}</p>
          <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
        </div>
        <div className="relative min-h-[240px] md:min-h-[520px]">
          {image ? (
            <img
              src={image}
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full object-contain p-6 sm:p-10"
            />
          ) : (
            <div aria-hidden className="absolute inset-6 grid place-items-center sm:inset-10">
              <span className="tw-hatch h-full w-full rounded-[24px] opacity-40" />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

const CTA = "tw-plan-cta tw-cta-solid tw-cta-auto";
const CTA_STYLE = { ["--accent" as string]: "var(--color-coral-strong)" };
const GHOST =
  "inline-flex h-14 items-center rounded-full bg-white/70 px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-white";

function Knob() {
  return (
    <span className="tw-plan-knob">
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}

function NotFoundComponent() {
  return (
    <StatusPage
      code="404"
      tone="#FFF0EB"
      title="This page took another route."
      body="The link may be old, or the page was moved. Your clients, posts and review links are safe."
      image={art("lost")}
      actions={
        <>
          <Link to="/" className={CTA} style={CTA_STYLE}>
            <span>Back to Twino</span>
            <Knob />
          </Link>
          <a href="/admin" className={GHOST}>
            Open my studio
          </a>
        </>
      }
    />
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error instanceof Error ? error : new Error(String(error)), {
      boundary: "tanstack_root_error_component",
    });
  }, [error]);

  return (
    <StatusPage
      code="Oops"
      tone="#FFF0C4"
      title="This page didn't load."
      body="Something went wrong on our side. Try again in a moment, or head back home."
      image={art("broken")}
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              void router.invalidate();
              reset();
            }}
            className={CTA}
            style={CTA_STYLE}
          >
            <span>Try again</span>
            <Knob />
          </button>
          <a href="/" className={GHOST}>
            Go home
          </a>
        </>
      }
    />
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Twino - Social media approval studio" },
      {
        name: "description",
        content:
          "Present social campaigns exactly as they will appear and get them approved from one link.",
      },
      { property: "og:title", content: "Twino - Social media approval studio" },
      {
        property: "og:description",
        content:
          "Present social campaigns exactly as they will appear and get them approved from one link.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/svg+xml", href: faviconUrl },
      { rel: "apple-touch-icon", href: touchIconUrl },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Bebas+Neue&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=Inter:wght@300;400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Google Tag Manager container (Google Analytics is configured inside it).
const GTM_ID = "GTM-WBFXGJ49";
const GTM_SNIPPET = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');
window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: GTM_SNIPPET }} />
        <HeadContent />
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}
