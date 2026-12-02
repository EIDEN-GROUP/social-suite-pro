import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Internal notification feed (approvals, publishing outcomes, account issues).
 * Scoped to the caller's workspace. Notifications are written by server code (client approval,
 * publishing engine) and read here.
 */

export const listNotifications = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({}).parse(input ?? {}))
  .handler(async () => {
    const member = await (await import("@/lib/server-auth.server")).requireMember();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: items } = await supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("organization_id", member.orgId)
      .order("created_at", { ascending: false })
      .limit(40);

    const unread = (items ?? []).filter((n) => !n.read_at).length;
    return { items: items ?? [], unread };
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const member = await (await import("@/lib/server-auth.server")).requireMember();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("organization_id", member.orgId);
    return { ok: true };
  });

export const markAllNotificationsRead = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({}).parse(input ?? {}))
  .handler(async () => {
    const member = await (await import("@/lib/server-auth.server")).requireMember();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("organization_id", member.orgId)
      .is("read_at", null);
    return { ok: true };
  });
