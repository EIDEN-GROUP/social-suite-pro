import { Environment, Paddle } from "@paddle/paddle-node-sdk";

/**
 * Server-only Paddle client. Secrets are read inside the function: on some
 * runtimes env is bound per request, not at module load.
 */

let cached: { key: string; paddle: Paddle } | null = null;

export function getPaddle(): Paddle {
  const key = process.env.PADDLE_API_KEY;
  if (!key) throw new Error("PADDLE_API_KEY is not set.");
  const env =
    process.env.PADDLE_ENV === "production" ? Environment.production : Environment.sandbox;
  if (!cached || cached.key !== key) {
    cached = { key, paddle: new Paddle(key, { environment: env }) };
  }
  return cached.paddle;
}

export function getPaddleWebhookSecret(): string {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret) throw new Error("PADDLE_WEBHOOK_SECRET is not set.");
  return secret;
}
