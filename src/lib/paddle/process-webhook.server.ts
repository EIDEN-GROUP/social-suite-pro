import { EventName } from "@paddle/paddle-node-sdk";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { isPaidPlanCode, planFromPriceId, type BillingCycle } from "@/lib/paddle/catalog";
import type { PaddleWebhookEvent } from "@/lib/paddle/verify-webhook.server";

/**
 * Webhook processing. Called only after signature verification.
 *
 * Paddle is the source of truth: every subscription event upserts our local
 * mirror and updates the workspace's effective plan/status. Events are
 * deduplicated by event_id and ordered by occurred_at so retries and
 * out-of-order deliveries can't downgrade a newer state.
 */

const SUBSCRIPTION_EVENTS = new Set<string>([
  EventName.SubscriptionCreated,
  EventName.SubscriptionUpdated,
  EventName.SubscriptionCanceled,
  EventName.SubscriptionPastDue,
  EventName.SubscriptionPaused,
  EventName.SubscriptionResumed,
  EventName.SubscriptionActivated,
  EventName.SubscriptionTrialing,
]);

/** Paddle's webhook JSON is snake_case; it is not the SDK's camelCase entity. */
type SubscriptionLike = {
  id: string;
  customer_id: string;
  status: "active" | "canceled" | "past_due" | "paused" | "trialing";
  custom_data: Record<string, unknown> | null;
  billing_cycle?: { interval: string; frequency: number } | null;
  current_billing_period?: { ends_at: string } | null;
  next_billed_at?: string | null;
  scheduled_change?: { action: string; effective_at: string } | null;
  items?: Array<{ price?: { id?: string } | null }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function orgStatus(status: SubscriptionLike["status"]): string {
  switch (status) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
      return "past_due";
    case "paused":
    case "canceled":
      return status;
  }
}

function cycleOf(sub: SubscriptionLike, fallback: BillingCycle | null): BillingCycle {
  if (fallback) return fallback;
  return sub.billing_cycle?.interval === "year" && sub.billing_cycle.frequency === 1
    ? "yearly"
    : "monthly";
}

export async function processPaddleEvent(event: PaddleWebhookEvent): Promise<void> {
  const eventId = event.eventId;
  const eventType = event.eventType;
  const occurredAt = event.occurredAt;

  // Idempotency ledger: the same event ID arrives on every Paddle retry.
  const { data: inserted, error: dedupeError } = await supabaseAdmin
    .from("paddle_webhook_events")
    .upsert(
      { event_id: eventId, event_type: eventType },
      { onConflict: "event_id", ignoreDuplicates: true },
    )
    .select("event_id");
  if (dedupeError) throw dedupeError;
  if (!inserted?.length) return; // already processed

  try {
    if (eventType === EventName.TransactionCompleted) {
      await processPrepaidTransaction(event.data);
      return;
    }
    if (!SUBSCRIPTION_EVENTS.has(eventType)) return;

    const sub = event.data as unknown as SubscriptionLike;
    const data = sub.custom_data ?? {};
    const rawOrgId = typeof data.organizationId === "string" ? data.organizationId : "";
    if (!UUID.test(rawOrgId)) {
      console.warn(`[paddle] subscription ${sub.id} has no valid organizationId in custom_data`);
      return;
    }

    const priceId = sub.items?.[0]?.price?.id ?? "";
    const fromPrice = priceId ? planFromPriceId(priceId) : null;
    const rawPlan = typeof data.planCode === "string" ? data.planCode : "";
    const planCode = isPaidPlanCode(rawPlan) ? rawPlan : (fromPrice?.plan ?? null);
    if (!planCode) {
      console.warn(`[paddle] cannot map price ${priceId} to a Twino plan`);
      return;
    }
    const rawCycle = typeof data.billingCycle === "string" ? data.billingCycle : "";
    const cycle: BillingCycle =
      rawCycle === "monthly" || rawCycle === "yearly"
        ? rawCycle
        : (fromPrice?.cycle ?? cycleOf(sub, null));

    const { error } = await supabaseAdmin.rpc("paddle_upsert_subscription", {
      p_subscription_id: sub.id,
      p_organization_id: rawOrgId,
      p_customer_id: sub.customer_id,
      p_price_id: priceId || null,
      p_plan_code: planCode,
      p_billing_cycle: cycle,
      p_status: orgStatus(sub.status),
      p_paddle_status: sub.status,
      p_current_period_end: sub.current_billing_period?.ends_at ?? sub.next_billed_at ?? null,
      p_scheduled_change_action: sub.scheduled_change?.action ?? null,
      p_scheduled_change_effective_at: sub.scheduled_change?.effective_at ?? null,
      p_custom_data: data as unknown as Json,
      p_event_at: occurredAt,
    });
    if (error) throw error;
  } catch (error) {
    // A failed event must not stay marked as processed, or Paddle's retry is
    // silently skipped. Remove the ledger row and let the retry run.
    await supabaseAdmin.from("paddle_webhook_events").delete().eq("event_id", eventId);
    throw error;
  }
}

type TransactionLike = {
  id: string;
  customer_id: string;
  custom_data: Record<string, unknown> | null;
};

/**
 * One-time "prepaid month" purchase: grant plan access for N days with no
 * Paddle subscription. Idempotent on the transaction ID.
 */
async function processPrepaidTransaction(raw: unknown): Promise<void> {
  const txn = raw as TransactionLike;
  const data = txn.custom_data ?? {};
  if (data.mode !== "prepaid") return;

  const rawOrgId = typeof data.organizationId === "string" ? data.organizationId : "";
  const rawPlan = typeof data.planCode === "string" ? data.planCode : "";
  const days = Number(data.days);
  if (!UUID.test(rawOrgId) || !isPaidPlanCode(rawPlan) || !Number.isFinite(days) || days <= 0) {
    console.warn(`[paddle] prepaid transaction ${txn.id} is missing valid custom_data`);
    return;
  }

  const { error } = await supabaseAdmin.rpc("paddle_grant_prepaid", {
    p_transaction_id: txn.id,
    p_organization_id: rawOrgId,
    p_plan_code: rawPlan,
    p_days: Math.round(days),
    p_customer_id: txn.customer_id ?? null,
    p_event_at: new Date().toISOString(),
  });
  if (error) throw error;
}
