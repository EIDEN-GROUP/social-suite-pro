import { Layers, Monitor, User, Users } from "lucide-react";
import { Container } from "./shared";

const WHO = [
  { icon: Users, label: "Creative agencies" },
  { icon: Layers, label: "Social teams" },
  { icon: Monitor, label: "Freelancers" },
  { icon: User, label: "Clients" },
];

/** Rises over the bottom edge of the hero scene. */
export function Audience() {
  return (
    <section id="audience" aria-labelledby="audience-title" className="relative z-10 -mt-24">
      <Container>
        <div className="rounded-[28px] bg-canvas px-5 pb-6 pt-9 sm:px-8 lg:px-10">
          <h2
            id="audience-title"
            className="text-center font-heading text-[13px] font-bold uppercase tracking-[0.12em] text-ink"
          >
            Made for the people who make the work
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {WHO.map((w, i) => (
              <li key={w.label} data-reveal="up" style={{ ["--d" as string]: `${i * 70}ms` }}>
                <div className="group flex h-[72px] items-center gap-3 rounded-[16px] bg-white px-5 text-[15px] font-semibold text-ink transition-shadow duration-200 hover:shadow-[var(--shadow-card)]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-canvas transition-colors duration-200 group-hover:bg-coral-soft group-hover:text-coral-text">
                    <w.icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
                  </span>
                  {w.label}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
