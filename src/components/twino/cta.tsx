import { ArtSlot } from "./art";
import { Container, useScrollProgress } from "./shared";
import { SplitCta } from "./split-cta";

/** TODO(owner): confirm the real inbox before launch. */
export const CONTACT_EMAIL = "hello@twino.ma";

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  "Set up our approval room",
)}&body=${encodeURIComponent("Hi Twino,\n\nWe'd like to set up an approval room for our agency.\n\nAgency:\nNumber of clients:\n")}`;

export function FinalCta() {
  const [ref, p] = useScrollProgress<HTMLDivElement>();
  // the clay tile lifts and straightens as the panel comes up the screen
  const lift = Math.min(1, Math.max(0, (p - 0.15) / 0.4));

  return (
    <section id="cta" aria-labelledby="cta-title" className="pb-10 pt-8 sm:pt-12">
      <Container>
        <div
          ref={ref}
          data-reveal="wipe"
          className="relative grid grid-cols-1 items-center gap-10 overflow-hidden rounded-[32px] bg-ink px-7 py-14 sm:px-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:px-16 lg:py-20"
        >
          <div className="relative">
            <h2
              id="cta-title"
              data-reveal="lines"
              className="text-[2.4rem] font-bold leading-[0.98] tracking-[-0.045em] text-white sm:text-[3.6rem] lg:text-[4.4rem]"
            >
              <span className="ln">
                <span>Your clients are still</span>
              </span>
              <span className="ln">
                <span>approving content</span>
              </span>
              <span className="ln">
                <span>in WhatsApp.</span>
              </span>
              <span className="ln">
                <span className="text-coral">You don&rsquo;t have to.</span>
              </span>
            </h2>
            <p className="mt-8 text-lg text-white/85">Give every campaign a room of its own.</p>
            <div className="mt-6 flex flex-col items-start gap-3">
              <SplitCta href={MAILTO} tone="coral">
                Let&rsquo;s set up your approval room
              </SplitCta>
              <p className="text-sm text-white/70">Opens your email app, message ready to send.</p>
            </div>
          </div>

          <div className="relative mx-auto hidden w-full max-w-[340px] lg:block">
            <div
              className="aspect-square overflow-hidden rounded-[28px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] transition-transform duration-200"
              style={{
                transform: `translateY(${(1 - lift) * 40}px) rotate(${(1 - lift) * 10 - 4}deg)`,
              }}
            >
              <ArtSlot
                name="card-approval"
                alt="Clay toggle switched on with a coral check"
                fallback={<div className="h-full w-full bg-[#EDE2D6]" />}
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
