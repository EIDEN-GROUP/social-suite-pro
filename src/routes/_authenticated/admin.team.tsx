import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  IcChat,
  IcCopy,
  IcCrown,
  IcLink,
  IcMail,
  IcMember,
  IcShield,
  IcTrash,
  IcUserPlus,
} from "@/components/admin/StudioIcons";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Dropdown } from "@/components/admin/Dropdown";
import { M_FIELD, M_LABEL } from "@/components/admin/Modal";
import { toastError } from "@/components/admin/PlanGate";
import artBadge from "@/assets/twino/art/ws-agency.webp";
import artBubbles from "@/assets/twino/art/ws-approval.webp";
import { clearWorkspace, refreshWorkspace, useWorkspace } from "@/lib/workspace";
import { intlTag, useL, useLocale, type Locale } from "@/lib/i18n";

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

const ROLES = (L: <T>(en: T, fr: T) => T) => [
  {
    value: "owner",
    label: L("Owner", "Propriétaire"),
    hint: L("Everything, incl. plan and billing", "Tout, y compris abonnement et facturation"),
  },
  {
    value: "admin",
    label: "Admin",
    hint: L("Clients, team and settings", "Clients, équipe et paramètres"),
  },
  {
    value: "member",
    label: L("Member", "Membre"),
    hint: L("Posts, comments and publishing", "Publications, commentaires et publication"),
  },
];

const roleName = (role: string, locale: Locale) =>
  locale === "fr"
    ? role === "owner"
      ? "propriétaire"
      : role === "member"
        ? "membre"
        : role
    : role;

const inviteLink = (token: string) => `${window.location.origin}/join/${token}`;

function TeamPage() {
  const ws = useWorkspace();
  const navigate = useNavigate();
  const L = useL();
  const locale = useLocale();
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
    toast.success(
      L(
        `${m.name || m.email} is now ${next === "member" ? "a member" : `an ${next}`}.`,
        `${m.name || m.email} est maintenant ${roleName(next, "fr")}.`,
      ),
    );
    await load();
  }

  async function remove(m: Member) {
    const self = m.user_id === ws?.userId;
    const ok = window.confirm(
      self
        ? L(
            `Leave ${ws?.org.name}? You'll lose access to its clients.`,
            `Quitter ${ws?.org.name} ? Vous perdrez l’accès à ses clients.`,
          )
        : L(
            `Remove ${m.name || m.email} from the workspace?`,
            `Retirer ${m.name || m.email} de l’espace de travail ?`,
          ),
    );
    if (!ok) return;
    const { error } = await supabase.rpc("remove_member", { _user: m.user_id });
    if (error) return toastError(error);
    if (self) {
      clearWorkspace();
      navigate({ to: "/onboarding" });
      return;
    }
    toast.success(L("Removed from the workspace.", "Retiré de l’espace de travail."));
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
      toast.success(L("Invite link copied.", "Lien d’invitation copié."));
    } catch {
      toast.error(
        L(
          "Copy failed. Select the link and copy it.",
          "La copie a échoué. Sélectionnez le lien et copiez-le.",
        ),
      );
    }
  };

  const message = (token: string) =>
    L(
      `You're invited to join ${ws?.org.name ?? "our workspace"} on Twino. Open this link to create your account: ${inviteLink(token)}`,
      `Vous êtes invité à rejoindre ${ws?.org.name ?? "notre espace de travail"} sur Twino. Ouvrez ce lien pour créer votre compte : ${inviteLink(token)}`,
    );

  const seatLimit = ws && !ws.org.internal ? ws.plan.members : null;
  const canManage = ws?.isAdmin;

  const owners = members.filter((x) => x.role === "owner").length;

  return (
    <main className="studio-page min-h-screen pb-16">
      <div className="studio-body mx-auto max-w-[1180px] space-y-5 pt-7">
        {/* hero */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#D8F1E2] p-6 sm:p-8">
          <img
            src={artBadge}
            alt=""
            aria-hidden
            className="pointer-events-none absolute -bottom-10 right-6 hidden h-[230px] rotate-[8deg] md:block lg:right-12"
            onError={(e) => (e.currentTarget.style.display = "none")}
          />
          <div className="relative max-w-[640px]">
            <p className="text-[13px] text-ink-2">{L("Team", "Équipe")}</p>
            <h1 className="mt-2 font-display text-[2.6rem] leading-none tracking-[-0.045em] text-ink sm:text-[3.2rem]">
              {ws?.org.name ?? L("Your team", "Votre équipe")}
            </h1>
            <p className="mt-3 max-w-[480px] text-[15px] leading-relaxed text-ink-2">
              {L(
                "Everyone who prepares, checks and publishes your clients’ posts. Clients never need an account.",
                "Tous ceux qui préparent, relisent et publient les publications de vos clients. Vos clients n’ont jamais besoin de compte.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex -space-x-2.5">
                {members.slice(0, 5).map((m) => (
                  <span key={m.user_id} className="rounded-full ring-[3px] ring-[#D8F1E2]">
                    <Avatar m={m} />
                  </span>
                ))}
                {members.length > 5 && (
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[13px] font-semibold text-ink ring-[3px] ring-[#D8F1E2]">
                    +{members.length - 5}
                  </span>
                )}
              </div>
              <p className="text-[14px] text-ink">
                <span className="font-display text-[1.6rem] tabular-nums tracking-[-0.03em]">
                  {members.length}
                </span>
                <span className="text-ink-2">
                  {" "}
                  {seatLimit != null
                    ? L(
                        `of ${seatLimit} seat${seatLimit === 1 ? "" : "s"}`,
                        `sur ${seatLimit} place${seatLimit === 1 ? "" : "s"}`,
                      )
                    : members.length === 1
                      ? L("teammate", "membre")
                      : L("teammates", "membres")}
                  {invites.length > 0 &&
                    L(
                      ` · ${invites.length} invited`,
                      ` · ${invites.length} ${invites.length === 1 ? "invité" : "invités"}`,
                    )}
                </span>
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* members */}
          <section className="grid content-start gap-3 sm:grid-cols-2">
            {members.map((m) => {
              const self = m.user_id === ws?.userId;
              const editable = canManage && !self && !(ws?.role === "admin" && m.role === "owner");
              const tone = ROLE_TONE[m.role];
              return (
                <article
                  key={m.user_id}
                  className="flex flex-col rounded-[24px] p-5 transition-transform duration-300 hover:-translate-y-0.5"
                  style={{ background: tone.bg }}
                >
                  <div className="flex items-start gap-3">
                    <Avatar m={m} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-semibold text-ink">
                        {m.name || m.email.split("@")[0]}
                        {self && (
                          <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-ink-2">
                            {L("You", "Vous")}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[13px] text-ink-2">{m.email}</p>
                      <p className="mt-0.5 text-[12px] text-ink-2/80">
                        {m.last_sign_in_at
                          ? L(
                              `Active ${new Date(m.last_sign_in_at).toLocaleDateString(intlTag(locale))}`,
                              `Actif le ${new Date(m.last_sign_in_at).toLocaleDateString(intlTag(locale))}`,
                            )
                          : L("Hasn't signed in yet", "Pas encore connecté")}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-2">
                    {editable ? (
                      <Dropdown
                        label={L(`Role for ${m.email}`, `Rôle de ${m.email}`)}
                        value={m.role}
                        onChange={(v) => void changeRole(m, v)}
                        options={ROLES(L).filter(
                          (r) => ws?.role === "owner" || r.value !== "owner",
                        )}
                        className="w-[150px]"
                      />
                    ) : (
                      <RoleTag role={m.role} />
                    )}
                    {(editable || (self && m.role !== "owner") || (self && owners > 1)) && (
                      <button
                        onClick={() => void remove(m)}
                        aria-label={
                          self
                            ? L("Leave workspace", "Quitter l’espace de travail")
                            : L(`Remove ${m.email}`, `Retirer ${m.email}`)
                        }
                        title={
                          self
                            ? L("Leave workspace", "Quitter l’espace de travail")
                            : L("Remove", "Retirer")
                        }
                        className="grid h-10 w-10 place-items-center rounded-full bg-white/70 text-ink-2 transition-colors hover:bg-danger-soft hover:text-danger-ink"
                      >
                        <IcTrash className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

            {invites.map((i) => (
              <article
                key={i.id}
                className="flex flex-col rounded-[24px] border-2 border-dashed border-ink/15 bg-white/60 p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-canvas text-ink-2">
                    <IcMail className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-ink">{i.email}</p>
                    <p className="text-[13px] text-ink-2">
                      {L(
                        `Invited as ${i.role} · expires ${new Date(i.expires_at).toLocaleDateString(intlTag(locale))}`,
                        `Invité comme ${roleName(i.role, "fr")} · expire le ${new Date(i.expires_at).toLocaleDateString(intlTag(locale))}`,
                      )}
                    </p>
                  </div>
                </div>
                {canManage && (
                  <div className="mt-5 flex items-center justify-between gap-2">
                    <button
                      onClick={() => void copy(inviteLink(i.token))}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-semibold text-white transition-colors hover:bg-coral-strong"
                    >
                      <IcLink className="h-4 w-4" /> {L("Copy link", "Copier le lien")}
                    </button>
                    <button
                      onClick={() => void revoke(i)}
                      aria-label={L(
                        `Cancel invite for ${i.email}`,
                        `Annuler l’invitation de ${i.email}`,
                      )}
                      className="grid h-10 w-10 place-items-center rounded-full text-ink-2 hover:bg-canvas hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </article>
            ))}
          </section>

          <aside className="space-y-5">
            {canManage ? (
              <form
                onSubmit={invite}
                className="relative overflow-hidden rounded-[26px] bg-[#FFF0EB] p-6 sm:p-7"
              >
                <img
                  src={artBubbles}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-3 h-[78px]"
                  onError={(e) => (e.currentTarget.style.display = "none")}
                />
                <div className="relative pr-[130px]">
                  <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">
                    {L("Invite a teammate", "Inviter un membre")}
                  </h2>
                  <p className="mt-0.5 text-[13.5px] text-ink-2">
                    {L(
                      "They get a private link to join.",
                      "La personne reçoit un lien privé pour vous rejoindre.",
                    )}
                  </p>
                </div>
                <label className="relative mt-6 block">
                  <span className={M_LABEL}>{L("Email", "E-mail")}</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={L("name@agency.com", "nom@agence.ma")}
                    className={cn(M_FIELD, "h-12 border-transparent bg-white")}
                  />
                </label>
                <div className="relative mt-4">
                  <span className={M_LABEL}>{L("Role", "Rôle")}</span>
                  <div className="grid grid-cols-2 gap-2 rounded-full bg-white p-1">
                    {(["member", "admin"] as const).map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => setRole(r)}
                        aria-pressed={role === r}
                        className={cn(
                          "h-10 rounded-full text-[14px] font-medium capitalize transition-colors",
                          role === r ? "bg-ink text-white" : "text-ink hover:bg-canvas",
                        )}
                      >
                        {r === "member" ? L("member", "membre") : r}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="tw-plan-cta tw-cta-solid relative mt-5"
                  style={{ ["--accent" as string]: "var(--color-coral-strong)" }}
                >
                  <span>
                    {busy ? L("Creating…", "Création…") : L("Create invite", "Créer l’invitation")}
                  </span>
                  <span className="tw-plan-knob" aria-hidden>
                    <IcUserPlus className="h-4 w-4" />
                  </span>
                </button>

                {fresh && (
                  <div className="tw-note-in relative mt-5 rounded-[18px] bg-white p-4">
                    <p className="text-[13px] font-semibold text-ink">
                      {L(`Send this link to ${fresh.email}`, `Envoyez ce lien à ${fresh.email}`)}
                    </p>
                    <p className="mt-2 break-all rounded-[10px] bg-canvas px-3 py-2 font-mono text-[12px] text-ink-2">
                      {inviteLink(fresh.token)}
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void copy(inviteLink(fresh.token))}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-semibold text-white"
                      >
                        <IcCopy className="h-4 w-4" /> {L("Copy", "Copier")}
                      </button>
                      <a
                        href={`mailto:${fresh.email}?subject=${encodeURIComponent(L(`Join ${ws?.org.name ?? "us"} on Twino`, `Rejoignez ${ws?.org.name ?? "notre équipe"} sur Twino`))}&body=${encodeURIComponent(message(fresh.token))}`}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-mist bg-white text-[13px] font-semibold text-ink"
                      >
                        <IcMail className="h-4 w-4" /> {L("Email", "E-mail")}
                      </a>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(message(fresh.token))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-mist bg-white text-[13px] font-semibold text-ink"
                      >
                        <IcChat className="h-4 w-4" /> WhatsApp
                      </a>
                    </div>
                    <p className="mt-3 text-[12px] text-slate">
                      {L(
                        "The link works for 7 days, for this email only.",
                        "Le lien est valable 7 jours, pour cette adresse uniquement.",
                      )}
                    </p>
                  </div>
                )}
              </form>
            ) : (
              <div className="rounded-[26px] bg-[#FFF0EB] p-6 text-[14px] text-ink-2">
                {L(
                  "Ask an owner or admin to invite people to the workspace.",
                  "Demandez à un propriétaire ou à un admin d’inviter des personnes dans l’espace de travail.",
                )}
              </div>
            )}

            <div className="rounded-[26px] bg-white p-6 shadow-[var(--shadow-card)]">
              <h2 className="text-[20px] font-medium tracking-[-0.02em] text-ink">
                {L("Who can do what", "Qui fait quoi")}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {(
                  [
                    [
                      "owner",
                      L(
                        "Everything an admin can, plus the plan, billing and other owners.",
                        "Tout ce que fait un admin, plus l’abonnement, la facturation et les autres propriétaires.",
                      ),
                    ],
                    [
                      "admin",
                      L(
                        "Adds and archives clients, invites the team, edits workspace settings.",
                        "Ajoute et archive les clients, invite l’équipe, modifie les paramètres de l’espace de travail.",
                      ),
                    ],
                    [
                      "member",
                      L(
                        "Creates posts, replies to comments, schedules and publishes.",
                        "Crée les publications, répond aux commentaires, programme et publie.",
                      ),
                    ],
                  ] as const
                ).map(([r, d]) => (
                  <li
                    key={r}
                    className="rounded-[18px] p-4"
                    style={{ background: ROLE_TONE[r].bg }}
                  >
                    <RoleTag role={r} />
                    <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">{d}</p>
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

/** Each role keeps one colour everywhere on the page. */
const ROLE_TONE: Record<Member["role"], { bg: string; chip: string; text: string }> = {
  owner: { bg: "#FFF0EB", chip: "var(--color-coral-strong)", text: "#fff" },
  admin: { bg: "#E4EEFB", chip: "#2F64B8", text: "#fff" },
  member: { bg: "#FFF0C4", chip: "var(--color-pending-ink)", text: "#fff" },
};

function Avatar({ m, size = "md" }: { m: Member; size?: "md" | "lg" }) {
  const label = (m.name || m.email).trim();
  const initials = label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return m.avatar_url ? (
    <img
      src={m.avatar_url}
      alt=""
      className={cn(
        "shrink-0 rounded-full object-cover",
        size === "lg" ? "h-12 w-12" : "h-11 w-11",
      )}
    />
  ) : (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-white",
        size === "lg" ? "h-12 w-12 text-[15px]" : "h-11 w-11 text-[14px]",
      )}
    >
      {initials || "?"}
    </span>
  );
}

function RoleTag({ role }: { role: Member["role"] }) {
  const locale = useLocale();
  const Icon = role === "owner" ? IcCrown : role === "admin" ? IcShield : IcMember;
  return (
    <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 pl-2 text-[13px] font-semibold capitalize text-ink shadow-[0_1px_2px_rgba(34,34,34,0.06)]">
      <Icon className="h-[18px] w-[18px]" />
      {roleName(role, locale)}
    </span>
  );
}
