import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Copy,
  Crown,
  Link2,
  Mail,
  MessageCircle,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { IconBox } from "@/components/admin/IconBox";
import { Dropdown } from "@/components/admin/Dropdown";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { pillClass, PillKnob } from "@/components/twino/split-cta";
import { toastError, UsageMeter } from "@/components/admin/PlanGate";
import { clearWorkspace, refreshWorkspace, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authenticated/admin/team")({
  head: () => ({ meta: [{ title: "Team - Twino" }] }),
  component: TeamPage,
});

type Member = {
  user_id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  role: "owner" | "admin" | "member";
  created_at: string;
  last_sign_in_at: string | null;
};
type Invite = {
  id: string;
  email: string;
  role: string;
  token: string;
  created_at: string;
  expires_at: string;
};

const ROLES = [
  { value: "owner", label: "Owner", hint: "Everything, incl. plan and billing" },
  { value: "admin", label: "Admin", hint: "Clients, team and settings" },
  { value: "member", label: "Member", hint: "Posts, comments and publishing" },
];

const inviteLink = (token: string) => `${window.location.origin}/join/${token}`;

function TeamPage() {
  const ws = useWorkspace();
  const navigate = useNavigate();
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<{ email: string; token: string } | null>(null);

  const load = useCallback(async () => {
    const [{ data: m, error }, { data: inv }] = await Promise.all([
      supabase.rpc("list_org_members"),
      supabase
        .from("organization_invites")
        .select("id, email, role, token, created_at, expires_at")
        .is("accepted_at", null)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
    ]);
    if (error) toastError(error);
    setMembers((m ?? []) as Member[]);
    setInvites((inv ?? []) as Invite[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { data, error } = await supabase.rpc("invite_member", { _email: email, _role: role });
    setBusy(false);
    if (error) return toastError(error);
    setFresh({ email: email.trim().toLowerCase(), token: data as string });
    setEmail("");
    await Promise.all([load(), refreshWorkspace()]);
  }

  async function changeRole(m: Member, next: string) {
    const { error } = await supabase.rpc("set_member_role", { _user: m.user_id, _role: next });
    if (error) return toastError(error);
    toast.success(`${m.name || m.email} is now ${next === "member" ? "a member" : `an ${next}`}.`);
    await load();
  }

  async function remove(m: Member) {
    const self = m.user_id === ws?.userId;
    const ok = window.confirm(
      self
        ? `Leave ${ws?.org.name}? You'll lose access to its clients.`
        : `Remove ${m.name || m.email} from the workspace?`,
    );
    if (!ok) return;
    const { error } = await supabase.rpc("remove_member", { _user: m.user_id });
    if (error) return toastError(error);
    if (self) {
      clearWorkspace();
      navigate({ to: "/onboarding" });
      return;
    }
    toast.success("Removed from the workspace.");
    await Promise.all([load(), refreshWorkspace()]);
  }

  async function revoke(i: Invite) {
    const { error } = await supabase.rpc("revoke_invite", { _id: i.id });
    if (error) return toastError(error);
    await load();
  }

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Invite link copied.");
    } catch {
      toast.error("Copy failed. Select the link and copy it.");
    }
  };

  const message = (token: string) =>
    `You're invited to join ${ws?.org.name ?? "our workspace"} on Twino. Open this link to create your account: ${inviteLink(token)}`;

  const seatLimit = ws && !ws.org.internal ? ws.plan.members : null;
  const canManage = ws?.isAdmin;

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto space-y-6 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-[2rem] leading-tight tracking-[-0.03em] text-ink">
              Team
            </h1>
            <p className="mt-1 text-[14px] text-slate">
              Everyone who works on {ws?.org.name ?? "this workspace"}. Clients never need an
              account.
            </p>
          </div>
          {ws && !ws.org.internal && (
            <UsageMeter
              className="w-full max-w-[260px]"
              label="Team seats"
              used={members.length}
              limit={seatLimit}
            />
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="rounded-[24px] bg-white p-2 shadow-[var(--shadow-card)] sm:p-3">
            <ul className="divide-y divide-mist">
              {members.map((m) => {
                const self = m.user_id === ws?.userId;
                const editable =
                  canManage && !self && !(ws?.role === "admin" && m.role === "owner");
                return (
                  <li
                    key={m.user_id}
                    className="flex flex-wrap items-center gap-3 px-3 py-3.5 sm:flex-nowrap"
                  >
                    <Avatar m={m} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-ink">
                        {m.name || m.email.split("@")[0]}
                        {self && (
                          <span className="ml-2 text-[12px] font-medium text-slate">You</span>
                        )}
                      </p>
                      <p className="truncate text-[13px] text-slate">
                        {m.email}
                        {m.last_sign_in_at
                          ? ` · active ${new Date(m.last_sign_in_at).toLocaleDateString()}`
                          : " · hasn't signed in yet"}
                      </p>
                    </div>
                    {editable ? (
                      <Dropdown
                        label={`Role for ${m.email}`}
                        value={m.role}
                        onChange={(v) => void changeRole(m, v)}
                        options={ROLES.filter((r) => ws?.role === "owner" || r.value !== "owner")}
                        align="right"
                        className="w-[150px]"
                      />
                    ) : (
                      <RoleTag role={m.role} />
                    )}
                    {(editable ||
                      (self && m.role !== "owner") ||
                      (self && members.filter((x) => x.role === "owner").length > 1)) && (
                      <button
                        onClick={() => void remove(m)}
                        aria-label={self ? "Leave workspace" : `Remove ${m.email}`}
                        title={self ? "Leave workspace" : "Remove"}
                        className="grid h-10 w-10 place-items-center rounded-full text-slate transition-colors hover:bg-danger-soft hover:text-danger-ink"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
              {invites.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center gap-3 px-3 py-3.5 sm:flex-nowrap"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed border-mist text-slate">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink-2">{i.email}</p>
                    <p className="text-[13px] text-slate">
                      Invited as {i.role} · expires {new Date(i.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                  {canManage && (
                    <>
                      <button
                        onClick={() => void copy(inviteLink(i.token))}
                        className="inline-flex h-10 items-center gap-2 rounded-full border border-mist px-4 text-[13px] font-semibold text-ink hover:border-ink"
                      >
                        <Link2 className="h-4 w-4" /> Copy link
                      </button>
                      <button
                        onClick={() => void revoke(i)}
                        aria-label={`Cancel invite for ${i.email}`}
                        className="grid h-10 w-10 place-items-center rounded-full text-slate hover:bg-canvas hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <aside className="space-y-5">
            {canManage ? (
              <form
                onSubmit={invite}
                className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center gap-3">
                  <IconBox icon={UserPlus} tone="coral" />
                  <div className="leading-tight">
                    <h2 className="font-display text-[1.35rem] text-ink">Invite a teammate</h2>
                    <p className="text-[13px] text-slate">They get a private link to join.</p>
                  </div>
                </div>
                <label className="mt-5 block">
                  <span className={M_LABEL}>Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@agency.com"
                    className={cn(M_FIELD, "h-12")}
                  />
                </label>
                <div className="mt-4">
                  <span className={M_LABEL}>Role</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(["member", "admin"] as const).map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => setRole(r)}
                        aria-pressed={role === r}
                        className={cn(
                          "h-11 rounded-full border text-[14px] font-semibold capitalize transition-colors",
                          role === r
                            ? "border-ink bg-ink text-white"
                            : "border-mist text-ink hover:border-ink",
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className={pillClass("coral", "md", "mt-5 w-full")}
                >
                  <span className="tw-pill-label relative">
                    {busy ? "Creating…" : "Create invite"}
                  </span>
                  <PillKnob tone="coral" size="md" icon={UserPlus} busy={busy} />
                </button>

                {fresh && (
                  <div className="tw-note-in mt-5 rounded-[18px] bg-canvas p-4">
                    <p className="text-[13px] font-semibold text-ink">
                      Send this link to {fresh.email}
                    </p>
                    <p className="mt-2 break-all rounded-[10px] bg-white px-3 py-2 font-mono text-[12px] text-ink-2">
                      {inviteLink(fresh.token)}
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void copy(inviteLink(fresh.token))}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-semibold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </button>
                      <a
                        href={`mailto:${fresh.email}?subject=${encodeURIComponent(`Join ${ws?.org.name ?? "us"} on Twino`)}&body=${encodeURIComponent(message(fresh.token))}`}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-mist bg-white text-[13px] font-semibold text-ink"
                      >
                        <Mail className="h-3.5 w-3.5" /> Email
                      </a>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(message(fresh.token))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-mist bg-white text-[13px] font-semibold text-ink"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    </div>
                    <p className="mt-3 text-[12px] text-slate">
                      The link works for 7 days, for this email only.
                    </p>
                  </div>
                )}
              </form>
            ) : (
              <div className="rounded-[24px] bg-white p-6 text-[14px] text-ink-2 shadow-[var(--shadow-card)]">
                Ask an owner or admin to invite people to the workspace.
              </div>
            )}

            <div className="rounded-[24px] bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-slate">
                Who can do what
              </h2>
              <ul className="mt-4 space-y-4">
                {[
                  {
                    r: "owner",
                    t: "Owner",
                    d: "Everything an admin can, plus the plan, billing and other owners.",
                  },
                  {
                    r: "admin",
                    t: "Admin",
                    d: "Adds and archives clients, invites the team, edits workspace settings.",
                  },
                  {
                    r: "member",
                    t: "Member",
                    d: "Creates posts, replies to comments, schedules and publishes.",
                  },
                ].map((x) => (
                  <li key={x.r} className="flex gap-3">
                    <RoleTag role={x.r as Member["role"]} compact />
                    <p className="text-[13px] leading-relaxed text-ink-2">{x.d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Avatar({ m }: { m: Member }) {
  const label = (m.name || m.email).trim();
  const initials = label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return m.avatar_url ? (
    <img src={m.avatar_url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-[14px] font-semibold text-white">
      {initials || "?"}
    </span>
  );
}

function RoleTag({ role, compact }: { role: Member["role"]; compact?: boolean }) {
  const Icon = role === "owner" ? Crown : role === "admin" ? ShieldCheck : User;
  return (
    <span
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold capitalize",
        role === "owner" && "bg-coral-soft text-coral-text",
        role === "admin" && "bg-ink text-white",
        role === "member" && "bg-canvas text-ink-2",
        compact && "w-[92px] justify-center",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {role}
    </span>
  );
}
