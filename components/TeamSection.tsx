import { getSession } from "@/lib/session";
import { InviteForm, RemoveMemberButton, RevokeInvitationButton } from "@/components/TeamForms";

const ROLES = { owner: "Propriétaire", manager: "Gestionnaire" } as const;
const formatDate = (value: string) => new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

// Équipe de l'entreprise : membres, invitations en attente, invitation d'un collègue (propriétaires uniquement).
export async function TeamSection() {
  const { supabase, user } = await getSession();
  const [{ data: members }, { data: invitations }] = await Promise.all([
    supabase.rpc("list_team_members"),
    supabase.from("invitations").select("id, email, role, expires_at, accepted_at").is("accepted_at", null).order("created_at", { ascending: false }),
  ]);
  const team = (members ?? []) as { user_id: string; email: string; role: keyof typeof ROLES; joined_at: string }[];
  const isOwner = team.some((m) => m.user_id === user?.id && m.role === "owner");
  const pending = ((invitations ?? []) as { id: string; email: string; role: keyof typeof ROLES; expires_at: string }[]).filter(
    (i) => new Date(i.expires_at) > new Date(),
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-6 md:max-w-2xl">
      <h2 className="text-2xl">Équipe</h2>
      <p className="mt-1 text-sm text-muted">
        Les gestionnaires gèrent les boutiques, les cartes et voient les statistiques. Les propriétaires peuvent aussi gérer l&apos;équipe.
      </p>

      <ul className="mt-4 divide-y divide-border text-sm">
        {team.map((m) => (
          <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {m.email}
                {m.user_id === user?.id && <span className="text-muted"> (vous)</span>}
              </p>
              <p className="text-xs text-muted">
                {ROLES[m.role]} depuis le {formatDate(m.joined_at)}
              </p>
            </div>
            {isOwner && m.user_id !== user?.id && <RemoveMemberButton userId={m.user_id} />}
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
                    {ROLES[i.role]} · expire le {formatDate(i.expires_at)}
                  </p>
                </div>
                {isOwner && <RevokeInvitationButton invitationId={i.id} />}
              </li>
            ))}
          </ul>
        </>
      )}

      {isOwner ? (
        <>
          <h3 className="mt-6 mb-3 font-bold">Inviter un collègue</h3>
          <InviteForm />
        </>
      ) : (
        <p className="mt-6 text-xs text-muted">Seul un propriétaire peut inviter ou retirer des membres.</p>
      )}
    </section>
  );
}
