// @lovable.dev/vite-tanstack-config already includes the following - do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

/** Vercel stays the default; the VPS Docker image sets NITRO_PRESET=node-server. */
const nitroPreset = process.env.NITRO_PRESET || "vercel";
const isVercel = nitroPreset === "vercel";

export default defineConfig({
  // Allow the Tailscale Funnel hostname to reach the local dev server so
  // Paddle sandbox checkout and webhook delivery work over public HTTPS.
  vite: {
    server: {
      allowedHosts: [
        "macbook-pro-m5-max.tail17d4b9.ts.net",
        "marouanes-macbook-pro.tail17d4b9.ts.net",
      ],
    },
  },
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: isVercel
    ? {
        preset: "vercel",
        // 'vercel' is a valid Nitro preset option but isn't declared in the
        // wrapper's published types yet; it's still passed through at build time.
        // @ts-expect-error - known gap in @lovable.dev/vite-tanstack-config types
        vercel: { entryFormat: "node" },
        output: {
          dir: ".vercel/output",
          serverDir: ".vercel/output/functions/__server.func",
          publicDir: ".vercel/output/static",
        },
      }
    : {
        preset: nitroPreset,
        output: { dir: ".output" },
      },
});
