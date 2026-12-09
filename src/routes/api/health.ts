import { createFileRoute } from "@tanstack/react-router";

/**
 * Lightweight liveness endpoint for Docker, Nginx and uptime monitors.
 * Deliberately does not touch Supabase, so a database hiccup cannot restart
 * the app container. Readiness of external services is monitored separately.
 */
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          {
            ok: true,
            app: "twino",
            service: "web",
            uptime: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
          },
          { headers: { "cache-control": "no-store" } },
        ),
    },
  },
});
