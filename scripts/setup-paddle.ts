/**
 * One-time Paddle sandbox setup: catalog, client token, webhook destination.
 * Safe to re-run: existing products/prices/token/destination are reused.
 * Values are written directly to the gitignored .env, never printed.
 *
 *   node --env-file=.env --import tsx scripts/setup-paddle.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Environment, Paddle } from "@paddle/paddle-node-sdk";

type PlanSeed = {
  code: "solo" | "studio" | "agency" | "network";
  name: string;
  eur: number;
};

const PLANS: PlanSeed[] = [
  { code: "solo", name: "Solo", eur: 24 },
  { code: "studio", name: "Studio", eur: 79 },
  { code: "agency", name: "Agency", eur: 169 },
  { code: "network", name: "Network", eur: 299 },
];

const EVENTS = [
  "subscription.activated",
  "subscription.canceled",
  "subscription.created",
  "subscription.past_due",
  "subscription.paused",
  "subscription.resumed",
  "subscription.trialing",
  "subscription.updated",
  "transaction.completed",
  "transaction.payment_failed",
] as const;

const apiKey = process.env.PADDLE_API_KEY;
if (!apiKey) {
  console.error("Set PADDLE_API_KEY in .env first (sandbox key starts with pdl_sdbx_).");
  process.exit(1);
}

const environment =
  process.env.PADDLE_ENV === "production" ? Environment.production : Environment.sandbox;
const paddle = new Paddle(apiKey, { environment });
console.log(
  `Paddle environment: ${environment === Environment.sandbox ? "sandbox" : "production"}`,
);

const updates: Record<string, string> = {};

// --- products and prices ----------------------------------------------------
const existing = await paddle.products.list().next();
for (const plan of PLANS) {
  const productName = `Twino ${plan.name}`;
  let product = existing.find((p) => p.name === productName);
  if (!product) {
    product = await paddle.products.create({
      name: productName,
      taxCategory: "saas",
      description: `Twino ${plan.name} workspace - pay per client room.`,
    });
    console.log(`Created product: ${productName}`);
  } else {
    console.log(`Reusing product: ${productName}`);
  }

  for (const cycle of ["monthly", "yearly"] as const) {
    const name = cycle === "monthly" ? "Monthly" : "Yearly (2 months free)";
    const amount = String((cycle === "yearly" ? plan.eur * 10 : plan.eur) * 100);
    const found = (product.prices ?? []).find((price) => {
      const interval = price.billingCycle?.interval;
      const frequency = price.billingCycle?.frequency;
      return cycle === "monthly"
        ? interval === "month" && frequency === 1
        : interval === "year" && frequency === 1;
    });
    const price =
      found ??
      (await paddle.prices.create({
        productId: product.id,
        name,
        description: `Twino ${plan.name} ${cycle} - EUR, excl. VAT`,
        unitPrice: { amount, currencyCode: "EUR" },
        billingCycle:
          cycle === "monthly"
            ? { interval: "month", frequency: 1 }
            : { interval: "year", frequency: 1 },
      }));
    updates[`VITE_PADDLE_PRICE_${plan.code.toUpperCase()}_${cycle.toUpperCase()}`] = price.id;
  }

  // Optional: a one-time Solo price + Solo-only discount for a single-use card
  // test. Gated so normal production runs never create test pricing.
  if (plan.code === "solo" && process.env.PADDLE_CREATE_PREPAID_TEST === "1") {
    const oneTime =
      (product.prices ?? []).find((price) => !price.billingCycle) ??
      (await paddle.prices.create({
        productId: product.id,
        name: "One month prepaid",
        description: "Twino Solo - one month prepaid, no renewal",
        unitPrice: { amount: String(plan.eur * 100), currencyCode: "EUR" },
      }));
    updates.VITE_PADDLE_PRICE_SOLO_ONETIME = oneTime.id;

    const code = process.env.PADDLE_DISCOUNT_CODE || "TWINOTEST1";
    const percent = process.env.PADDLE_DISCOUNT_PERCENT || "95.84";
    const discounts = await paddle.discounts.list().next();
    if (!discounts.some((discount) => discount.code === code)) {
      await paddle.discounts.create({
        description: `Solo one-time test - ${percent}% off`,
        type: "percentage",
        amount: percent,
        code,
        enabledForCheckout: true,
        recur: false,
        usageLimit: 5,
        restrictTo: [oneTime.id],
      });
      console.log(`Created Solo-only discount code: ${code}`);
    } else {
      console.log(`Reusing Solo-only discount code: ${code}`);
    }
    updates.VITE_PADDLE_SOLO_DISCOUNT = code;
    updates.VITE_PADDLE_ONETIME_SOLO = "1";
  }
}

// --- client token -----------------------------------------------------------
const tokens = await paddle.clientTokens.list().next();
if (!tokens.some((t) => t.token === process.env.VITE_PADDLE_CLIENT_TOKEN)) {
  const token = await paddle.clientTokens.create({
    name: "Twino web client",
    description: "Public token for the Twino checkout and price preview",
  });
  updates.VITE_PADDLE_CLIENT_TOKEN = token.token;
  console.log("Created a new client-side token.");
} else {
  console.log("Reusing the existing client-side token.");
}

// --- webhook destination ----------------------------------------------------
const base = process.env.PADDLE_WEBHOOK_BASE_URL;
if (base) {
  const destination = `${base.replace(/\/$/, "")}/api/paddle/webhook`;
  const list = await paddle.notificationSettings.list();
  const settings = Array.isArray(list) ? list : await list.next();
  if (settings.some((s) => s.destination === destination)) {
    console.log("Reusing the existing webhook destination.");
  } else {
    const created = await paddle.notificationSettings.create({
      description: `Twino ${environment === Environment.sandbox ? "sandbox" : "live"} webhook`,
      type: "url",
      destination,
      subscribedEvents: [...EVENTS],
      trafficSource: "all",
    });
    updates.PADDLE_WEBHOOK_SECRET = created.endpointSecretKey;
    console.log("Created a new webhook destination.");
  }
}

// --- write .env without echoing values -------------------------------------
// Production writes to .env.live so sandbox IDs in .env are never overwritten.
const envPath = new URL(
  environment === Environment.production ? "../.env.live" : "../.env",
  import.meta.url,
);
let text = existsSync(envPath)
  ? readFileSync(envPath, "utf8")
  : "# Live Paddle environment. Fill PADDLE_API_KEY and the public URL first.\n";
for (const [key, value] of Object.entries(updates)) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped}=.*$`, "m");
  if (pattern.test(text)) text = text.replace(pattern, `${key}=${value}`);
  else text = `${text.replace(/\s*$/, "")}\n${key}=${value}\n`;
}
writeFileSync(envPath, text);

const target = environment === Environment.production ? ".env.live" : ".env";
console.log(
  `Wrote ${Object.keys(updates).length} value(s) to ${target}: ${Object.keys(updates).join(", ") || "none"}`,
);
console.log("Restart the dev server so VITE_* values are re-inlined.");
