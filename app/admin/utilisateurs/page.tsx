import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listAllUsers } from "@/lib/admin-users";
import { formatDate, formatDateTime } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

// Comptes inscrits. Les mots de passe ne sont jamais visibles (Supabase ne les stocke que chiffrés).
export default function AdminUsersPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  await connection();
  const { db } = await requireAdmin();
  const [users, members, orgs, admins] = await Promise.all([
    listAllUsers(db),
    db.from("organization_members").select("user_id, organization_id, role"),
    db.from("organizations").select("id, name"),
    db.from("platform_admins").select("user_id"),
  ]);
  const membership = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const orgName = new Map((orgs.data ?? []).map((o) => [o.id, o.name]));
  const adminIds = new Set((admins.data ?? []).map((a) => a.user_id));
  const sorted = [...users].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        <em className="text-accent">Utilisateurs</em>
      </h1>
      <p className="text-sm text-muted">
        {users.length} compte{users.length > 1 ? "s" : ""}. Pour rattacher un utilisateur à une entreprise : ouvrez la fiche de l&apos;entreprise →
        « Ajouter un membre ».
      </p>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">Email</th>
              <th className="p-3 font-normal">Inscrit le</th>
              <th className="p-3 font-normal">Email confirmé</th>
              <th className="p-3 font-normal">Dernière connexion</th>
              <th className="p-3 font-normal">Entreprise</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((user) => {
              const m = membership.get(user.id);
              return (
                <tr key={user.id} className="border-t border-border">
                  <td className="p-3 font-medium">
                    {user.email}
                    {adminIds.has(user.id) && <span className="ml-2 rounded-full bg-foreground px-2 py-0.5 text-xs text-background">Admin</span>}
                  </td>
                  <td className="p-3 text-muted">{formatDate(user.created_at)}</td>
                  <td className="p-3">{user.email_confirmed_at ? "Oui" : <span className="text-error">Non</span>}</td>
                  <td className="p-3 text-muted">{formatDateTime(user.last_sign_in_at)}</td>
                  <td className="p-3">
                    {m ? (
                      <Link href={`/admin/entreprises/${m.organization_id}`} className="underline hover:text-accent">
                        {orgName.get(m.organization_id)} ({m.role === "owner" ? "propriétaire" : "gestionnaire"})
                      </Link>
                    ) : (
                      <span className="text-muted">Aucune</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
