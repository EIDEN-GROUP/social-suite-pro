import { createFileRoute } from "@tanstack/react-router";
import { getPaddleWebhookSecret } from "@/lib/paddle/paddle.server";
import { processPaddleEvent } from "@/lib/paddle/process-webhook.server";
import { verifyPaddleWebhook } from "@/lib/paddle/verify-webhook.server";

/**
 * Paddle notification destination. Paddle only counts a 2xx returned within
 * 5 seconds as delivered; everything else is retried. Never parse the body
 * before verifying — the signature covers the exact raw bytes.
 */
export const Route = createFileRoute("/api/paddle/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const signature = request.headers.get("paddle-signature") ?? "";
        if (!raw || !signature) {
          return Response.json({ error: "Missing signature or body" }, { status: 400 });
        }

        const event = verifyPaddleWebhook(raw, signature, getPaddleWebhookSecret());
        if (!event) {
          return Response.json({ error: "Invalid signature" }, { status: 401 });
        }

        try {
          await processPaddleEvent(event);
          return Response.json({ received: true });
        } catch (error) {
          console.error("[paddle] webhook failed", error);
          // Any non-2xx tells Paddle to retry. The event-ID ledger makes the
          // retry safe even if the first attempt partially wrote state.
          return Response.json({ error: "Webhook processing failed" }, { status: 500 });
        }
      },
    },
  },
});
