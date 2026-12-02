import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Twino platform area (EIDEN only): every workspace, its plan and usage,
 * manual invoices and payments, plan requests and billing settings.
 * Each handler checks the caller is a platform admin before using the
 * service-role client.
 */

async function guard() {
  const { userId } = await (await import("@/lib/server-auth.server")).requirePlatformAdmin();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return { userId, db: supabaseAdmin };
}

const PLAN_CODES = ["free", "solo", "studio", "agency", "network"] as const;
const STATUSES = ["trialing", "active", "past_due", "locked", "canceled"] as const;

export type PlatformOrg = {
  id: string;
  name: string;
  slug: string;
  plan_code: string;
  effective_plan: string;
  status: string;
  billing_cycle: string;
  trial_ends_at: string | null;
  current_period_end: string | null;
  extra_rooms: number;
  x_accounts: number;
  founding: boolean;
  internal: boolean;
  phone: string | null;
  created_at: string;
  members: number;
  rooms: number;
  posts_month: number;
  open_requests: number;
  balance: number;
  overdue: boolean;
  renewal_due: boolean; // paid period ended, no newer invoice paid
  mrr: number;
};

export const platformOverview = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({}).parse(input ?? {}))
  .handler(async () => {
    const { db } = await guard();
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [orgs, members, companies, posts, invoices, requests, plans, settings] =
      await Promise.all([
        db.from("organizations").select("*").order("created_at", { ascending: false }),
        db.from("organization_members").select("organization_id"),
        db.from("companies").select("organization_id, archived_at"),
        db.from("posts").select("organization_id").gte("created_at", monthStart.toISOString()),
        db.from("invoices").select("organization_id, status, total, paid, due_at"),
        db.from("plan_requests").select("*").eq("status", "open").order("created_at"),
        db.from("plans").select("*").order("sort"),
        db.from("billing_settings").select("*").maybeSingle(),
      ]);

    const count = <T extends { organization_id: string | null }>(
      rows: T[] | null,
      f?: (r: T) => boolean,
    ) => {
      const m = new Map<string, number>();
      for (const r of rows ?? [])
        if (r.organization_id && (!f || f(r)))
          m.set(r.organization_id, (m.get(r.organization_id) ?? 0) + 1);
      return m;
    };
    const mem = count(members.data);
    const rooms = count(companies.data, (c) => !c.archived_at);
    const pm = count(posts.data);
    const req = count(requests.data);
    const planBy = new Map((plans.data ?? []).map((p) => [p.code, p]));
    const roomPrice = settings.data?.extra_room_mad ?? 79;
    const xPrice = settings.data?.x_account_mad ?? 49;
    const now = Date.now();

    const list: PlatformOrg[] = await Promise.all(
      (orgs.data ?? []).map(async (o) => {
        const inv = (invoices.data ?? []).filter(
          (i) => i.organization_id === o.id && i.status === "issued",
        );
        const balance = inv.reduce((s, i) => s + Number(i.total) - Number(i.paid), 0);
        const overdue = inv.some(
          (i) => i.due_at && new Date(i.due_at).getTime() < now && Number(i.total) > Number(i.paid),
        );
        const trialOver =
          o.status === "trialing" && o.trial_ends_at && new Date(o.trial_ends_at).getTime() < now;
        const effective = o.internal
          ? "network"
          : trialOver || o.status === "canceled"
            ? "free"
            : o.plan_code;
        const plan = planBy.get(o.plan_code);
        const paying = !o.internal && (o.status === "active" || o.status === "past_due");
        const base = (plan?.price_mad ?? 0) + o.extra_rooms * roomPrice + o.x_accounts * xPrice;
        const mrr = paying ? (o.billing_cycle === "yearly" ? (base * 10) / 12 : base) : 0;
        return {
          id: o.id,
          name: o.name,
          slug: o.slug,
          plan_code: o.plan_code,
          effective_plan: effective,
          status: o.status,
          billing_cycle: o.billing_cycle,
          trial_ends_at: o.trial_ends_at,
          current_period_end: o.current_period_end,
          extra_rooms: o.extra_rooms,
          x_accounts: o.x_accounts,
          founding: o.founding,
          internal: o.internal,
          phone: o.phone,
          created_at: o.created_at,
          members: mem.get(o.id) ?? 0,
          rooms: rooms.get(o.id) ?? 0,
          posts_month: pm.get(o.id) ?? 0,
          open_requests: req.get(o.id) ?? 0,
          balance,
          overdue,
          renewal_due:
            o.status === "active" &&
            !o.internal &&
            !!o.current_period_end &&
            new Date(o.current_period_end).getTime() < now,
          mrr,
        };
      }),
    );

    return {
      orgs: list,
      requests: requests.data ?? [],
      plans: plans.data ?? [],
      settings: settings.data ?? null,
    };
  });

export const platformOrg = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { db } = await guard();
    const [
      { data: org },
      { data: members },
      { data: clients },
      { data: invoices },
      { data: payments },
      { data: requests },
      { data: usage },
    ] = await Promise.all([
      db.from("organizations").select("*").eq("id", data.id).single(),
      db
        .from("organization_members")
        .select("user_id, role, created_at")
        .eq("organization_id", data.id),
      db
        .from("companies")
        .select("id, name, slug, archived_at, created_at")
        .eq("organization_id", data.id)
        .order("created_at"),
      db
        .from("invoices")
        .select("*")
        .eq("organization_id", data.id)
        .order("created_at", { ascending: false }),
      db
        .from("payments")
        .select("*")
        .eq("organization_id", data.id)
        .order("received_at", { ascending: false }),
      db
        .from("plan_requests")
        .select("*")
        .eq("organization_id", data.id)
        .order("created_at", { ascending: false }),
      db.rpc("org_storage_bytes", { _org: data.id }),
    ]);
    if (!org) throw new Error("Workspace not found.");
    const people = await Promise.all(
      (members ?? []).map(async (m) => {
        const { data: u } = await db.auth.admin.getUserById(m.user_id);
        return {
          ...m,
          email: u.user?.email ?? "",
          name: (u.user?.user_metadata?.full_name as string | undefined) ?? null,
          last_sign_in_at: u.user?.last_sign_in_at ?? null,
        };
      }),
    );
    return {
      org,
      members: people,
      clients: clients ?? [],
      invoices: invoices ?? [],
      payments: payments ?? [],
      requests: requests ?? [],
      storage_bytes: Number(usage ?? 0),
    };
  });

export const platformUpdateOrg = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        id: z.string().uuid(),
        plan_code: z.enum(PLAN_CODES).optional(),
        status: z.enum(STATUSES).optional(),
        billing_cycle: z.enum(["monthly", "yearly"]).optional(),
        trial_ends_at: z.string().datetime().nullable().optional(),
        current_period_end: z.string().datetime().nullable().optional(),
        extra_rooms: z.number().int().min(0).max(500).optional(),
        x_accounts: z.number().int().min(0).max(100).optional(),
        founding: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { db } = await guard();
    const { id, ...patch } = data;
    const { error } = await db.from("organizations").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const lineSchema = z.object({
  label: z.string().trim().min(1).max(200),
  qty: z.number().min(0).max(10_000),
  unit: z.number().min(-1_000_000).max(1_000_000),
});

export const platformCreateInvoice = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        orgId: z.string().uuid(),
        lines: z.array(lineSchema).min(1).max(20),
        vatRate: z.number().min(0).max(100),
        periodStart: z.string().date().nullable().optional(),
        periodEnd: z.string().date().nullable().optional(),
        dueDays: z.number().int().min(0).max(120).default(7),
        notes: z.string().max(2000).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { db, userId } = await guard();
    const round = (n: number) => Math.round(n * 100) / 100;
    const subtotal = round(data.lines.reduce((s, l) => s + l.qty * l.unit, 0));
    if (subtotal <= 0) throw new Error("The invoice total must be above zero.");
    const vat = round((subtotal * data.vatRate) / 100);
    const { data: number, error: nErr } = await db.rpc("next_invoice_number");
    if (nErr) throw new Error(nErr.message);
    const now = new Date();
    const { data: inv, error } = await db
      .from("invoices")
      .insert({
        organization_id: data.orgId,
        number: number as string,
        status: "issued",
        currency: "MAD",
        lines: data.lines,
        subtotal,
        vat_rate: data.vatRate,
        vat,
        total: round(subtotal + vat),
        paid: 0,
        period_start: data.periodStart ?? null,
        period_end: data.periodEnd ?? null,
        issued_at: now.toISOString(),
        due_at: new Date(now.getTime() + data.dueDays * 864e5).toISOString(),
        notes: data.notes ?? null,
        created_by: userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { invoice: inv };
  });

export const platformVoidInvoice = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { db } = await guard();
    const { data: inv } = await db.from("invoices").select("paid").eq("id", data.id).single();
    if (Number(inv?.paid ?? 0) > 0)
      throw new Error("This invoice has payments. Record a refund instead of voiding it.");
    const { error } = await db.from("invoices").update({ status: "void" }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/**
 * Records a manual payment. With an invoice it is applied to it (paid when
 * covered). When the workspace has nothing left to pay and was past due or
 * locked, it goes back to active.
 */
export const platformRecordPayment = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        orgId: z.string().uuid(),
        invoiceId: z.string().uuid().nullable().optional(),
        amount: z.number().positive().max(10_000_000),
        method: z.enum(["transfer", "cash", "wafacash", "cheque", "card", "other"]),
        reference: z.string().max(200).nullable().optional(),
        receivedAt: z.string().datetime().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { db, userId } = await guard();
    if (data.invoiceId) {
      const { data: inv } = await db.from("invoices").select("*").eq("id", data.invoiceId).single();
      if (!inv || inv.organization_id !== data.orgId)
        throw new Error("Invoice not found for this workspace.");
      if (inv.status !== "issued") throw new Error("Only open invoices take payments.");
    }
    const { error } = await db.from("payments").insert({
      organization_id: data.orgId,
      invoice_id: data.invoiceId ?? null,
      amount: data.amount,
      method: data.method,
      reference: data.reference ?? null,
      received_at: data.receivedAt ?? new Date().toISOString(),
      recorded_by: userId,
    });
    if (error) throw new Error(error.message);

    if (data.invoiceId) {
      const { data: inv } = await db
        .from("invoices")
        .select("total, paid")
        .eq("id", data.invoiceId)
        .single();
      const paid = Math.round((Number(inv!.paid) + data.amount) * 100) / 100;
      await db
        .from("invoices")
        .update({ paid, status: paid >= Number(inv!.total) ? "paid" : "issued" })
        .eq("id", data.invoiceId);
    }

    // A fully paid invoice that covers a period starts (or extends) the subscription.
    let periodEnd: string | null = null;
    if (data.invoiceId) {
      const { data: inv } = await db
        .from("invoices")
        .select("status, period_end")
        .eq("id", data.invoiceId)
        .single();
      if (inv?.status === "paid" && inv.period_end) periodEnd = inv.period_end;
    }

    const { data: open } = await db
      .from("invoices")
      .select("total, paid")
      .eq("organization_id", data.orgId)
      .eq("status", "issued");
    const due = (open ?? []).reduce((s, i) => s + Number(i.total) - Number(i.paid), 0);
    const { data: org } = await db
      .from("organizations")
      .select("status, current_period_end")
      .eq("id", data.orgId)
      .single();
    const patch: { status?: string; current_period_end?: string } = {};
    if (due <= 0 && ["trialing", "past_due", "locked", "canceled"].includes(org?.status ?? "")) {
      patch.status = "active";
    }
    if (periodEnd && (!org?.current_period_end || periodEnd > org.current_period_end)) {
      patch.current_period_end = periodEnd;
    }
    if (Object.keys(patch).length) {
      await db.from("organizations").update(patch).eq("id", data.orgId);
    }
    return { ok: true, due };
  });

export const platformHandleRequest = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), status: z.enum(["done", "declined"]) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { db } = await guard();
    const { error } = await db
      .from("plan_requests")
      .update({ status: data.status, handled_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const platformSaveSettings = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        extra_room_mad: z.number().int().min(0).max(100_000),
        x_account_mad: z.number().int().min(0).max(100_000),
        vat_rate: z.number().min(0).max(100),
        trial_days: z.number().int().min(0).max(90),
        founding_discount_pct: z.number().int().min(0).max(100),
        payment_instructions: z.string().max(3000).nullable(),
        seller_name: z.string().max(200).nullable(),
        seller_address: z.string().max(500).nullable(),
        seller_ice: z.string().max(40).nullable(),
        seller_rc: z.string().max(60).nullable(),
        seller_if: z.string().max(40).nullable(),
        seller_email: z.string().max(200).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { db } = await guard();
    const { error } = await db.from("billing_settings").update(data).eq("id", true);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Invoice for the printable page: the workspace's own (RLS) or any, for EIDEN. */
export const platformGetInvoice = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { db } = await guard();
    const { data: inv } = await db.from("invoices").select("*").eq("id", data.id).maybeSingle();
    if (!inv) throw new Error("Invoice not found.");
    const [{ data: org }, { data: settings }] = await Promise.all([
      db.from("organizations").select("*").eq("id", inv.organization_id).single(),
      db.from("billing_settings").select("*").maybeSingle(),
    ]);
    return { invoice: inv, org, settings };
  });
