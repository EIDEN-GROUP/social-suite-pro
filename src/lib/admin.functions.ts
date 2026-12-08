import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Bootstraps the single studio superadmin without email confirmation.
 * Only works while no superadmin exists yet (the studio is "unclaimed").
 * Creates the account already-confirmed via the service-role admin API,
 * so sign-in works immediately regardless of the project's email settings.
 */
export const signUpStudioAdmin = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        email: z.string().email().max(255),
        password: z.string().min(8).max(128),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { count } = await supabaseAdmin
      .from("user_roles")
      .select("*", { count: "exact", head: true })
      .eq("role", "superadmin");
    if ((count ?? 0) > 0) throw new Error("The studio account already exists. Please sign in.");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (createErr || !created.user)
      throw new Error(createErr?.message ?? "Failed to create studio account");

    // The DB trigger assigns superadmin to the first user atomically (advisory
    // lock). If a concurrent request won the race, this user got no role - so
    // roll it back instead of creating a second superadmin.
    const { data: existing } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", created.user.id)
      .eq("role", "superadmin")
      .maybeSingle();

    if (!existing) {
      const { count: afterCount } = await supabaseAdmin
        .from("user_roles")
        .select("*", { count: "exact", head: true })
        .eq("role", "superadmin");
      if ((afterCount ?? 0) > 0) {
        // Someone else claimed the studio first - undo our user.
        await supabaseAdmin.auth.admin.deleteUser(created.user.id);
        throw new Error("The studio account already exists. Please sign in.");
      }
      const { error: roleErr } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: created.user.id, role: "superadmin" });
      if (roleErr) {
        await supabaseAdmin.auth.admin.deleteUser(created.user.id);
        throw new Error(roleErr.message);
      }
    }

    return { user_id: created.user.id };
  });

/** Platform admins work inside Twino's internal workspace. */
async function joinInternalWorkspace(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: has } = await supabaseAdmin
    .from("organization_members")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (has) return;
  const { data: org } = await supabaseAdmin
    .from("organizations")
    .select("id")
    .eq("internal", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (org) {
    await supabaseAdmin
      .from("organization_members")
      .insert({ organization_id: org.id, user_id: userId, role: "admin" });
  }
}

export const createSuperadmin = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        email: z.string().email().max(255),
        password: z.string().min(8).max(128),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    // Server functions are publicly reachable; must verify the caller is an
    // existing platform admin before creating accounts with the service-role client.
    await (await import("@/lib/server-auth.server")).requirePlatformAdmin();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Check if a user with this email already exists
    const { data: users } = await supabaseAdmin.auth.admin.listUsers();
    const existing = users?.users.find((u) => u.email === data.email);

    if (existing) {
      // User exists - just ensure the superadmin role is present
      const { data: hasRole } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", existing.id)
        .eq("role", "superadmin")
        .maybeSingle();
      if (hasRole) throw new Error("This user is already a superadmin.");

      const { error: roleErr } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: existing.id, role: "superadmin" });
      if (roleErr) throw new Error(roleErr.message);
      await joinInternalWorkspace(existing.id);

      return { user_id: existing.id, created: false };
    }

    // Create new user
    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (createErr || !created?.user) throw new Error(createErr?.message ?? "Failed to create user");

    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: created.user.id, role: "superadmin" });
    if (roleErr) {
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      throw new Error(roleErr.message);
    }

    await joinInternalWorkspace(created.user.id);
    return { user_id: created.user.id, created: true };
  });
