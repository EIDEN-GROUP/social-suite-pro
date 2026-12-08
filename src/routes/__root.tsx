import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import faviconUrl from "@/assets/twino/app-icon.svg?url";
import touchIconUrl from "@/assets/twino/apple-touch-icon.png";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { LocaleProvider, localeFor, sitePath } from "@/lib/i18n";
import { OG_IMAGE, jsonLdScripts, organizationSchema, webSiteSchema } from "@/lib/schema";

/* Art is optional: drop lost.webp / broken.webp into src/assets/twino/art and it shows up. */
const ART = import.meta.glob<string>("../assets/twino/art/{lost,broken}.webp", {
  eager: true,
  import: "default",
});
const art = (name: string) => ART[`../assets/twino/art/${name}.webp`];

/**
 * The 404 and error screens can render outside RootComponent's LocaleProvider,
 * so they read the language from the address (and the saved choice) themselves.
 */
function useStatusLocale() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const locale = localeFor(pathname);
  const L = <T,>(en: T, fr: T): T => (locale === "fr" ? fr : en);
  return { locale, L };
}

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
  const { locale } = useStatusLocale();
  return (
    <main className="twino grid min-h-screen place-items-center bg-white px-4 py-10 text-ink">
      <div
        className="relative grid w-full max-w-[1080px] overflow-hidden rounded-[32px] md:grid-cols-[1.05fr_1fr]"
        style={{ background: tone }}
      >
        <div className="relative z-10 flex flex-col justify-center p-7 sm:p-12">
          <a
            href={sitePath(locale, "/")}
            className="font-heading text-[22px] font-bold tracking-[-0.03em] text-ink"
          >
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
  const { locale, L } = useStatusLocale();
  return (
    <StatusPage
      code="404"
      tone="#FFF0EB"
      title={L("This page took another route.", "Cette page a pris un autre chemin.")}
      body={L(
        "The link may be old, or the page was moved. Your clients, posts and review links are safe.",
        "Le lien est peut-être ancien, ou la page a été déplacée. Vos clients, publications et liens de validation sont en sécurité.",
      )}
      image={art("lost")}
      actions={
        <>
          <Link to={sitePath(locale, "/") as "/"} className={CTA} style={CTA_STYLE}>
            <span>{L("Back to Twino", "Retour à Twino")}</span>
            <Knob />
          </Link>
          <a href="/admin" className={GHOST}>
            {L("Open my studio", "Ouvrir mon studio")}
          </a>
        </>
      }
    />
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const { locale, L } = useStatusLocale();
  useEffect(() => {
    reportLovableError(error instanceof Error ? error : new Error(String(error)), {
      boundary: "tanstack_root_error_component",
    });
  }, [error]);

  return (
    <StatusPage
      code={L("Oops", "Oups")}
      tone="#FFF0C4"
      title={L("This page didn't load.", "Cette page ne s’est pas chargée.")}
      body={L(
        "Something went wrong on our side. Try again in a moment, or head back home.",
        "Un problème est survenu de notre côté. Réessayez dans un instant ou revenez à l’accueil.",
      )}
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
            <span>{L("Try again", "Réessayer")}</span>
            <Knob />
          </button>
          <a href={sitePath(locale, "/")} className={GHOST}>
            {L("Go home", "Retour à l’accueil")}
          </a>
        </>
      }
    />
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: ({ location }) => ({ locale: localeFor(location.pathname) }),
  head: ({ match }) => {
    const fr = match.context.locale === "fr";
    const title = fr
      ? "Twino - Le studio de validation pour les réseaux sociaux"
      : "Twino - Social media approval studio";
    const desc = fr
      ? "Montrez vos campagnes telles qu’elles seront publiées et faites-les valider depuis un seul lien."
      : "Present social campaigns exactly as they will appear and get them approved from one link.";
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title },
        { name: "description", content: desc },
        {
          name: "robots",
          content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
        },
        { name: "author", content: "EIDEN GROUP" },
        { name: "application-name", content: "Twino" },
        { name: "apple-mobile-web-app-title", content: "Twino" },
        { name: "format-detection", content: "telephone=no" },
        { name: "theme-color", content: "#FBFAF8" },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Twino" },
        { property: "og:image", content: OG_IMAGE },
        { property: "og:image:alt", content: "Twino, the social media approval studio" },
        { property: "og:locale", content: fr ? "fr_FR" : "en_GB" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: OG_IMAGE },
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
      scripts: jsonLdScripts(organizationSchema(), webSiteSchema(match.context.locale)),
    };
  },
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
  const { locale } = Route.useRouteContext();
  return (
    <html lang={locale}>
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
  const { queryClient, locale } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider locale={locale}>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <Toaster />
      </LocaleProvider>
    </QueryClientProvider>
  );
}
