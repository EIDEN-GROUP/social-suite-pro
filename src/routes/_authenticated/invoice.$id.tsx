import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TwinoLogo } from "@/components/twino/logo";
import { platformGetInvoice } from "@/lib/platform.functions";
import { friendlyError, useWorkspace } from "@/lib/workspace";
import type { Database } from "@/integrations/supabase/types";
import { intlTag, readLangCookie, useL, useLocale, type Locale } from "@/lib/i18n";
import { amountInWordsFr } from "@/lib/amount-words";

export const Route = createFileRoute("/_authenticated/invoice/$id")({
  head: () => ({
    meta: [
      { title: readLangCookie() === "fr" ? "Facture - Twino" : "Invoice - Twino" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InvoicePage,
});

type T = Database["public"]["Tables"];
type Data = {
  invoice: T["invoices"]["Row"];
  org: T["organizations"]["Row"] | null;
  settings: T["billing_settings"]["Row"] | null;
};
type Line = { label: string; qty: number; unit: number };

const money = (n: number, locale: Locale) =>
  n
    .toLocaleString(intlTag(locale), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .replace(/[\u202f\u00a0]/g, " ");

/** Printable invoice (browser "Save as PDF"). */
function InvoicePage() {
  const L = useL();
  const locale = useLocale();
  const day = (iso: string) => new Date(iso).toLocaleDateString(intlTag(locale));
  const { id } = Route.useParams();
  const ws = useWorkspace();
  const getAsPlatform = useServerFn(platformGetInvoice);
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: invoice } = await supabase
        .from("invoices")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (invoice) {
        const [{ data: org }, { data: settings }] = await Promise.all([
          supabase
            .from("organizations")
            .select("*")
            .eq("id", invoice.organization_id)
            .maybeSingle(),
          supabase.from("billing_settings").select("*").maybeSingle(),
        ]);
        setD({ invoice, org, settings });
        return;
      }
      if (ws?.isPlatformAdmin) {
        try {
          setD((await getAsPlatform({ data: { id } })) as Data);
        } catch (e) {
          setErr(friendlyError(e, locale));
        }
        return;
      }
      setErr(L("Invoice not found.", "Facture introuvable."));
    })();
  }, [id, ws?.isPlatformAdmin, getAsPlatform, L, locale]);

  if (err) return <p className="p-10 text-sm text-slate">{err}</p>;
  if (!d) return <p className="p-10 text-sm text-slate">{L("Loading…", "Chargement…")}</p>;
  const { invoice: i, org, settings: s } = d;
  const lines = (Array.isArray(i.lines) ? i.lines : []) as Line[];
  const left = Number(i.total) - Number(i.paid);

  // Values may already start with their label ("RC Casablanca 123"): print the label once.
  const withLabel = (label: string, v?: string | null) =>
    v ? `${label} ${v.replace(new RegExp(`^${label}\\s*:?\\s*`, "i"), "")}` : null;
  const sellerIds = [
    withLabel("ICE", s?.seller_ice),
    withLabel("RC", s?.seller_rc),
    withLabel("IF", s?.seller_if),
  ].filter(Boolean) as string[];
  const cur = (n: number) => `${money(n, locale)}\u00a0${i.currency}`;
  const stamp =
    i.status === "paid"
      ? { text: L("Paid", "Payée"), cls: "border-success-ink text-success-ink" }
      : i.status === "void"
        ? { text: L("Void", "Annulée"), cls: "border-danger-ink text-danger-ink" }
        : null;

  return (
    <main className="twino min-h-screen bg-canvas px-3 py-6 sm:py-10 print:bg-white print:p-0">
      {/* A4, no browser headers; keep the tinted blocks when printing. */}
      <style>{`@page { size: A4; margin: 14mm; } @media print { .twino { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>

      <div className="mx-auto mb-4 flex max-w-[820px] items-center justify-between gap-3 print:hidden">
        <p className="text-[13px] text-slate">
          {L(
            "Choose “Save as PDF” in the print window.",
            "Choisissez « Enregistrer en PDF » dans la fenêtre d’impression.",
          )}
        </p>
        <button
          onClick={() => window.print()}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-colors hover:bg-ink/85"
        >
          <Printer className="h-4 w-4" /> {L("Download PDF", "Télécharger le PDF")}
        </button>
      </div>

      <article className="relative mx-auto max-w-[820px] overflow-hidden rounded-[20px] bg-white text-[13px] leading-relaxed text-ink shadow-[var(--shadow-card)] print:max-w-none print:rounded-none print:shadow-none">
        {/* Brand edge: the one coral moment on the page. */}
        <div aria-hidden className="h-1.5 bg-coral" />

        <div className="p-6 sm:p-12 print:p-0 print:pt-6">
          <header className="flex flex-wrap items-start justify-between gap-6">
            <span className="text-[30px]">
              <TwinoLogo />
            </span>
            <div className="text-right">
              <p className="font-display text-[34px] leading-none tracking-[-0.03em]">
                {L("Invoice", "Facture")}
              </p>
              <p className="mt-2 text-[15px] font-semibold tabular-nums">{i.number}</p>
            </div>
          </header>

          {stamp && (
            <p
              className={`absolute right-8 top-32 rotate-[-8deg] rounded-[10px] border-2 px-4 py-1.5 font-display text-[20px] uppercase tracking-[0.08em] opacity-80 sm:right-14 ${stamp.cls}`}
            >
              {stamp.text}
            </p>
          )}

          {/* Key facts */}
          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-mist bg-mist sm:grid-cols-3">
            <div className="bg-white p-4">
              <dt className="text-[12px] text-slate">{L("Issue date", "Date d’émission")}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {i.issued_at ? day(i.issued_at) : "-"}
              </dd>
            </div>
            <div className="bg-white p-4">
              <dt className="text-[12px] text-slate">{L("Due date", "Échéance")}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {i.due_at ? day(i.due_at) : "-"}
              </dd>
            </div>
            <div className="col-span-2 bg-white p-4 sm:col-span-1">
              <dt className="text-[12px] text-slate">{L("Period", "Période")}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">
                {i.period_start && i.period_end
                  ? `${day(i.period_start)} - ${day(i.period_end)}`
                  : "-"}
              </dd>
            </div>
          </dl>

          {/* From / to */}
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <section>
              <p className="text-[12px] text-slate">{L("From", "Émise par")}</p>
              <p className="mt-1 text-[15px] font-semibold">{s?.seller_name || "Twino"}</p>
              <div className="mt-1 space-y-0.5 text-ink-2">
                {s?.seller_address && <p className="whitespace-pre-line">{s.seller_address}</p>}
                {sellerIds.length > 0 && (
                  <p className="tabular-nums">
                    {sellerIds.map((x, k) => (
                      <span key={x} className="whitespace-nowrap">
                        {k > 0 && " · "}
                        {x}
                      </span>
                    ))}
                  </p>
                )}
                {s?.seller_email && <p>{s.seller_email}</p>}
              </div>
            </section>
            <section className="self-start rounded-[14px] bg-cream p-4 sm:-my-4">
              <p className="text-[12px] text-slate">{L("Billed to", "Facturée à")}</p>
              <p className="mt-1 text-[15px] font-semibold">{org?.billing_name || org?.name}</p>
              <div className="mt-1 space-y-0.5 text-ink-2">
                {org?.billing_address && (
                  <p className="whitespace-pre-line">{org.billing_address}</p>
                )}
                {org?.billing_ice && (
                  <p className="tabular-nums">{withLabel("ICE", org.billing_ice)}</p>
                )}
                {org?.billing_email && <p>{org.billing_email}</p>}
              </div>
            </section>
          </div>

          {/* Lines */}
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead>
                <tr className="border-b-2 border-ink text-left text-[12px] text-slate">
                  <th className="pb-2 font-medium">{L("Description", "Désignation")}</th>
                  <th className="pb-2 text-right font-medium">{L("Qty", "Qté")}</th>
                  <th className="pb-2 text-right font-medium">{L("Unit excl. VAT", "P.U. HT")}</th>
                  <th className="pb-2 text-right font-medium">
                    {L("Total excl. VAT", "Total HT")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l, k) => (
                  <tr key={k} className="border-b border-mist">
                    <td className="py-3 pr-4 font-medium">{l.label}</td>
                    <td className="py-3 text-right tabular-nums">{l.qty}</td>
                    <td className="py-3 text-right tabular-nums">{money(l.unit, locale)}</td>
                    <td className="py-3 text-right font-medium tabular-nums">
                      {money(l.qty * l.unit, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-[360px] text-ink-2">
              {locale === "fr" && Number(i.total) > 0 && (
                <p>
                  Arrêtée la présente facture à la somme de{" "}
                  <span className="font-semibold text-ink">
                    {amountInWordsFr(Number(i.total), i.currency)}
                  </span>{" "}
                  TTC.
                </p>
              )}
              {i.notes && <p className="mt-3">{i.notes}</p>}
            </div>
            <div className="w-full shrink-0 sm:w-[300px]">
              <p className="flex justify-between py-1">
                <span className="text-ink-2">{L("Total excl. VAT", "Total HT")}</span>
                <span className="tabular-nums">{cur(Number(i.subtotal))}</span>
              </p>
              <p className="flex justify-between py-1">
                <span className="text-ink-2">
                  {L(`VAT ${Number(i.vat_rate)}%`, `TVA ${Number(i.vat_rate)}\u00a0%`)}
                </span>
                <span className="tabular-nums">{cur(Number(i.vat))}</span>
              </p>
              <p className="mt-2 flex items-baseline justify-between rounded-[12px] bg-ink px-4 py-3 text-white">
                <span className="text-[13px] font-medium">{L("Total incl. VAT", "Total TTC")}</span>
                <span className="font-display text-[20px] tabular-nums">
                  {cur(Number(i.total))}
                </span>
              </p>
              {Number(i.paid) > 0 && (
                <>
                  <p className="mt-2 flex justify-between py-1 text-ink-2">
                    <span>{L("Paid", "Déjà réglé")}</span>
                    <span className="tabular-nums">{cur(Number(i.paid))}</span>
                  </p>
                  <p className="flex justify-between py-1 font-semibold">
                    <span>{L("Balance due", "Reste à payer")}</span>
                    <span className="tabular-nums">{cur(left)}</span>
                  </p>
                </>
              )}
            </div>
          </div>

          {s?.payment_instructions && i.status === "issued" && (
            <section className="mt-10 rounded-[14px] border border-mist p-5">
              <p className="font-semibold">{L("How to pay", "Règlement")}</p>
              <p className="mt-1 whitespace-pre-line tabular-nums text-ink-2">
                {s.payment_instructions}
              </p>
            </section>
          )}

          <footer className="mt-12 border-t border-mist pt-4 text-center text-[11px] leading-relaxed text-slate">
            {[
              s?.seller_name,
              s?.seller_address?.replace(/\n/g, ", "),
              ...sellerIds,
              s?.seller_email,
            ]
              .filter(Boolean)
              .join(" · ")}
          </footer>
        </div>
      </article>
    </main>
  );
}
