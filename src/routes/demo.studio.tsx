import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bell, Calendar, CheckCheck, Home, Plus, User } from "lucide-react";
import { StudioDashboard } from "@/components/admin/StudioDashboard";
import { TwinoLogo } from "@/components/twino/logo";
import { DEMO_COMPANIES, demoRows } from "@/components/twino/demo-data";
import { imgUrl } from "@/components/twino/shared";
import { cn } from "@/lib/utils";
import { useL, useLocale } from "@/lib/i18n";

/*
 * The real studio dashboard on demo data, at phone width. The homepage embeds
 * this page inside its phone mock-up so the phone shows the actual product.
 */
export const Route = createFileRoute("/demo/studio")({
  head: () => ({ meta: [{ title: "Twino studio demo" }, { name: "robots", content: "noindex" }] }),
  component: DemoStudio,
});

const scrollToText = (t: string | string[]) => {
  const all = Array.isArray(t) ? t : [t];
  const el = [...document.querySelectorAll("p")].find((p) =>
    all.some((x) => p.textContent?.trim().startsWith(x)),
  );
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
};

function DemoStudio() {
  const L = useL();
  const locale = useLocale();
  const rows = useMemo(() => demoRows(locale), [locale]);
  const [tab, setTab] = useState("home");
  const [sheet, setSheet] = useState<"create" | "profile" | null>(null);
  const waiting = rows.filter((r) => r.status === "pending").length;
  const avatar = imgUrl("atelier-window-sq");

  const go = (id: string, text?: string[]) => {
    setTab(id);
    if (text) scrollToText(text);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="twino min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-white/95 px-4 backdrop-blur-sm">
        <span className="text-[24px]">
          <TwinoLogo />
        </span>
        <div className="flex items-center gap-2">
          <span className="relative grid h-11 w-11 place-items-center rounded-full border border-mist text-ink-2">
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-coral" />
          </span>
          <button
            type="button"
            onClick={() => setSheet("profile")}
            aria-label={L("Profile", "Profil")}
            className="h-11 w-11 overflow-hidden rounded-full ring-2 ring-coral-soft"
          >
            {avatar && <img src={avatar} alt="" className="h-full w-full object-cover" />}
          </button>
        </div>
      </header>

      <main className="px-4 pb-28 pt-2">
        <StudioDashboard
          companies={DEMO_COMPANIES}
          demoRows={rows}
          onNew={() => setSheet("create")}
        />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end border-t border-[#ECEBE7] bg-white px-1 pb-3">
        {[
          { id: "home", label: L("Home", "Accueil"), icon: Home, on: () => go("home") },
          {
            id: "calendar",
            label: L("Calendar", "Calendrier"),
            icon: Calendar,
            on: () => go("calendar", ["Today", "Aujourd’hui", "Aujourd'hui"]),
          },
          null,
          {
            id: "approve",
            label: L("Approve", "Valider"),
            icon: CheckCheck,
            on: () => go("approve", ["Latest activity", "Activité récente", "Dernière activité"]),
          },
          {
            id: "profile",
            label: L("Profile", "Profil"),
            icon: User,
            on: () => setSheet("profile"),
          },
        ].map((t) =>
          t === null ? (
            <button
              key="c"
              type="button"
              onClick={() => setSheet("create")}
              className="flex h-[72px] flex-col items-center justify-end gap-1 pb-1 text-[12px] font-medium text-ink-2"
            >
              <span className="-mt-7 grid h-14 w-14 place-items-center rounded-full bg-ink text-white ring-4 ring-white">
                <Plus className="h-6 w-6" />
              </span>
              {L("Create", "Créer")}
            </button>
          ) : (
            <button
              key={t.id}
              type="button"
              onClick={t.on}
              className={cn(
                "relative flex h-[72px] flex-col items-center justify-end gap-1 pb-1 text-[12px]",
                tab === t.id ? "font-semibold text-ink" : "text-ink-2",
              )}
            >
              <t.icon className="h-6 w-6" strokeWidth={1.8} />
              {t.label}
              {t.id === "approve" && (
                <span className="absolute right-[18%] top-3 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-coral-strong px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {waiting}
                </span>
              )}
            </button>
          ),
        )}
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/40" onClick={() => setSheet(null)}>
          <div
            className="tw-modal w-full rounded-t-[28px] bg-white p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-mist" />
            {sheet === "create" ? (
              <>
                <p className="font-display text-[1.3rem] text-ink">
                  {L("Create a workspace", "Créer un espace de travail")}
                </p>
                <div className="mt-4 h-12 rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 text-[15px] leading-[3rem] text-slate">
                  {L("Brand name", "Nom de la marque")}
                </div>
                <div className="mt-3 h-12 rounded-[14px] border border-mist bg-[#FAFAF8] px-3.5 font-mono text-[14px] leading-[3rem] text-slate">
                  /c/your-client
                </div>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  className="mt-4 h-12 w-full rounded-full bg-coral-strong text-[15px] font-semibold text-white"
                >
                  {L("Create workspace", "Créer l’espace")}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <span className="h-14 w-14 overflow-hidden rounded-full">
                  {avatar && <img src={avatar} alt="" className="h-full w-full object-cover" />}
                </span>
                <div className="leading-tight">
                  <p className="text-[17px] font-semibold text-ink">Kenza Zaki</p>
                  <p className="text-[13px] text-slate">Social media manager</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
