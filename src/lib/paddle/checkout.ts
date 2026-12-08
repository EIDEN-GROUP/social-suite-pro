import { initializePaddle, type Paddle } from "@paddle/paddle-js";
import {
  PADDLE_CLIENT_TOKEN,
  PADDLE_ENVIRONMENT,
  PADDLE_SOLO_DISCOUNT,
  paddlePriceId,
  paddleSoloOnetimePriceId,
  type BillingCycle,
  type PaidPlanCode,
} from "@/lib/paddle/catalog";

export type CheckoutCycle = BillingCycle | "onetime";

/**
 * Browser-side Paddle.js helper. Only the public client token and price IDs
 * live here; provisioning happens in the webhook, never in the success event.
 */

let paddlePromise: Promise<Paddle | undefined> | null = null;

export function getPaddleBrowser(): Promise<Paddle | undefined> {
  if (!PADDLE_CLIENT_TOKEN) return Promise.resolve(undefined);
  if (!paddlePromise) {
    paddlePromise = initializePaddle({
      token: PADDLE_CLIENT_TOKEN,
      environment: PADDLE_ENVIRONMENT,
    }).catch(() => {
      // Allow a retry on the next click instead of caching a failed load.
      paddlePromise = null;
      return undefined;
    });
  }
  return paddlePromise;
}

export type CheckoutInput = {
  plan: PaidPlanCode;
  cycle: CheckoutCycle;
  organizationId: string;
  userId: string;
  email?: string | null;
  /** Solo-only discount code applied to the one-time prepaid price. */
  discountCode?: string | null;
};

export async function openPaddleCheckout(input: CheckoutInput): Promise<void> {
  const onetime = input.cycle === "onetime";
  const priceId =
    input.cycle === "onetime" ? paddleSoloOnetimePriceId() : paddlePriceId(input.plan, input.cycle);
  if (!priceId) throw new Error("Paddle price is not configured for this plan.");
  const paddle = await getPaddleBrowser();
  if (!paddle) throw new Error("Paddle could not load. Check the client token.");

  paddle.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    ...(input.email ? { customer: { email: input.email } } : {}),
    ...(onetime && (input.discountCode ?? PADDLE_SOLO_DISCOUNT)
      ? { discountCode: (input.discountCode ?? PADDLE_SOLO_DISCOUNT) || undefined }
      : {}),
    customData: {
      organizationId: input.organizationId,
      userId: input.userId,
      planCode: input.plan,
      billingCycle: onetime ? "monthly" : input.cycle,
      ...(onetime ? { mode: "prepaid", days: 30 } : {}),
    },
    settings: {
      variant: "one-page",
      successUrl: `${window.location.origin}/admin/billing?checkout=success`,
    },
  });
}
