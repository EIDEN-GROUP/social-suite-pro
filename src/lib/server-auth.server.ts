import { getRequest } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";

/**
 * Server-function guards.
 *
 * Server functions are publicly reachable RPC endpoints - a client-side route
 * guard protects the UI, not the endpoint. Any handler that touches the
 * service-role client (which bypasses RLS) MUST call one of these first, and
 * must scope every query to the workspace they return.
 *
 *   requireMember()          signed-in user who belongs to a workspace
 *   requireCompany(id)       ...and that client belongs to their workspace
 *   requirePlatformAdmin()   Twino platform owner (EIDEN superadmin)
 *
 * Server-only: imports here are dynamic so nothing node/secret-y is pulled
 * into the client bundle.
 */

export type OrgRole = "owner" | "admin" | "member";
export type PlanFeature = "publishing" | "analytics" | "two_step" | "client_report" | "white_label";

export type Member = {
  userId: string;
  orgId: string;
  role: OrgRole;
  plan: string; // effective plan code
  internal: boolean;
  status: string;
};

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** Verifies the bearer token and returns the caller's user id. */
export async function requireUser(): Promise<{ userId: string }> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase server environment is not configured.");

  const request = getRequest();
  const authHeader = request?.headers?.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) throw new Error("Unauthorized");

  const [{ createClient }, { default: ws }] = await Promise.all([
    import("@supabase/supabase-js"),
    import("ws"),
  ]);

  const client = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    realtime: { transport: ws as unknown as typeof WebSocket },
  });

  const { data, error } = await client.auth.getClaims(token);
  const userId = data?.claims?.sub as string | undefined;
  if (error || !userId) throw new Error("Unauthorized");
  return { userId };
}

/** Twino platform owner only (EIDEN). Used by the /platform area. */
export async function requirePlatformAdmin(): Promise<{ userId: string }> {
  const { userId } = await requireUser();
  const db = await admin();
  const { data: role } = await db
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "superadmin")
    .maybeSingle();
  if (!role) throw new Error("Forbidden");
  return { userId };
}

const RANK: Record<OrgRole, number> = { member: 0, admin: 1, owner: 2 };

/** Signed-in member of a workspace, optionally with a minimum role. */
export async function requireMember(
  opts: { minRole?: OrgRole; write?: boolean } = {},
): Promise<Member> {
  const { userId } = await requireUser();
  const db = await admin();
  const { data: m, error: memberError } = await db
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", userId)
    .maybeSingle();
  // A failed lookup is not "no workspace": say what happened instead of misleading the user.
  if (memberError) throw new Error(memberError.message);
  if (!m) throw new Error("You are not part of a workspace yet.");
  const role = m.role as OrgRole;
  if (opts.minRole && RANK[role] < RANK[opts.minRole]) {
    throw new Error("Only workspace owners and admins can do that.");
  }
  const [{ data: org }, { data: plan }] = await Promise.all([
    db.from("organizations").select("status, internal").eq("id", m.organization_id).single(),
    db.rpc("org_effective_plan", { _org: m.organization_id }),
  ]);
  if (opts.write && org?.status === "locked") {
    throw new Error("WORKSPACE_LOCKED: this workspace is read-only until the account is settled.");
  }
  return {
    userId,
    orgId: m.organization_id,
    role,
    plan: (plan as string) ?? "free",
    internal: Boolean(org?.internal),
    status: org?.status ?? "active",
  };
}

/** Throws unless the member's current plan includes the feature. */
export async function requireFeature(member: Member, feature: PlanFeature) {
  if (member.internal) return;
  const db = await admin();
  const { data: plan } = await db.from("plans").select("*").eq("code", member.plan).single();
  if (!plan || !(plan as Record<string, unknown>)[feature]) {
    const label: Record<PlanFeature, string> = {
      publishing: "Scheduling and publishing start on the Solo plan.",
      analytics: "Analytics start on the Solo plan.",
      two_step: "Two-step approval starts on the Studio plan.",
      client_report: "The monthly client report starts on the Studio plan.",
      white_label: "Your logo on review links is part of the Agency plan.",
    };
    throw new Error(`PLAN_FEATURE: ${label[feature]}`);
  }
}

/** Member whose workspace owns the given client. */
export async function requireCompany(
  companyId: string,
  opts: { minRole?: OrgRole; write?: boolean; feature?: PlanFeature } = {},
): Promise<Member> {
  const member = await requireMember(opts);
  const db = await admin();
  const { data: company } = await db
    .from("companies")
    .select("organization_id")
    .eq("id", companyId)
    .maybeSingle();
  if (!company || company.organization_id !== member.orgId) throw new Error("Client not found.");
  if (opts.feature) await requireFeature(member, opts.feature);
  return member;
}

/** Throws "not found" unless the row's organization_id is the member's. */
export function assertSameOrg(
  member: Member,
  row: { organization_id?: string | null } | null,
  what = "Item",
) {
  if (!row || row.organization_id !== member.orgId) throw new Error(`${what} not found.`);
}

/** @deprecated kept for older imports: studio actions now need a workspace member. */
export async function requireSuperadmin(): Promise<{ userId: string }> {
  return requirePlatformAdmin();
}
