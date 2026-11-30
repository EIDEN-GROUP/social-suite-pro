import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Layers,
  LayoutGrid,
  Link2,
  Menu,
  MessageSquare,
  Monitor,
  User,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TwinoLogo } from "./logo";
import { ArtSlot } from "./art";
import { CONTACT_EMAIL } from "./cta";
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
    href: "#product",
    label: "Review workspace",
    sub: "Every platform and format, in one window",
    icon: LayoutGrid,
    art: "card-preview",
    tint: "bg-coral-soft text-coral-text",
  },
  {
    href: "#features",
    label: "Feedback on the post",
    sub: "Comments pinned to the exact spot",
    icon: MessageSquare,
    art: "card-feedback",
    tint: "bg-[#EAF0FC] text-[#2349A3]",
  },
  {
    href: "#features",
    label: "One-tap approval",
    sub: "Approve, request changes, undo",
    icon: Workflow,
    art: "card-approval",
    tint: "bg-success-soft text-success-ink",
  },
  {
    href: "#share",
    label: "Share links",
    sub: "No client accounts, no passwords",
    icon: Link2,
    art: "card-share",
    tint: "bg-pending-soft text-pending-ink",
  },
];

const AUDIENCE = [
  { label: "Creative agencies", icon: Users },
  { label: "Social teams", icon: Layers },
  { label: "Freelancers", icon: Monitor },
  { label: "Clients", icon: User },
];

type MenuId = "product" | "agencies" | null;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<MenuId>(null);
  const [preview, setPreview] = useState(0);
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
              href="#top"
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
              className="relative hidden items-center md:flex"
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
                href="#how"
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
                href="#platforms"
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
            <GhostCta
              href={`mailto:${CONTACT_EMAIL}`}
              className="hidden h-11 rounded-[12px] px-4 text-[15px] lg:inline-flex"
            >
              Contact
            </GhostCta>
            <SplitCta href="#product" tone="ink" size="sm" className="hidden sm:inline-flex">
              Try the simulator
            </SplitCta>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-canvas md:hidden"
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
            className="tw-menu absolute left-0 right-0 top-full z-10 mx-auto mt-2 hidden max-w-[880px] rounded-[24px] border border-mist bg-white p-3 shadow-[var(--shadow-floating)] md:block"
          >
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-3">
              <ul className="grid grid-cols-1 gap-1">
                {PRODUCT.map((it, k) => (
                  <li key={it.label} className="tw-stagger" style={{ ["--i" as string]: k }}>
                    <a
                      href={it.href}
                      onMouseEnter={() => setPreview(k)}
                      onFocus={() => setPreview(k)}
                      onClick={() => setMenu(null)}
                      className={cn(
                        "group flex items-center gap-4 rounded-[16px] p-3 transition-colors duration-150",
                        preview === k ? "bg-canvas" : "hover:bg-canvas",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-11 w-11 shrink-0 place-items-center rounded-[12px] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
                          it.tint,
                        )}
                      >
                        <it.icon className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-ink">{it.label}</span>
                        <span className="block text-sm text-slate">{it.sub}</span>
                      </span>
                      <span
                        aria-hidden
                        className="text-ink opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                      >
                        →
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <div className="relative overflow-hidden rounded-[18px] bg-[#EDE2D6]">
                {PRODUCT.map((it, k) => (
                  <div
                    key={it.art}
                    aria-hidden={preview !== k}
                    className={cn(
                      "absolute inset-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(.16,1,.3,1)]",
                      preview === k ? "scale-100 opacity-100" : "scale-[1.06] opacity-0",
                    )}
                  >
                    <ArtSlot name={it.art} alt="" fallback={null} />
                  </div>
                ))}
                <div className="absolute inset-x-3 bottom-3 rounded-[12px] bg-white/90 px-3 py-2 text-sm backdrop-blur-sm">
                  <span className="font-semibold text-ink">{PRODUCT[preview]!.label}</span>
                  <span className="text-slate"> · {PRODUCT[preview]!.sub}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Agencies menu */}
        {menu === "agencies" && (
          <div
            id="menu-agencies"
            onMouseEnter={() => openMenu("agencies")}
            className="tw-menu absolute left-1/2 top-full z-10 mt-2 hidden w-[420px] -translate-x-1/2 rounded-[24px] border border-mist bg-white p-3 shadow-[var(--shadow-floating)] md:block"
          >
            <p className="px-3 pb-2 pt-1 font-heading text-[12px] font-bold uppercase tracking-[0.12em] text-slate">
              Made for the people who make the work
            </p>
            <ul className="grid grid-cols-2 gap-1">
              {AUDIENCE.map((a, k) => (
                <li key={a.label} className="tw-stagger" style={{ ["--i" as string]: k }}>
                  <a
                    href="#audience"
                    onClick={() => setMenu(null)}
                    className="group flex items-center gap-3 rounded-[14px] p-3 text-[15px] font-medium text-ink transition-colors hover:bg-canvas"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-canvas transition-colors group-hover:bg-coral-soft group-hover:text-coral-text">
                      <a.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </span>
                    {a.label}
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
          className="tw-menu fixed inset-x-3 top-[76px] z-40 max-h-[calc(100dvh-90px)] overflow-y-auto rounded-[24px] border border-mist bg-white p-4 shadow-[var(--shadow-floating)] md:hidden"
        >
          <ul>
            {[
              ...PRODUCT.map((p) => ({ href: p.href, label: p.label, icon: p.icon })),
              { href: "#how", label: "How it works", icon: Workflow },
              { href: "#platforms", label: "Platforms", icon: Layers },
              { href: "#audience", label: "For agencies", icon: Users },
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
              href="#product"
              tone="ink"
              onClick={() => setOpen(false)}
              className="w-full [&>span:last-child]:flex-1 [&>span:last-child]:justify-center"
            >
              Try the simulator
            </SplitCta>
            <GhostCta href={`mailto:${CONTACT_EMAIL}`} className="w-full justify-center">
              Contact
            </GhostCta>
          </div>
        </nav>
      )}
    </header>
  );
}
