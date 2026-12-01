import { ArrowRight, Bell, CheckCheck, Smartphone } from "lucide-react";
import { ArtSlot } from "./art";
import { Container, Photo, PlatformIcon, useFitScale, type Shot } from "./shared";

/* The real Twino studio dashboard at phone width (the /demo/studio page), inside a phone. */
function Phone() {
  const [ref, scale] = useFitScale<HTMLDivElement>(390);
  return (
    <div className="relative w-[288px] rounded-[46px] bg-ink p-[10px] shadow-[0_40px_60px_-30px_rgba(34,34,34,0.55),0_18px_30px_-18px_rgba(34,34,34,0.35)] sm:w-[308px]">
      <div className="relative flex h-[600px] flex-col overflow-hidden rounded-[37px] bg-white">
        <div className="flex shrink-0 items-center justify-between px-6 pb-1 pt-3 text-[12px] font-semibold">
          <span>9:41</span>
          <span className="h-[22px] w-[84px] rounded-full bg-ink" aria-hidden />
          <span className="flex items-center gap-1" aria-hidden>
            <span className="h-2 w-3 rounded-[2px] bg-ink" />
            <span className="h-2.5 w-5 rounded-[3px] border-[1.5px] border-ink" />
          </span>
        </div>
        <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
          <iframe
            src="/demo/studio"
            title="Twino studio on a phone"
            loading="lazy"
            className="absolute left-0 top-0 origin-top-left border-0"
            style={{ width: 390, height: `${100 / (scale || 1)}%`, transform: `scale(${scale})` }}
          />
        </div>
        <span
          className="pointer-events-none absolute bottom-1.5 left-1/2 z-10 h-1 w-28 -translate-x-1/2 rounded-full bg-ink"
          aria-hidden
        />
      </div>
    </div>
  );
}

/** Twino app tile standing on the plinth (stand-in until the clay art arrives). */
function AppTile() {
  return (
    <ArtSlot
      name="app-tile"
      alt="Twino coral app icon standing upright"
      className="object-contain"
      fallback={
        <svg
          viewBox="0 0 120 120"
          className="h-full w-full drop-shadow-[0_24px_30px_rgba(34,34,34,0.35)]"
          aria-hidden
        >
          <defs>
            <mask id="tile-m" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
              <rect width="120" height="120" fill="#fff" />
              <rect x="19" y="31" width="68" height="68" rx="20" fill="#000" />
            </mask>
          </defs>
          <rect width="120" height="120" rx="28" fill="#FF5A36" />
          <rect x="38" y="21" width="60" height="60" rx="17" fill="#FFFFFF" mask="url(#tile-m)" />
          <rect
            x="23"
            y="35"
            width="60"
            height="60"
            rx="17"
            fill="#FF5A36"
            stroke="#FFFFFF"
            strokeWidth="6.5"
          />
          <circle cx="67.5" cy="49" r="4" fill="#FFFFFF" />
          <g fill="#FFFFFF">
            <rect x="32.5" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="47" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="61.5" y="56.5" width="11.5" height="11.5" rx="3" />
            <rect x="32.5" y="71" width="11.5" height="11.5" rx="3" />
            <rect x="47" y="71" width="11.5" height="11.5" rx="3" />
            <rect x="61.5" y="71" width="11.5" height="11.5" rx="3" />
          </g>
        </svg>
      }
    />
  );
}

/** Fallback wall: warm plaster with a diagonal sun shadow and a white plinth. */
function Wall() {
  return (
    <div className="absolute inset-0 bg-[#EFEBE5]" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_0%,transparent_52%,rgba(120,100,80,0.16)_52.2%,rgba(120,100,80,0.10)_70%,transparent_70.2%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-[#E6E1D9]" />
      <div className="absolute bottom-[16%] right-[4%] h-[34%] w-[24%] bg-[#F6F3EE] shadow-[-30px_10px_60px_-20px_rgba(120,100,80,0.25)]" />
    </div>
  );
}

export function Mobile() {
  return (
    <section aria-labelledby="mobile-title" className="relative overflow-hidden">
      <div className="absolute inset-0">
        <ArtSlot name="mobile-wall" alt="" className="object-[60%_50%]" fallback={<Wall />} />
      </div>

      <Container className="relative grid min-h-[720px] grid-cols-1 items-center gap-12 py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-24">
        <div>
          <h2
            id="mobile-title"
            data-reveal="lines"
            className="text-[3rem] font-medium leading-[0.98] tracking-[-0.045em] text-ink sm:text-[4.25rem] lg:text-[4.6rem] xl:text-[5.25rem]"
          >
            <span className="ln">
              <span>Get the yes</span>
            </span>
            <span className="ln">
              <span>from their phone</span>
            </span>
          </h2>

          <p data-reveal className="mt-7 max-w-[460px] text-lg leading-relaxed text-ink-2">
            The whole studio fits in your pocket, and your clients review from theirs. No app to
            install, no account to create.
          </p>
          <ul data-reveal className="mt-8 grid max-w-[520px] gap-3 sm:grid-cols-3">
            {[
              [Smartphone, "Works on any phone", "Opens in the browser"],
              [Bell, "Live updates", "See each yes as it lands"],
              [CheckCheck, "One-tap decisions", "Approve or ask for changes"],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Bell;
              return (
                <li key={t as string} className="rounded-[18px] bg-white/80 p-4 backdrop-blur-sm">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-coral-soft text-coral-text">
                    <I className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <p className="mt-3 text-[15px] font-semibold text-ink">{t as string}</p>
                  <p className="mt-0.5 text-[13px] text-slate">{d as string}</p>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative mx-auto flex items-end justify-center gap-6 lg:justify-end">
          <div data-reveal="up">
            <Phone />
          </div>
          <div
            data-reveal="up"
            style={{ ["--d" as string]: "160ms" }}
            className="hidden w-[150px] -rotate-6 self-end pb-24 md:block lg:w-[170px]"
          >
            <AppTile />
          </div>
        </div>
      </Container>

      {/* Floating card, bottom right */}
      <a
        href="#product"
        className="tw-nudge group absolute bottom-6 right-4 hidden w-[340px] items-center gap-4 rounded-[18px] bg-white p-4 shadow-[var(--shadow-floating)] transition-transform duration-200 hover:-translate-y-0.5 lg:flex"
      >
        <span className="h-14 w-14 shrink-0 -rotate-12">
          <AppTile />
        </span>
        <span className="flex-1 text-[17px] font-medium leading-snug text-ink">
          Send your first review link
        </span>
        <ArrowRight className="h-6 w-6 text-ink" aria-hidden />
      </a>
    </section>
  );
}
