import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { TwinoLogo } from "./logo";
import { btn } from "./shared";
import { CONTACT_EMAIL } from "./cta";

export const PRODUCT_LINKS = [
  { href: "#product", label: "Review workspace", sub: "Every platform, every format" },
  { href: "#features", label: "Feedback and approval", sub: "Comments on the content itself" },
  { href: "#share", label: "Share links", sub: "No client accounts" },
];

export const NAV_LINKS = [
  { href: "#product", label: "Product" },
  { href: "#how", label: "How it works" },
  { href: "#audience", label: "For agencies" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!open && !menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setMenu(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (menu && !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [open, menu]);

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6">
      <div
        className={cn(
          "mx-auto w-full max-w-[1440px] rounded-b-[20px] border border-t-0 border-mist bg-white transition-shadow duration-300",
          scrolled || open ? "shadow-[0_8px_24px_-14px_rgba(34,34,34,0.22)]" : "shadow-none",
        )}
      >
        <div className="flex h-[62px] items-center justify-between gap-4 pl-4 pr-2 sm:pl-6">
          <div className="flex items-center gap-8 lg:gap-12">
            <a
              href="#top"
              className="inline-flex h-10 items-center text-[24px]"
              aria-label="Twino, back to top"
            >
              <TwinoLogo />
            </a>

            <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenu((m) => !m)}
                  aria-expanded={menu}
                  aria-controls="product-menu"
                  className="inline-flex h-10 items-center gap-1 rounded-[10px] px-2.5 text-[15px] text-ink transition-colors duration-150 hover:bg-canvas"
                >
                  Product
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      menu && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                {menu && (
                  <div
                    id="product-menu"
                    className="tw-menu absolute left-0 top-full mt-2 w-72 rounded-[16px] border border-mist bg-white p-2 shadow-[var(--shadow-floating)]"
                  >
                    {PRODUCT_LINKS.map((l) => (
                      <a
                        key={l.label}
                        href={l.href}
                        onClick={() => setMenu(false)}
                        className="block rounded-[10px] px-3 py-2.5 hover:bg-canvas"
                      >
                        <span className="block text-sm font-semibold text-ink">{l.label}</span>
                        <span className="block text-sm text-slate">{l.sub}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <a
                href="#how"
                className="inline-flex h-10 items-center gap-1 rounded-[10px] px-2.5 text-[15px] text-ink transition-colors duration-150 hover:bg-canvas"
              >
                How it works
              </a>
              <a
                href="#audience"
                className="inline-flex h-10 items-center gap-1 rounded-[10px] px-2.5 text-[15px] text-ink transition-colors duration-150 hover:bg-canvas"
              >
                For agencies
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="hidden h-10 items-center rounded-[10px] bg-canvas px-4 text-[15px] text-ink transition-colors duration-150 hover:bg-[#ecebe6] lg:inline-flex"
            >
              Contact
            </a>
            <a
              href="#product"
              className="hidden h-10 items-center rounded-[10px] bg-ink px-4 text-[15px] font-medium text-white transition-[background-color,transform] duration-150 hover:bg-[#3a3a38] active:scale-[0.98] sm:inline-flex"
            >
              Try the simulator
            </a>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-11 w-11 place-items-center rounded-btn text-ink hover:bg-canvas md:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav
            id="mobile-nav"
            aria-label="Mobile"
            className="rounded-b-[20px] border-t border-mist bg-white px-4 pb-5 pt-2 md:hidden"
          >
            <ul>
              {[...PRODUCT_LINKS, NAV_LINKS[1]!, NAV_LINKS[2]!].map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex h-12 items-center border-b border-mist text-base font-medium text-ink"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="#product"
              onClick={() => setOpen(false)}
              className={cn(btn.primary, "mt-4 w-full")}
            >
              Try the simulator
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-btn bg-canvas text-sm font-medium text-ink"
            >
              Contact
            </a>
          </nav>
        )}
      </div>
    </header>
  );
}
