/** Public mapping between Twino plans and Paddle price IDs. */

export type PaidPlanCode = "solo" | "studio" | "agency" | "network";
export type BillingCycle = "monthly" | "yearly";

const PRICE_ENV: Record<PaidPlanCode, Record<BillingCycle, string>> = {
  solo: {
    monthly: "VITE_PADDLE_PRICE_SOLO_MONTHLY",
    yearly: "VITE_PADDLE_PRICE_SOLO_YEARLY",
  },
  studio: {
    monthly: "VITE_PADDLE_PRICE_STUDIO_MONTHLY",
    yearly: "VITE_PADDLE_PRICE_STUDIO_YEARLY",
  },
  agency: {
    monthly: "VITE_PADDLE_PRICE_AGENCY_MONTHLY",
    yearly: "VITE_PADDLE_PRICE_AGENCY_YEARLY",
  },
  network: {
    monthly: "VITE_PADDLE_PRICE_NETWORK_MONTHLY",
    yearly: "VITE_PADDLE_PRICE_NETWORK_YEARLY",
  },
};

export const PAID_PLANS: PaidPlanCode[] = ["solo", "studio", "agency", "network"];

export function isPaidPlanCode(code: string): code is PaidPlanCode {
  return PAID_PLANS.includes(code as PaidPlanCode);
}

const env = import.meta.env as unknown as Record<string, string | undefined>;

/** Solo prepaid test mode: a one-time price + Solo-only discount code. */
export const PADDLE_ONETIME_SOLO = env.VITE_PADDLE_ONETIME_SOLO === "1";
export const PADDLE_SOLO_DISCOUNT = env.VITE_PADDLE_SOLO_DISCOUNT || "";

export function paddleSoloOnetimePriceId(): string | null {
  return env.VITE_PADDLE_PRICE_SOLO_ONETIME || null;
}

export function paddlePriceId(plan: PaidPlanCode, cycle: BillingCycle): string | null {
  return env[PRICE_ENV[plan][cycle]] || null;
}

export function planFromPriceId(priceId: string): {
  plan: PaidPlanCode;
  cycle: BillingCycle;
} | null {
  for (const plan of PAID_PLANS) {
    for (const cycle of ["monthly", "yearly"] as const) {
      if (paddlePriceId(plan, cycle) === priceId) return { plan, cycle };
    }
  }
  return null;
}

export const PADDLE_CLIENT_TOKEN = env.VITE_PADDLE_CLIENT_TOKEN || "";
export const PADDLE_ENVIRONMENT: "sandbox" | "production" =
  env.VITE_PADDLE_ENV === "production" ? "production" : "sandbox";

/** Prices in EUR, excl. VAT — mirrors `plans.price_eur` in Supabase. */
export const PADDLE_BASE_EUR: Record<PaidPlanCode, number> = {
  solo: 24,
  studio: 79,
  agency: 169,
  network: 299,
};

/** Yearly is ten months' price, matching the existing app's 2-months-free rule. */
export function eurPrice(plan: PaidPlanCode, cycle: BillingCycle): number {
  return cycle === "yearly" ? PADDLE_BASE_EUR[plan] * 10 : PADDLE_BASE_EUR[plan];
}
