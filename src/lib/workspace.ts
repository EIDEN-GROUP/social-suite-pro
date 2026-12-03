import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Locale } from "@/lib/i18n";

/**
 * The signed-in user's workspace (agency), its plan and usage. Loaded once by
 * the studio gate and shared by every screen; call refreshWorkspace() after a
 * change (new client, invite, plan update).
 */

/** Workspace name typed at sign-up, kept until the email is confirmed. */
export const PENDING_KEY = "twino_pending_workspace";
/** Invite token being accepted, kept across sign-up / email confirmation. */
export const INVITE_KEY = "twino_pending_invite";

export type Organization = Database["public"]["Tables"]["organizations"]["Row"];
export type Plan = Database["public"]["Tables"]["plans"]["Row"];
export type BillingSettings = Database["public"]["Tables"]["billing_settings"]["Row"];
export type OrgRole = "owner" | "admin" | "member";

export type Usage = {
  effective_plan: string;
  room_limit: number | null;
  rooms_used: number;
  rooms_archived: number;
  members: number;
  pending_invites: number;
  posts_this_month: number;
  storage_bytes: number;
};

export type Workspace = {
  userId: string;
  org: Organization;
  role: OrgRole;
  isAdmin: boolean; // owner or admin
  isPlatformAdmin: boolean; // Twino platform owner (EIDEN)
  plan: Plan; // the plan in force right now (an expired trial counts as Free)
  plans: Plan[];
  usage: Usage;
  billing: BillingSettings | null;
  trialDaysLeft: number | null;
};

type State = {
  status: "idle" | "loading" | "ready" | "none" | "error";
  ws: Workspace | null;
  error?: string;
};

let state: State = { status: "idle", ws: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let inflight: Promise<Workspace | null> | null = null;

export async function loadWorkspace(force = false): Promise<Workspace | null> {
  if (!force && state.status === "ready") return state.ws;
  if (inflight) return inflight;
  if (state.status !== "ready") {
    state = { ...state, status: "loading" };
    emit();
  }
  inflight = (async () => {
    try {
      const { data: s } = await supabase.auth.getSession();
      const user = s.session?.user;
      if (!user) {
        state = { status: "none", ws: null };
        return null;
      }
      const { data: m } = await supabase
        .from("organization_members")
        .select("organization_id, role")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!m) {
        state = { status: "none", ws: null };
        return null;
      }
      const [{ data: org }, { data: plans }, { data: usage }, { data: billing }, { data: roles }] =
        await Promise.all([
          supabase.from("organizations").select("*").eq("id", m.organization_id).single(),
          supabase.from("plans").select("*").order("sort"),
          supabase.rpc("my_org_usage"),
          supabase.from("billing_settings").select("*").maybeSingle(),
          supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "superadmin"),
        ]);
      if (!org) throw new Error("Workspace not found.");
      const u = (usage ?? {}) as Usage;
      const allPlans = (plans ?? []) as Plan[];
      const plan =
        allPlans.find((p) => p.code === (u.effective_plan ?? org.plan_code)) ??
        allPlans.find((p) => p.code === org.plan_code)!;
      const role = m.role as OrgRole;
      const trialDaysLeft =
        org.status === "trialing" && org.trial_ends_at
          ? Math.max(0, Math.ceil((new Date(org.trial_ends_at).getTime() - Date.now()) / 864e5))
          : null;
      const ws: Workspace = {
        userId: user.id,
        org,
        role,
        isAdmin: role === "owner" || role === "admin",
        isPlatformAdmin: (roles ?? []).length > 0,
        plan,
        plans: allPlans,
        usage: u,
        billing: billing ?? null,
        trialDaysLeft,
      };
      state = { status: "ready", ws };
      return ws;
    } catch (e) {
      state = { status: "error", ws: state.ws, error: (e as Error).message };
      return state.ws;
    } finally {
      inflight = null;
      emit();
    }
  })();
  return inflight;
}

export const refreshWorkspace = () => loadWorkspace(true);

export function clearWorkspace() {
  state = { status: "idle", ws: null };
  emit();
}

export function useWorkspace(): Workspace | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state.ws,
    () => null,
  );
}

/* ------------------------------------------------------------------ */
/* Plan errors from the database / server, turned into plain language. */
/* ------------------------------------------------------------------ */

const CODES = [
  "PLAN_LIMIT_ROOMS",
  "PLAN_LIMIT_MEMBERS",
  "PLAN_LIMIT_POSTS",
  "PLAN_FEATURE",
  "ROOM_PAUSED",
  "WORKSPACE_LOCKED",
  "LAST_OWNER",
] as const;
export type PlanCode = (typeof CODES)[number];

/** Returns { code, message } when the error is a plan/limit error, else null. */
export function planError(err: unknown): { code: PlanCode; message: string } | null {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : (err as { message?: string })?.message;
  if (!raw) return null;
  for (const code of CODES) {
    const i = raw.indexOf(code + ":");
    if (i >= 0) return { code, message: raw.slice(i + code.length + 1).trim() };
  }
  return null;
}

/** French wording for the plan/limit messages raised by the database and server. */
const FR_PLAN_MESSAGES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [
    /^your plan includes (\d+) client room/i,
    (m) =>
      `Votre abonnement inclut ${m[1]} ${m[1] === "1" ? "espace client" : "espaces clients"}. Archivez un client ou changez d’abonnement pour en ajouter un.`,
  ],
  [
    /^your plan includes (\d+) team seat/i,
    (m) =>
      `Votre abonnement inclut ${m[1]} ${m[1] === "1" ? "place" : "places"} dans l’équipe. Passez à Studio pour une équipe illimitée.`,
  ],
  [
    /^the Free plan includes (\d+) posts a month/i,
    (m) =>
      `L’abonnement Free inclut ${m[1]} publications par mois. Changez d’abonnement pour publier sans limite.`,
  ],
  [
    /^scheduling and publishing start on the Solo plan/i,
    () => "La programmation et la publication commencent avec l’abonnement Solo.",
  ],
  [
    /^analytics start on the Solo plan/i,
    () => "Les statistiques commencent avec l’abonnement Solo.",
  ],
  [
    /^two-step approval starts on the Studio plan/i,
    () => "La validation en deux étapes commence avec l’abonnement Studio.",
  ],
  [
    /^the monthly client report starts on the Studio plan/i,
    () => "Le rapport client mensuel commence avec l’abonnement Studio.",
  ],
  [
    /^your logo on review links is part of the Agency plan/i,
    () => "Votre logo sur les liens de validation fait partie de l’abonnement Agency.",
  ],
  [
    /^this client room is paused/i,
    () =>
      "Cet espace client est en pause. Archivez un autre client ou changez d’abonnement pour le rouvrir.",
  ],
  [
    /^this workspace is read-only until the account is settled/i,
    () => "Cet espace de travail est en lecture seule jusqu’au règlement du compte.",
  ],
  [
    /^a workspace needs at least one owner/i,
    () => "Un espace de travail doit garder au moins un propriétaire.",
  ],
];

/** Strips internal codes from an error message for display (in French when asked). */
export function friendlyError(err: unknown, locale: Locale = "en"): string {
  const p = planError(err);
  if (p) {
    if (locale === "fr") {
      for (const [re, fr] of FR_PLAN_MESSAGES) {
        const m = p.message.match(re);
        if (m) return fr(m);
      }
    }
    return p.message;
  }
  return err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err);
}

export const formatBytes = (n: number, locale: Locale = "en") => {
  const fr = locale === "fr";
  return n < 1024 ** 2
    ? `${Math.round(n / 1024)} ${fr ? "Ko" : "KB"}`
    : n < 1024 ** 3
      ? `${fr ? (n / 1024 ** 2).toFixed(1).replace(".", ",") : (n / 1024 ** 2).toFixed(1)} ${fr ? "Mo" : "MB"}`
      : `${fr ? String(Number((n / 1024 ** 3).toFixed(2))).replace(".", ",") : Number((n / 1024 ** 3).toFixed(2))} ${fr ? "Go" : "GB"}`;
};

/** Amount in dirhams with a space between thousands: 1 290 MAD. */
export const mad = (n: number) =>
  `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0MAD`;
