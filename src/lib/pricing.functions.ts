import { createServerFn } from "@tanstack/react-start";
import type { Plan } from "@/lib/workspace";

export type PublicPricing = {
  plans: Plan[];
  settings: {
    extra_room_mad: number;
    extra_room_eur: number;
    x_account_mad: number;
    x_account_eur: number;
    trial_days: number;
    founding_discount_pct: number;
  } | null;
};

/** Public plans and add-on prices for the /pricing page (no login, no seller details). */
export const getPublicPricing = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicPricing> => {
    // Plain REST: both tables are readable with the public key, and this avoids
    // creating a supabase-js client (and its realtime socket) during SSR.
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return { plans: [], settings: null };
    const get = async <T>(path: string): Promise<T | null> => {
      const res = await fetch(`${url}/rest/v1/${path}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      return res.ok ? ((await res.json()) as T) : null;
    };
    const [plans, settings] = await Promise.all([
      get<Plan[]>("plans?select=*&public=eq.true&order=sort"),
      get<NonNullable<PublicPricing["settings"]>[]>(
        "billing_settings?select=extra_room_mad,extra_room_eur,x_account_mad,x_account_eur,trial_days,founding_discount_pct&limit=1",
      ),
    ]);
    return {
      plans: (plans ?? []) as Plan[],
      settings: settings?.[0] ?? null,
    };
  },
);
