import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireMember } from "@/lib/server-auth.server";
import { getPaddle } from "@/lib/paddle/paddle.server";

/**
 * Mint a fresh Paddle customer portal URL. The customer ID is resolved from
 * the signed-in workspace — never accepted from the browser. The URL is
 * temporary and must not be cached.
 */
export const paddlePortalUrl = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ url?: string; error?: string }> => {
    const member = await requireMember({ minRole: "admin" });
    const { data: org, error } = await supabaseAdmin
      .from("organizations")
      .select("paddle_customer_id, paddle_subscription_id")
      .eq("id", member.orgId)
      .single();
    if (error) throw error;
    if (!org?.paddle_customer_id) {
      return { error: "No Paddle customer yet. Pay by card first." };
    }

    const session = await getPaddle().customerPortalSessions.create(
      org.paddle_customer_id,
      org.paddle_subscription_id ? [org.paddle_subscription_id] : [],
    );
    return { url: session.urls.general.overview };
  },
);
