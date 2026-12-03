import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TwinoLogo } from "@/components/twino/logo";
import { hasFeature, UpgradeCard } from "@/components/admin/PlanGate";
import { useWorkspace } from "@/lib/workspace";
import type { Company, Post } from "@/lib/types";
import { intlTag, readLangCookie, useL, useLocale } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/report/$slug")({
  validateSearch: (s: Record<string, unknown>) => ({
    month: typeof s.month === "string" && /^\d{4}-\d{2}$/.test(s.month) ? s.month : undefined,
  }),
  head: () => ({
    meta: [
      {
        title: readLangCookie() === "fr" ? "Rapport mensuel - Twino" : "Monthly report - Twino",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportPage,
});

const thisMonth = () => new Date().toISOString().slice(0, 7);
function shift(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}
const inMonth = (iso: string | null | undefined, month: string) =>
  !!iso && iso.slice(0, 7) === month;
const PLATFORM: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  twitter: "X",
};

/** Printable month summary for one client: what was prepared, decided and published. */
function ReportPage() {
  const L = useL();
  const locale = useLocale();
  const { slug } = Route.useParams();
  const { month: m } = Route.useSearch();
  const month = m ?? thisMonth();
  const ws = useWorkspace();
  const [company, setCompany] = useState<Company | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: c } = await supabase
        .from("companies")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (!alive) return;
      setCompany((c as Company) ?? null);
      if (!c) return;
      const start = `${month}-01T00:00:00Z`;
      const end = `${shift(month, 1)}-01T00:00:00Z`;
      const [{ data: p }, { count }] = await Promise.all([
        supabase.from("posts").select("*").eq("company_id", c.id),
        supabase
          .from("post_comments")
          .select("id", { count: "exact", head: true })
          .eq("company_id", c.id)
          .gte("created_at", start)
          .lt("created_at", end),
      ]);
      if (!alive) return;
      setPosts((p ?? []) as Post[]);
      setComments(count ?? 0);
    })();
    return () => {
      alive = false;
    };
  }, [slug, month]);

  const r = useMemo(() => {
    const prepared = posts.filter((p) => inMonth(p.created_at, month));
    const approved = posts.filter(
      (p) => inMonth(p.decided_at, month) && (p.status === "approved" || p.status === "posted"),
    );
    const changes = posts.filter((p) => inMonth(p.decided_at, month) && p.status === "rejected");
    const published = posts
      .filter((p) => inMonth(p.posted_at, month))
      .sort((a, b) => (a.posted_at ?? "").localeCompare(b.posted_at ?? ""));
    const waiting = posts.filter((p) => p.status === "pending");
    const turnaround = approved
      .map((p) => (Date.parse(p.decided_at!) - Date.parse(p.created_at)) / 36e5)
      .filter((h) => h >= 0);
    const avgHours = turnaround.length
      ? turnaround.reduce((a, b) => a + b, 0) / turnaround.length
      : null;
    const byPlatform = new Map<string, number>();
    for (const p of published) byPlatform.set(p.platform, (byPlatform.get(p.platform) ?? 0) + 1);
    return { prepared, approved, changes, published, waiting, avgHours, byPlatform };
  }, [posts, month]);

  if (ws && !hasFeature(ws, "client_report"))
    return (
      <main className="studio-page min-h-screen p-6">
        <UpgradeCard
          className="mx-auto mt-10 max-w-[720px]"
          title={L("Monthly client report", "Rapport mensuel client")}
          body={L(
            "A one-page summary of what you prepared, what the client approved and what went live, ready to send.",
            "Une page qui résume ce que vous avez préparé, ce que le client a validé et ce qui a été publié, prête à envoyer.",
          )}
          plan="Studio"
        />
      </main>
    );
  if (company === undefined)
    return <p className="p-10 text-sm text-slate">{L("Loading…", "Chargement…")}</p>;
  if (!company)
    return (
      <p className="p-10 text-sm text-slate">{L("Client not found.", "Client introuvable.")}</p>
    );

  const label = new Date(`${month}-01T12:00:00Z`).toLocaleDateString(intlTag(locale), {
    month: "long",
    year: "numeric",
  });
  const agencyLogo = ws && hasFeature(ws, "white_label") ? ws.org.logo_url : null;
  const fmtTurn = (h: number) =>
    h < 48
      ? `${Math.round(h)} h`
      : L(
          `${(h / 24).toFixed(1)} days`,
          `${(h / 24).toLocaleString(intlTag(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} jours`,
        );

  return (
    <main className="twino min-h-screen bg-canvas py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[860px] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link
          to="/admin/companies/$slug"
          params={{ slug }}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-ink shadow-[var(--shadow-card)]"
        >
          <ArrowLeft className="h-4 w-4" /> {company.name}
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/report/$slug"
            params={{ slug }}
            search={{ month: shift(month, -1) }}
            aria-label={L("Previous month", "Mois précédent")}
            className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-[var(--shadow-card)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <span className="min-w-[130px] text-center text-[14px] font-semibold text-ink">
            {label}
          </span>
          <Link
            to="/report/$slug"
            params={{ slug }}
            search={{ month: shift(month, 1) }}
            aria-label={L("Next month", "Mois suivant")}
            className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-[var(--shadow-card)]"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white"
          >
            <Printer className="h-4 w-4" /> {L("Print or PDF", "Imprimer ou PDF")}
          </button>
        </div>
      </div>

      <article className="mx-auto max-w-[860px] bg-white p-7 text-ink shadow-[var(--shadow-card)] sm:p-12 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-mist pb-6">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate">
              {L("Monthly report", "Rapport mensuel")} · {label}
            </p>
            <h1 className="mt-2 font-display text-[2.2rem] leading-tight tracking-[-0.03em]">
              {company.name}
            </h1>
          </div>
          <div className="text-right text-[13px] text-ink-2">
            {agencyLogo ? (
              <img
                src={agencyLogo}
                alt={ws?.org.name}
                className="ml-auto h-10 max-w-[160px] object-contain"
              />
            ) : (
              <p className="text-[16px] font-semibold text-ink">{ws?.org.name}</p>
            )}
          </div>
        </header>

        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat n={r.prepared.length} label={L("Posts prepared", "Publications préparées")} />
          <Stat n={r.approved.length} label={L("Approved by you", "Validées par vous")} />
          <Stat n={r.changes.length} label={L("Changes asked", "Modifications demandées")} />
          <Stat n={r.published.length} label={L("Published", "Publiées")} />
        </section>

        <section className="mt-6 grid gap-3 text-[14px] text-ink-2 sm:grid-cols-3">
          <p>
            <span className="block text-[12px] text-slate">
              {L("Average time to approval", "Délai moyen de validation")}
            </span>
            <span className="font-semibold text-ink">
              {r.avgHours != null ? fmtTurn(r.avgHours) : "—"}
            </span>
          </p>
          <p>
            <span className="block text-[12px] text-slate">
              {L("Comments exchanged", "Commentaires échangés")}
            </span>
            <span className="font-semibold text-ink">{comments}</span>
          </p>
          <p>
            <span className="block text-[12px] text-slate">
              {L("Waiting for your review now", "En attente de votre avis")}
            </span>
            <span className="font-semibold text-ink">{r.waiting.length}</span>
          </p>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-[18px] font-bold tracking-[-0.02em]">
            {L("Published in", "Publié en")} {label}
          </h2>
          {r.byPlatform.size > 0 && (
            <p className="mt-1 text-[13px] text-slate">
              {[...r.byPlatform.entries()].map(([p, n]) => `${PLATFORM[p] ?? p} ${n}`).join(" · ")}
            </p>
          )}
          {r.published.length === 0 ? (
            <p className="mt-4 rounded-[14px] bg-canvas p-5 text-[14px] text-ink-2">
              {L("Nothing was published this month.", "Rien n’a été publié ce mois-ci.")}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-mist">
              {r.published.map((p) => (
                <li key={p.id} className="flex items-center gap-4 py-3 [break-inside:avoid]">
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-canvas">
                    {p.media_url && p.media_type !== "video" && (
                      <img src={p.media_url} alt="" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-slate">
                      {PLATFORM[p.platform] ?? p.platform} ·{" "}
                      {new Date(p.posted_at!).toLocaleDateString(intlTag(locale), {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <p className="line-clamp-2 text-[14px] text-ink">
                      {p.caption || L("No caption", "Sans légende")}
                    </p>
                  </div>
                  {p.post_url && (
                    <a
                      href={p.post_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-ink underline decoration-mist underline-offset-4"
                    >
                      {L("View", "Voir")} <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="mt-12 flex items-center justify-between border-t border-mist pt-5 text-[12px] text-slate">
          <span>
            {L("Generated", "Généré le")} {new Date().toLocaleDateString(intlTag(locale))}
          </span>
          {!agencyLogo && (
            <span className="flex items-center gap-1.5">
              {L("Made with", "Réalisé avec")}
              <span className="text-[14px] text-ink">
                <TwinoLogo />
              </span>
            </span>
          )}
        </footer>
      </article>
    </main>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-[16px] bg-canvas p-4 print:border print:border-mist print:bg-white">
      <p className="font-display text-[2rem] leading-none tabular-nums">{n}</p>
      <p className="mt-2 text-[13px] text-ink-2">{label}</p>
    </div>
  );
}
