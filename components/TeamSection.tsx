import { getSession } from "@/lib/session";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, can, invitableRoles, type Role } from "@/lib/roles";
import { InviteForm, MemberRoleForm, RemoveMemberButton, RevokeInvitationButton } from "@/components/TeamForms";

const formatDate = (value: string) => new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

type Member = { user_id: string; email: string; role: Role; store_id?: string | null; joined_at: string };

// Équipe : l'admin gère tout le monde ; le responsable gère les collaborateurs de sa boutique ; le collaborateur ne voit rien ici.
export async function TeamSection() {
  const { supabase, user, membership } = await getSession();
  const role = membership?.role ?? null;
  if (!can.manageTeam(role)) return null;

  const [{ data: members }, { data: invitations }, { data: stores }] = await Promise.all([
    supabase.rpc("list_team_members"),
    supabase.from("invitations").select("id, email, role, store_id, expires_at").is("accepted_at", null).order("created_at", { ascending: false }),
    supabase.from("stores").select("id, name").order("created_at"),
  ]);
  const team = (members ?? []) as Member[];
  const storeList = (stores ?? []) as { id: string; name: string }[];
  const storeName = new Map(storeList.map((s) => [s.id, s.name]));
  const isOwner = role === "owner";
  const pending = ((invitations ?? []) as { id: string; email: string; role: Role; store_id: string | null; expires_at: string }[]).filter(
    (i) => new Date(i.expires_at) > new Date(),
  );
  const where = (storeId?: string | null) => (storeId ? ` · ${storeName.get(storeId) ?? "boutique"}` : "");

  return (
    <section id="equipe" className="scroll-mt-6 rounded-2xl border border-border bg-card p-6 md:max-w-3xl">
      <h2 className="text-2xl">Équipe</h2>
      <ul className="mt-2 grid gap-1 text-xs text-muted">
        {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
          <li key={r}>
            <strong className="text-foreground">{ROLE_LABELS[r]}</strong> : {ROLE_DESCRIPTIONS[r]}
          </li>
        ))}
      </ul>

      <ul className="mt-5 divide-y divide-border text-sm">
        {team.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {m.email}
                {m.user_id === user?.id && <span className="text-muted"> (vous)</span>}
              </p>
              <p className="text-xs text-muted">
                {ROLE_LABELS[m.role]}
                {where(m.store_id)}
                {m.role !== "owner" && !m.store_id && <span className="text-error"> · aucune boutique attribuée</span>} · depuis le {formatDate(m.joined_at)}
              </p>
            </div>
            {m.user_id !== user?.id && (
              <div className="flex flex-wrap items-start gap-2">
                {isOwner && <MemberRoleForm userId={m.user_id} role={m.role} storeId={m.store_id ?? null} stores={storeList} />}
                {(isOwner || m.role === "collaborator") && <RemoveMemberButton userId={m.user_id} />}
              </div>
            )}
          </li>
        ))}
      </ul>

      {pending.length > 0 && (
        <>
          <h3 className="mt-6 font-bold">Invitations en attente</h3>
          <ul className="mt-2 divide-y divide-border text-sm">
            {pending.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div>
                  <p className="font-medium">{i.email}</p>
                  <p className="text-xs text-muted">
                    {ROLE_LABELS[i.role]}
                    {where(i.store_id)} · expire le {formatDate(i.expires_at)}
                  </p>
                </div>
                <RevokeInvitationButton invitationId={i.id} />
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="mt-6 mb-3 font-bold">{isOwner ? "Inviter quelqu'un" : "Inviter un collaborateur dans votre boutique"}</h3>
      {isOwner && storeList.length === 0 ? (
        <p className="text-sm text-muted">Ajoutez d&apos;abord une boutique pour inviter des responsables ou des collaborateurs (vous pouvez déjà inviter un autre admin).</p>
      ) : null}
      <InviteForm roles={invitableRoles(role)} stores={isOwner ? storeList : storeList.filter((s) => s.id === membership?.store_id)} />
    </section>
  );
}
