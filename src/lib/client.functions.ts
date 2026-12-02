import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Company, Post, Highlight } from "@/lib/types";

/**
 * Client-facing server functions. Clients are NOT Supabase Auth users -
 * each company has a shared `client_password`. These functions validate
 * that password server-side and use the service-role client to read/write,
 * so the database stays locked down to anonymous traffic.
 */

function normalizePost(row: Record<string, unknown>): Post {
  return {
    ...(row as unknown as Post),
    extra_media: Array.isArray(row.extra_media) ? (row.extra_media as string[]) : [],
    post_url: typeof row.post_url === "string" ? (row.post_url as string) : null,
    posted_at: typeof row.posted_at === "string" ? (row.posted_at as string) : null,
  };
}

/** Returns the company row (incl. client_password) or null after validating. */
async function authCompany(slug: string, password: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: company } = await supabaseAdmin
    .from("companies")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!company) return { supabaseAdmin, company: null as null };
  if ((company as Company).client_password !== password) {
    return { supabaseAdmin, company: null as null };
  }
  return { supabaseAdmin, company: company as Company };
}

/**
 * What the review room is allowed to show for this client, from the agency's
 * workspace: paused/locked rooms, two-step approval, the Free badge and the
 * agency's own logo on Agency plans.
 */
export type RoomInfo = {
  open: boolean;
  reason: "paused" | "locked" | null;
  twoStep: boolean;
  badge: boolean;
  agency: { name: string; logo_url: string | null; brand_color: string | null } | null;
};

async function roomInfo(
  supabaseAdmin: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"],
  company: { id: string; organization_id?: string | null },
): Promise<RoomInfo> {
  const orgId = company.organization_id;
  if (!orgId) return { open: true, reason: null, twoStep: false, badge: false, agency: null };
  const [{ data: org }, { data: planCode }, { data: live }] = await Promise.all([
    supabaseAdmin
      .from("organizations")
      .select("name, status, internal, two_step, logo_url, brand_color")
      .eq("id", orgId)
      .maybeSingle(),
    supabaseAdmin.rpc("org_effective_plan", { _org: orgId }),
    supabaseAdmin.rpc("company_is_live", { _company: company.id }),
  ]);
  const { data: plan } = await supabaseAdmin
    .from("plans")
    .select("badge, two_step, white_label")
    .eq("code", (planCode as string) ?? "free")
    .maybeSingle();
  const internal = Boolean(org?.internal);
  const locked = org?.status === "locked";
  const reason = locked ? "locked" : live === false ? "paused" : null;
  return {
    open: !reason,
    reason,
    twoStep: Boolean(org?.two_step && (internal || plan?.two_step)),
    badge: !internal && Boolean(plan?.badge),
    agency:
      org && !internal && plan?.white_label
        ? { name: org.name, logo_url: org.logo_url, brand_color: org.brand_color }
        : null,
  };
}

const CLOSED = "This review room is paused. Your agency has been notified.";

function publicCompany(c: Company): Company {
  // Strip the password before it ever leaves the server.
  const { client_password: _omit, ...rest } = c;
  return rest as Company;
}

export type CompanyBranding = {
  name: string;
  accent_color: string;
  logo_url: string | null;
  profile_pic_url: string | null;
};

/**
 * Public, password-free branding for a workspace slug so the login screen can
 * greet the client in their own colours and logo before they authenticate.
 * Returns only safe display fields - never the password or any content.
 */
export const getCompanyBranding = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ slug: z.string().min(1).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: company } = await supabaseAdmin
      .from("companies")
      .select("id, organization_id, name, accent_color, logo_url, profile_pic_url")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!company) return { branding: null, room: null };
    const room = await roomInfo(supabaseAdmin, company);
    const { id: _id, organization_id: _org, ...branding } = company;
    return { branding: branding as CompanyBranding, room };
  });

export const getClientWorkspace = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        password: z.string().min(1).max(255),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin, company } = await authCompany(data.slug, data.password);
    if (!company) throw new Error("Wrong password, or that workspace doesn't exist.");
    const room = await roomInfo(supabaseAdmin, company);
    if (!room.open) throw new Error(CLOSED);

    const [{ data: posts }, { data: highlights }] = await Promise.all([
      supabaseAdmin.from("posts").select("*").eq("company_id", company.id).order("position"),
      supabaseAdmin.from("highlights").select("*").eq("company_id", company.id).order("position"),
    ]);

    // Two-step approval: the client only sees posts the team already signed off
    // (posts the client decided earlier stay visible).
    const visible = (posts ?? []).filter(
      (p) => !room.twoStep || p.team_approved_at != null || p.status !== "pending",
    );

    return {
      company: publicCompany(company),
      posts: visible.map((p) => normalizePost(p as Record<string, unknown>)),
      highlights: (highlights ?? []) as Highlight[],
      room,
    };
  });

export type ClientSnapshot = {
  followers: number | null;
  posts: number;
  published: number;
  handles: Array<{ platform: string; username: string | null; followers: number | null }>;
};

const SNAPSHOT_TTL_MS = 5 * 60_000;
const snapshotCache = new Map<string, { at: number; value: ClientSnapshot }>();

/**
 * A light insights snapshot for the client approval room header: live follower
 * counts for connected Instagram / Facebook / LinkedIn (company page) accounts,
 * plus content totals. Cached per company for a few minutes so approving posts
 * doesn't hammer the provider APIs.
 */
export const getClientSnapshot = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        password: z.string().min(1).max(255),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<ClientSnapshot> => {
    const { supabaseAdmin, company } = await authCompany(data.slug, data.password);
    if (!company) throw new Error("Session expired. Please sign in again.");

    const cached = snapshotCache.get(company.id);
    if (cached && Date.now() - cached.at < SNAPSHOT_TTL_MS) return cached.value;

    const [{ data: posts }, { data: accounts }] = await Promise.all([
      supabaseAdmin.from("posts").select("status").eq("company_id", company.id),
      supabaseAdmin
        .from("social_accounts")
        .select("platform,status,username,connected_account_id,external_account_id")
        .eq("company_id", company.id)
        .eq("status", "connected"),
    ]);

    const postRows = (posts ?? []) as { status: string }[];
    const connected = (accounts ?? []) as Array<{
      platform: string;
      username: string | null;
      connected_account_id: string;
      external_account_id: string | null;
    }>;

    const handles: ClientSnapshot["handles"] = [];
    let followerTotal = 0;
    let hasFollowers = false;

    try {
      const { getAccountStats } = await import("@/lib/publishing/composio.server");
      for (const a of connected) {
        if (!["instagram", "facebook", "linkedin"].includes(a.platform)) continue;
        const stats = await getAccountStats({
          companyId: company.id,
          platform: a.platform as "instagram" | "facebook" | "linkedin",
          connectedAccountId: a.connected_account_id,
          externalAccountId: a.external_account_id,
        });
        handles.push({
          platform: a.platform,
          username: a.username ?? stats?.username ?? null,
          followers: stats?.followers ?? null,
        });
        if (stats?.followers != null) {
          followerTotal += stats.followers;
          hasFollowers = true;
        }
      }
    } catch {
      /* provider unavailable - still return content totals */
    }

    const value: ClientSnapshot = {
      followers: hasFollowers ? followerTotal : null,
      posts: postRows.length,
      published: postRows.filter((p) => p.status === "posted").length,
      handles,
    };
    snapshotCache.set(company.id, { at: Date.now(), value });
    return value;
  });

export const clientDecide = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        password: z.string().min(1).max(255),
        postId: z.string().uuid(),
        status: z.enum(["approved", "rejected"]),
        comment: z.string().max(2000).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin, company } = await authCompany(data.slug, data.password);
    if (!company) throw new Error("Session expired. Please sign in again.");
    const room = await roomInfo(supabaseAdmin, company);
    if (!room.open) throw new Error(CLOSED);

    if (data.status === "rejected" && !data.comment?.trim()) {
      throw new Error("A comment is required when rejecting a post.");
    }

    // Ensure the post belongs to this company before touching it.
    const { data: post } = await supabaseAdmin
      .from("posts")
      .select("id, company_id, status, content_version, team_approved_at")
      .eq("id", data.postId)
      .maybeSingle();
    if (!post || post.company_id !== company.id) {
      throw new Error("That post is not part of this workspace.");
    }
    if (post.status === "posted") {
      throw new Error("This post is already published.");
    }
    if (room.twoStep && post.team_approved_at == null && post.status === "pending") {
      throw new Error("That post is not part of this workspace.");
    }

    const { error } = await supabaseAdmin
      .from("posts")
      .update({
        status: data.status,
        client_comment: data.comment?.trim() || null,
        decided_at: new Date().toISOString(),
        // Snapshot the version the client approved; publishing verifies it matches.
        approved_content_version: data.status === "approved" ? post.content_version : null,
        publish_state: null,
      })
      .eq("id", data.postId);
    if (error) throw new Error(error.message);

    // Notify the internal team (deduped per post+version+decision).
    await supabaseAdmin.from("notifications").upsert(
      {
        type: data.status === "approved" ? "approval_received" : "changes_requested",
        title:
          data.status === "approved"
            ? `${company.name} approved a post`
            : `${company.name} requested changes`,
        body: data.comment?.trim() || null,
        company_id: company.id,
        post_id: data.postId,
        link: `/admin/companies/${company.slug}`,
        dedupe_key: `${data.status}:${data.postId}:${post.content_version}`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    );

    return { ok: true };
  });

/* ----------------------------------------------------------------
 * Pinned comments (post_comments). Clients read and add comments
 * through these, after the room password check.
 * ---------------------------------------------------------------- */

export type PostComment = {
  id: string;
  post_id: string;
  parent_id: string | null;
  author: "client" | "studio";
  author_name: string | null;
  body: string;
  x: number | null;
  y: number | null;
  media_index: number;
  resolved: boolean;
  resolved_at: string | null;
  created_at: string;
};

/** Missing table (migration not run yet) shows up as this code; we treat it as "no comments". */
const isMissingTable = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /post_comments/.test(e.message ?? ""));

export const clientListComments = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        password: z.string().min(1).max(255),
        postId: z.string().uuid(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin, company } = await authCompany(data.slug, data.password);
    if (!company) throw new Error("Session expired. Please sign in again.");
    const { data: rows, error } = await supabaseAdmin
      .from("post_comments")
      .select("*")
      .eq("post_id", data.postId)
      .eq("company_id", company.id)
      .order("created_at", { ascending: true });
    if (error) {
      if (isMissingTable(error)) return { comments: [] as PostComment[], available: false };
      throw new Error(error.message);
    }
    return { comments: (rows ?? []) as PostComment[], available: true };
  });

export const clientAddComment = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        slug: z.string().min(1).max(80),
        password: z.string().min(1).max(255),
        postId: z.string().uuid(),
        body: z.string().trim().min(1).max(2000),
        x: z.number().min(0).max(1).nullable().optional(),
        y: z.number().min(0).max(1).nullable().optional(),
        mediaIndex: z.number().int().min(0).max(30).optional(),
        parentId: z.string().uuid().nullable().optional(),
        authorName: z.string().trim().max(80).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin, company } = await authCompany(data.slug, data.password);
    if (!company) throw new Error("Session expired. Please sign in again.");
    if (!(await roomInfo(supabaseAdmin, company)).open) throw new Error(CLOSED);
    const { data: post } = await supabaseAdmin
      .from("posts")
      .select("id, company_id")
      .eq("id", data.postId)
      .maybeSingle();
    if (!post || post.company_id !== company.id) {
      throw new Error("That post is not part of this workspace.");
    }
    const { data: row, error } = await supabaseAdmin
      .from("post_comments")
      .insert({
        post_id: data.postId,
        company_id: company.id,
        parent_id: data.parentId ?? null,
        author: "client",
        author_name: data.authorName || company.name,
        body: data.body,
        x: data.parentId ? null : (data.x ?? null),
        y: data.parentId ? null : (data.y ?? null),
        media_index: data.mediaIndex ?? 0,
      })
      .select("*")
      .single();
    if (error) {
      if (isMissingTable(error))
        throw new Error("Comments are not switched on yet for this studio.");
      throw new Error(error.message);
    }
    return { comment: row as PostComment };
  });
