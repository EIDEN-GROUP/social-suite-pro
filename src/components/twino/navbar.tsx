import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Layers,
  LayoutGrid,
  Link2,
  Menu,
  MessageSquare,
  Monitor,
  Sparkle,
  User,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TwinoLogo } from "./logo";
import { ArtSlot } from "./art";
import { GhostCta, SplitCta } from "./split-cta";

type Item = {
  href: string;
  label: string;
  sub: string;
  icon: typeof Layers;
  art: string;
  tint: string;
};

const PRODUCT: Item[] = [
  {
    href: "/#product",
    label: "Review workspace",
    sub: "Every platform and format, in one window",
    icon: LayoutGrid,
    art: "card-preview",
    tint: "bg-coral-soft text-coral-text",
  },
  {
    href: "/#features",
    label: "Feedback on the post",
    sub: "Comments pinned to the exact spot",
    icon: MessageSquare,
    art: "card-feedback",
    tint: "bg-[#EAF0FC] text-[#2349A3]",
  },
  {
    href: "/#features",
    label: "One-tap approval",
    sub: "Approve or ask for changes in a tap",
    icon: Workflow,
    art: "card-approval",
    tint: "bg-success-soft text-success-ink",
  },
  {
    href: "/#share",
    label: "Share links",
    sub: "One private link per client, no accounts",
    icon: Link2,
    art: "card-share",
    tint: "bg-pending-soft text-pending-ink",
  },
];

const AUDIENCE = [
  {
    label: "Creative agencies",
    icon: Users,
    art: "menu-agencies",
    line: "Every client in its own review room",
  },
  {
    label: "Social teams",
    icon: Layers,
    art: "menu-teams",
    line: "One sign-off across all your accounts",
  },
  {
    label: "Freelancers",
    icon: Monitor,
    art: "menu-freelancers",
    line: "Send one link, get a clear yes",
  },
  {
    label: "Clients",
    icon: User,
    art: "menu-clients",
    line: "Approve from your phone, no account",
  },
];

type MenuId = "product" | "agencies" | null;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuId>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number; on: boolean }>({
    x: 0,
    w: 0,
    on: false,
  });
  const closeTimer = useRef<number>(0);

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? window.scrollY / max : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
        setOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const movePill = (el: HTMLElement) => {
    const host = navRef.current;
    if (!host) return;
    const a = el.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    setPill({ x: a.left - h.left, w: a.width, on: true });
  };

  // Keep the pill under the open menu's trigger.
  useLayoutEffect(() => {
    if (!menu) return;
    const t = navRef.current?.querySelector<HTMLElement>(`[data-menu="${menu}"]`);
    if (t) movePill(t);
  }, [menu]);

  const openMenu = (m: MenuId) => {
    window.clearTimeout(closeTimer.current);
    setMenu(m);
  };
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 140);
  };

  const trigger =
    "relative z-10 inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-[15px] text-ink transition-colors duration-150";

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6">
      <div
        ref={barRef}
        onMouseLeave={scheduleClose}
        className={cn(
          "relative mx-auto w-full max-w-[1440px] rounded-b-[22px] border border-t-0 border-mist bg-white/95 backdrop-blur-md transition-[box-shadow] duration-300",
          scrolled || menu ? "shadow-[0_14px_40px_-22px_rgba(34,34,34,0.35)]" : "shadow-none",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-4 pl-4 pr-2 transition-[height] duration-300 ease-[cubic-bezier(.16,1,.3,1)] sm:pl-6",
            scrolled ? "h-[58px]" : "h-[68px]",
          )}
        >
          <div className="flex items-center gap-6 lg:gap-10">
            <a
              href="/#top"
              className="group inline-flex h-10 items-center text-[24px]"
              aria-label="Twino, back to top"
            >
              <span className="transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-[1.04]">
                <TwinoLogo />
              </span>
            </a>

            <nav
              ref={navRef}
              aria-label="Main"
              className="relative hidden items-center lg:flex"
              onMouseLeave={() => !menu && setPill((p) => ({ ...p, on: false }))}
            >
              {/* sliding hover pill */}
              <span
                aria-hidden
                className="absolute top-1/2 h-10 -translate-y-1/2 rounded-full bg-canvas transition-[left,width,opacity] duration-300 ease-[cubic-bezier(.16,1,.3,1)]"
                style={{ left: pill.x, width: pill.w, opacity: pill.on ? 1 : 0 }}
              />
              <button
                type="button"
                data-menu="product"
                aria-expanded={menu === "product"}
                aria-controls="menu-product"
                onMouseEnter={(e) => {
                  movePill(e.currentTarget);
                  openMenu("product");
                }}
                onFocus={(e) => movePill(e.currentTarget)}
                onClick={() => setMenu((m) => (m === "product" ? null : "product"))}
                className={trigger}
              >
                Product
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-300",
                    menu === "product" && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
              <a
                href="/#how"
                onMouseEnter={(e) => {
                  movePill(e.currentTarget);
                  setMenu(null);
                }}
                onFocus={(e) => movePill(e.currentTarget)}
                className={trigger}
              >
                How it works
              </a>
              <a
                href="/#pricing"
                onMouseEnter={(e) => {
                  movePill(e.currentTarget);
                  setMenu(null);
                }}
                onFocus={(e) => movePill(e.currentTarget)}
                className={trigger}
              >
                Pricing
              </a>
              <a
                href="/#platforms"
                onMouseEnter={(e) => {
                  movePill(e.currentTarget);
                  setMenu(null);
                }}
                onFocus={(e) => movePill(e.currentTarget)}
                className={trigger}
              >
                Platforms
              </a>
              <button
                type="button"
                data-menu="agencies"
                aria-expanded={menu === "agencies"}
                aria-controls="menu-agencies"
                onMouseEnter={(e) => {
                  movePill(e.currentTarget);
                  openMenu("agencies");
                }}
                onFocus={(e) => movePill(e.currentTarget)}
                onClick={() => setMenu((m) => (m === "agencies" ? null : "agencies"))}
                className={trigger}
              >
                For agencies
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-300",
                    menu === "agencies" && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <GhostCta href="/auth" size="sm" className="hidden md:inline-flex">
              Log in
            </GhostCta>
            <SplitCta
              href="/auth?mode=signup"
              tone="ink"
              size="sm"
              className="hidden sm:inline-flex"
            >
              Start free
            </SplitCta>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-canvas lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Product mega-menu */}
        {menu === "product" && (
          <div
            id="menu-product"
            onMouseEnter={() => openMenu("product")}
            className="tw-menu absolute left-1/2 top-full z-10 mt-2 hidden w-[620px] -translate-x-1/2 rounded-[24px] border border-mist bg-white p-3 shadow-[var(--shadow-floating)] lg:block"
          >
            <p className="px-3 pb-2 pt-1.5 text-[14px] font-medium text-slate">
              Everything a sign-off needs
            </p>
            <ul className="grid grid-cols-2 gap-1.5">
              {PRODUCT.map((it, k) => (
                <li key={it.label} className="tw-stagger" style={{ ["--i" as string]: k }}>
                  <a
                    href={it.href}
                    onClick={() => setMenu(null)}
                    className="group flex items-center gap-3 rounded-[18px] p-2 pr-3 transition-colors hover:bg-canvas"
                  >
                    <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[#EDE2D6] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                      <ArtSlot
                        name={it.art}
                        alt=""
                        fallback={<it.icon className="h-6 w-6 text-ink-2" strokeWidth={1.75} />}
                      />
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[15px] font-semibold text-ink">{it.label}</span>
                      <span className="mt-1 block text-[13px] text-slate">{it.sub}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Agencies menu */}
        {menu === "agencies" && (
          <div
            id="menu-agencies"
            onMouseEnter={() => openMenu("agencies")}
            className="tw-menu absolute left-1/2 top-full z-10 mt-2 hidden w-[560px] -translate-x-1/2 rounded-[24px] border border-mist bg-white p-3 shadow-[var(--shadow-floating)] lg:block"
          >
            <p className="px-3 pb-2 pt-1.5 text-[14px] font-medium text-slate">
              Made for the people who make the work
            </p>
            <ul className="grid grid-cols-2 gap-1.5">
              {AUDIENCE.map((a, k) => (
                <li key={a.label} className="tw-stagger" style={{ ["--i" as string]: k }}>
                  <a
                    href="/#features"
                    onClick={() => setMenu(null)}
                    className="group flex items-center gap-3 rounded-[18px] p-2 pr-3 transition-colors hover:bg-canvas"
                  >
                    <span className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[#FBF7F3] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105">
                      <ArtSlot
                        name={a.art}
                        alt=""
                        fallback={<a.icon className="h-6 w-6 text-ink-2" strokeWidth={1.75} />}
                      />
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[15px] font-semibold text-ink">{a.label}</span>
                      <span className="mt-1 block text-[13px] text-slate">{a.line}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* reading progress */}
        <span
          aria-hidden
          className="absolute bottom-0 left-5 right-5 h-[2px] origin-left rounded-full bg-coral transition-opacity duration-300"
          style={{ transform: `scaleX(${progress})`, opacity: scrolled ? 1 : 0 }}
        />
      </div>

      {/* Phone menu */}
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          data-lenis-prevent
          className="tw-menu fixed inset-x-3 top-[76px] z-40 max-h-[calc(100dvh-90px)] overflow-y-auto rounded-[24px] border border-mist bg-white p-4 shadow-[var(--shadow-floating)] lg:hidden"
        >
          <ul>
            {[
              ...PRODUCT.map((p) => ({ href: p.href, label: p.label, icon: p.icon })),
              { href: "/#how", label: "How it works", icon: Workflow },
              { href: "/#platforms", label: "Platforms", icon: Layers },
              { href: "/pricing", label: "Pricing", icon: Sparkle },
              { href: "/#features", label: "For agencies", icon: Users },
            ].map((l, k) => (
              <li key={l.label} className="tw-stagger" style={{ ["--i" as string]: k }}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex h-14 items-center gap-3 border-b border-mist text-[19px] font-semibold tracking-[-0.01em] text-ink"
                >
                  <l.icon className="h-5 w-5 text-coral-text" strokeWidth={1.75} />
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-2">
            <SplitCta
              href="/auth?mode=signup"
              tone="ink"
              onClick={() => setOpen(false)}
              className="w-full"
            >
              Start free
            </SplitCta>
            <GhostCta href="/auth" className="w-full">
              Log in
            </GhostCta>
          </div>
        </nav>
      )}
    </header>
  );
}
