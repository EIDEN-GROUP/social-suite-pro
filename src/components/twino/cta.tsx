import { ArrowRight } from "lucide-react";
import { Container } from "./shared";

/** TODO(owner): confirm the real inbox before launch. */
export const CONTACT_EMAIL = "hello@twino.ma";

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  "Set up our approval room",
)}&body=${encodeURIComponent("Hi Twino,\n\nWe'd like to set up an approval room for our agency.\n\nAgency:\nNumber of clients:\n")}`;

export function FinalCta() {
  return (
    <section id="cta" aria-labelledby="cta-title" className="pb-10 pt-8 sm:pt-12">
      <Container className="text-center">
        <h2
          id="cta-title"
          data-reveal="lines"
          className="mx-auto max-w-[900px] text-[2.1rem] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[3rem] lg:text-[3.6rem]"
        >
          <span className="ln">
            <span>Your clients are still approving content in WhatsApp.</span>
          </span>
          <span className="ln">
            <span className="text-coral-text">You don&rsquo;t have to.</span>
          </span>
        </h2>
        <div data-reveal="up" style={{ ["--d" as string]: "200ms" }}>
          <p className="mt-6 text-lg text-ink-2">Give every campaign a room of its own.</p>
          <a
            href={MAILTO}
            className="tw-nudge mt-6 inline-flex h-12 items-center gap-2 rounded-btn bg-ink px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#3a3a38] active:scale-[0.98]"
          >
            Let&rsquo;s set up your approval room <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
          <p className="mt-3 text-sm text-slate">Opens your email app, message ready to send.</p>
        </div>
      </Container>
    </section>
  );
}
