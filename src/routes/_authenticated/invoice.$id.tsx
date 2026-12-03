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

  return (
    <main className="twino min-h-screen bg-canvas py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[820px] justify-end px-4 print:hidden">
        <button
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white"
        >
          <Printer className="h-4 w-4" />{" "}
          {L("Print or save as PDF", "Imprimer ou enregistrer en PDF")}
        </button>
      </div>
      <article className="mx-auto max-w-[820px] bg-white p-8 text-[13px] text-ink shadow-[var(--shadow-card)] sm:p-12 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <span className="text-[28px]">
              <TwinoLogo />
            </span>
            <div className="mt-4 space-y-0.5 text-ink-2">
              {s?.seller_name && <p className="font-semibold text-ink">{s.seller_name}</p>}
              {s?.seller_address && <p>{s.seller_address}</p>}
              {[
                s?.seller_ice && `ICE ${s.seller_ice}`,
                s?.seller_rc && `RC ${s.seller_rc}`,
                s?.seller_if && `IF ${s.seller_if}`,
              ]
                .filter(Boolean)
                .join(" · ") && (
                <p>
                  {[
                    s?.seller_ice && `ICE ${s.seller_ice}`,
                    s?.seller_rc && `RC ${s.seller_rc}`,
                    s?.seller_if && `IF ${s.seller_if}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
              {s?.seller_email && <p>{s.seller_email}</p>}
            </div>
          </div>
          <div className="text-right">
            <p className="font-heading text-[26px] font-bold tracking-[-0.03em]">
              {i.status === "void" ? L("Void invoice", "Facture annulée") : L("Invoice", "Facture")}
            </p>
            <p className="font-mono text-[14px]">{i.number}</p>
            <p className="mt-2 text-ink-2">
              {L("Issue date:", "Date d’émission :")} {i.issued_at ? day(i.issued_at) : "—"}
            </p>
            {i.due_at && (
              <p className="text-ink-2">
                {L("Due date:", "Échéance :")} {day(i.due_at)}
              </p>
            )}
          </div>
        </header>

        <section className="mt-10 rounded-[14px] bg-canvas p-5 print:border print:border-mist print:bg-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
            {L("Billed to", "Facturé à")}
          </p>
          <p className="mt-1 text-[15px] font-semibold">{org?.billing_name || org?.name}</p>
          {org?.billing_address && <p className="text-ink-2">{org.billing_address}</p>}
          {org?.billing_ice && <p className="text-ink-2">ICE {org.billing_ice}</p>}
          {org?.billing_email && <p className="text-ink-2">{org.billing_email}</p>}
          {i.period_start && i.period_end && (
            <p className="mt-2 text-ink-2">
              {L("Period:", "Période :")} {day(i.period_start)} – {day(i.period_end)}
            </p>
          )}
        </section>

        <table className="mt-8 w-full">
          <thead>
            <tr className="border-b border-ink text-left text-[11px] uppercase tracking-[0.08em] text-slate">
              <th className="py-2 font-semibold">{L("Description", "Désignation")}</th>
              <th className="py-2 text-right font-semibold">{L("Qty", "Qté")}</th>
              <th className="py-2 text-right font-semibold">{L("Unit excl. VAT", "P.U. HT")}</th>
              <th className="py-2 text-right font-semibold">{L("Total excl. VAT", "Total HT")}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, k) => (
              <tr key={k} className="border-b border-mist">
                <td className="py-2.5 pr-4">{l.label}</td>
                <td className="py-2.5 text-right font-mono tabular-nums">{l.qty}</td>
                <td className="py-2.5 text-right font-mono tabular-nums">
                  {money(l.unit, locale)}
                </td>
                <td className="py-2.5 text-right font-mono tabular-nums">
                  {money(l.qty * l.unit, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-6 w-full max-w-[300px] space-y-1.5 font-mono tabular-nums">
          <p className="flex justify-between">
            <span className="font-sans text-ink-2">{L("Total excl. VAT", "Total HT")}</span>
            {money(Number(i.subtotal), locale)} {i.currency}
          </p>
          <p className="flex justify-between">
            <span className="font-sans text-ink-2">
              {L(`VAT ${Number(i.vat_rate)}%`, `TVA ${Number(i.vat_rate)} %`)}
            </span>
            {money(Number(i.vat), locale)} {i.currency}
          </p>
          <p className="flex justify-between border-t border-ink pt-2 text-[15px] font-semibold">
            <span className="font-sans">{L("Total incl. VAT", "Total TTC")}</span>
            {money(Number(i.total), locale)} {i.currency}
          </p>
          {Number(i.paid) > 0 && (
            <>
              <p className="flex justify-between text-ink-2">
                <span className="font-sans">{L("Paid", "Payé")}</span>
                {money(Number(i.paid), locale)} {i.currency}
              </p>
              <p className="flex justify-between font-semibold">
                <span className="font-sans">{L("Balance due", "Reste à payer")}</span>
                {money(left, locale)} {i.currency}
              </p>
            </>
          )}
        </div>

        {i.notes && <p className="mt-8 text-ink-2">{i.notes}</p>}
        {s?.payment_instructions && i.status === "issued" && (
          <section className="mt-8 border-t border-mist pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
              {L("Payment", "Règlement")}
            </p>
            <p className="mt-1 whitespace-pre-line text-ink-2">{s.payment_instructions}</p>
          </section>
        )}
        {i.status === "paid" && (
          <p className="mt-8 inline-block rounded-full bg-success-soft px-3 py-1 text-[12px] font-semibold text-success-ink">
            {L("Paid", "Payée")}
          </p>
        )}
      </article>
    </main>
  );
}
