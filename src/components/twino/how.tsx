import { CalendarClock, Check, ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Container, Photo, PlatformIcon } from "./shared";
import { useL } from "@/lib/i18n";

/* Card with a raised tab and curved inside corners (the "folder tab" shape). */
function TabCard({
  n,
  tint,
  title,
  text,
  children,
  delay,
}: {
  n: string;
  tint: string; // css colour
  title: string;
  text: string;
  children: React.ReactNode;
  delay: number;
}) {
  return (
    <li data-reveal="up" style={{ ["--d" as string]: `${delay}ms` }} className="pt-[52px]">
      <div
        className="group relative h-full rounded-[28px] rounded-tl-none"
        style={{ background: tint, ["--tab" as string]: tint }}
      >
        {/* tab */}
        <span
          className="tw-tab absolute bottom-full left-0 flex h-[52px] w-[124px] items-center rounded-t-[22px] pl-6 font-heading text-[22px] font-bold tracking-[-0.02em] text-ink"
          style={{ background: tint }}
        >
          {n}
        </span>
        <div className="flex h-full flex-col p-6 pt-5 sm:p-7 sm:pt-6">
          <h3 className="text-[1.9rem] font-bold leading-none tracking-[-0.035em] text-ink">
            {title}
          </h3>
          <p className="mt-2 text-[15px] leading-snug text-ink-2">{text}</p>
          <div className="mt-6 flex flex-1 items-end">{children}</div>
        </div>
      </div>
    </li>
  );
}

export function How() {
  const L = useL();
  return (
    <section id="how" aria-labelledby="how-title" className="py-20 sm:py-28">
      <Container>
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <h2
            id="how-title"
            data-reveal="lines"
            className="text-[2.6rem] font-bold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[3.5rem] lg:text-[4.25rem]"
          >
            <span className="ln">
              <span>{L("How it works", "Comment ça marche")}</span>
            </span>
          </h2>
          <p className="max-w-[300px] text-[17px] leading-relaxed text-ink-2 lg:pb-3 lg:text-right">
            {L(
              "From upload to approval, in three simple steps.",
              "De l’import à la validation, en trois étapes simples.",
            )}
          </p>
        </div>

        <ol className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <TabCard
            n="01"
            tint="#FFF0EB"
            title={L("Drop it", "Déposez")}
            text={L(
              "Upload posts, captions and campaigns.",
              "Importez publications, légendes et campagnes.",
            )}
            delay={0}
          >
            {/* photos dropping into the campaign */}
            <div className="relative h-[150px] w-full">
              <div className="absolute inset-x-0 bottom-0 flex h-[92px] items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-coral/40 bg-white/60 text-[13px] font-medium text-coral-text">
                <ImagePlus className="h-4 w-4" aria-hidden />{" "}
                {L("Winter campaign", "Campagne d’hiver")}
              </div>
              {(["atelier-portrait", "atelier-window", "atelier-rail"] as const).map((s, i) => (
                <span
                  key={s}
                  className="absolute top-0 h-[78px] w-[64px] overflow-hidden rounded-[10px] border-[3px] border-white shadow-[var(--shadow-card)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-y-6"
                  style={{
                    left: `calc(50% - 100px + ${i * 68}px)`,
                    transform: `rotate(${(i - 1) * 8}deg)`,
                    transitionDelay: `${i * 60}ms`,
                  }}
                >
                  <Photo shot={s} ratio="45" sizes="64px" alt="" />
                </span>
              ))}
            </div>
          </TabCard>

          <TabCard
            n="02"
            tint="#EAF0FC"
            title={L("Show it", "Montrez")}
            text={L(
              "Clients see exactly how it will appear.",
              "Vos clients voient le rendu exact, tel qu’il sera en ligne.",
            )}
            delay={120}
          >
            {/* the client's phone view */}
            <div className="flex w-full justify-center">
              <div className="w-[150px] rounded-[26px] bg-ink p-[5px] shadow-[var(--shadow-floating)] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-2 group-hover:-rotate-2">
                <div className="overflow-hidden rounded-[21px] bg-white">
                  <div className="flex items-center gap-1 px-2.5 py-2 text-[10px] font-semibold">
                    <PlatformIcon platform="instagram" className="h-3 w-3" /> atelier.nacre
                  </div>
                  <div className="aspect-square">
                    <Photo
                      shot="atelier-portrait"
                      sizes="140px"
                      alt=""
                      className="object-[50%_20%]"
                    />
                  </div>
                  <div className="h-7" />
                </div>
              </div>
            </div>
          </TabCard>

          <TabCard
            n="03"
            tint="#E6F6EE"
            title={L("Ship it", "Publiez")}
            text={L("One click. Approved. Done.", "Un clic. Validé. C’est parti.")}
            delay={240}
          >
            {/* approved, then scheduled */}
            <div className="w-full space-y-2">
              <div className="flex items-center justify-between rounded-[14px] bg-white px-4 py-3 shadow-[var(--shadow-card)]">
                <span className="text-[14px] font-semibold text-ink">
                  {L("Winter campaign", "Campagne d’hiver")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-success-ink px-2.5 py-1 text-[12px] font-semibold text-white">
                  <Check
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:scale-125"
                    strokeWidth={3}
                    aria-hidden
                  />
                  {L("Approved", "Validé")}
                </span>
              </div>
              <div
                className={cn(
                  "flex items-center justify-between rounded-[14px] bg-white/70 px-4 py-3 text-[14px] text-ink-2",
                )}
              >
                <span className="inline-flex items-center gap-2">
                  <CalendarClock className="h-4 w-4" aria-hidden /> {L("Goes live", "En ligne")}
                </span>
                <span className="font-mono text-[13px] text-ink">
                  {L("Thu 10:00", "jeu. 10:00")}
                </span>
              </div>
            </div>
          </TabCard>
        </ol>
      </Container>
    </section>
  );
}
