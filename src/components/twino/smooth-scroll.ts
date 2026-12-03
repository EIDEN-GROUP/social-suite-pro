import { useEffect } from "react";
import Lenis from "lenis";

/** Height of the sticky navbar plus breathing room, so anchors don't land under it. */
const NAV_OFFSET = -96;
let lenis: Lenis | null = null;

/** Scroll to a section by id: smooth with Lenis, plain jump if motion is reduced. */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: NAV_OFFSET });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + NAV_OFFSET });
}

/**
 * Smooth, eased wheel scrolling for the marketing pages (not the studio app,
 * whose panels and modals scroll on their own). Touch keeps the phone's native
 * scrolling. Same-page anchor links glide to their section.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 1, allowNestedScroll: true });
    lenis = l;
    let raf = requestAnimationFrame(function loop(t) {
      l.raf(t);
      raf = requestAnimationFrame(loop);
    });

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, window.location.href);
      if (url.pathname !== window.location.pathname || !url.hash || url.hash === "#") return;
      const id = decodeURIComponent(url.hash.slice(1));
      if (id === "main" || !document.getElementById(id)) return; // keep the skip link native
      e.preventDefault();
      l.scrollTo(id === "top" ? 0 : `#${CSS.escape(id)}`, { offset: NAV_OFFSET });
      history.replaceState(null, "", url.hash);
    };
    document.addEventListener("click", onClick);

    // Arriving with a hash (e.g. /#pricing from another page): glide once the page has laid out.
    const hash = window.location.hash.slice(1);
    const t = hash
      ? window.setTimeout(() => {
          const el = document.getElementById(decodeURIComponent(hash));
          if (el) l.scrollTo(el, { offset: NAV_OFFSET });
        }, 300)
      : 0;

    return () => {
      window.clearTimeout(t);
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(raf);
      l.destroy();
      if (lenis === l) lenis = null;
    };
  }, []);
}
