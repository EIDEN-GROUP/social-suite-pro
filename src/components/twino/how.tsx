import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { Container } from "./shared";

const STEPS = [
  { n: "01", title: "Drop it", text: "Upload posts, captions and campaigns." },
  { n: "02", title: "Show it", text: "Clients see exactly how it will appear." },
  { n: "03", title: "Ship it", text: "One click. Approved. Done." },
];

export function How() {
  return (
    <section id="how" aria-labelledby="how-title" className="py-10 sm:py-14">
      <Container className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:items-center lg:gap-10">
        <div>
          <h2
            id="how-title"
            className="text-[2rem] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[2.25rem]"
          >
            How it works
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
            From upload to approval,
            <br className="hidden lg:block" /> in three simple steps.
          </p>
        </div>
        <ol className="grid grid-cols-1 gap-6 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-start sm:gap-4">
          {STEPS.map((s, i) => (
            <Fragment key={s.n}>
              <li
                className="flex items-start gap-4"
                data-reveal="up"
                style={{ ["--d" as string]: `${i * 160}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-coral-soft font-heading text-lg font-bold text-coral-text">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-ink">{s.title}</h3>
                  <p className="mt-1 text-sm leading-snug text-ink-2">{s.text}</p>
                </div>
              </li>
              {i < STEPS.length - 1 && (
                <li
                  aria-hidden
                  data-reveal="up"
                  style={{ ["--d" as string]: `${i * 160 + 90}ms` }}
                  className="hidden pt-3.5 text-coral sm:block"
                >
                  <ArrowRight className="h-5 w-5" />
                </li>
              )}
            </Fragment>
          ))}
        </ol>
      </Container>
    </section>
  );
}
