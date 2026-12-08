import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paddle signs `${ts}:${rawBody}` with HMAC-SHA256 and the destination secret.
 * We verify it ourselves instead of using the SDK helper because the helper
 * hard-codes a 5-second tolerance, which rejects delayed simulator deliveries
 * and retries. Replay protection comes from the event-ID ledger.
 */

export type PaddleWebhookEvent = {
  eventId: string;
  eventType: string;
  occurredAt: string;
  data: unknown;
};

function toleranceSeconds(): number {
  const raw = Number(process.env.PADDLE_WEBHOOK_TOLERANCE_SECONDS);
  return Number.isFinite(raw) && raw > 0 ? raw : 300;
}

export function verifyPaddleWebhook(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): PaddleWebhookEvent | null {
  const fields = signatureHeader.split(";").map((part) => part.trim());
  const tsValue = fields.find((part) => part.startsWith("ts="))?.slice(3);
  const signatures = fields.filter((part) => part.startsWith("h1=")).map((part) => part.slice(3));

  if (!tsValue || !signatures.length || !/^\d+$/.test(tsValue)) return null;
  const ts = Number(tsValue);
  if (Math.abs(Date.now() / 1000 - ts) > toleranceSeconds()) return null;

  const expected = createHmac("sha256", secret).update(`${tsValue}:${rawBody}`).digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const valid = signatures.some((signature) => {
    const actual = Buffer.from(signature);
    return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
  });
  if (!valid) return null;

  let parsed: {
    event_id?: unknown;
    event_type?: unknown;
    occurred_at?: unknown;
    data?: unknown;
  };
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (typeof parsed.event_id !== "string" || typeof parsed.event_type !== "string") return null;

  return {
    eventId: parsed.event_id,
    eventType: parsed.event_type,
    occurredAt:
      typeof parsed.occurred_at === "string" ? parsed.occurred_at : new Date().toISOString(),
    data: parsed.data,
  };
}
