import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

export default function AdminOrganizationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Organizations />
    </Suspense>
  );
}

async function Organizations() {
  await connection();
  const { db } = await requireAdmin();
  const [orgs, members, stores, cards] = await Promise.all([
    db.from("organizations").select("id, name, created_at").order("created_at", { ascending: false }),
    db.from("organization_members").select("organization_id"),
    db.from("stores").select("organization_id"),
    db.from("cards").select("organization_id, status"),
  ]);
  const count = (rows: { organization_id: string | null }[] | null, id: string) => (rows ?? []).filter((r) => r.organization_id === id).length;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        <em className="text-accent">Entreprises</em>
      </h1>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">Entreprise</th>
              <th className="p-3 font-normal">Inscrite le</th>
              <th className="p-3 text-right font-normal">Membres</th>
              <th className="p-3 text-right font-normal">Boutiques</th>
              <th className="p-3 text-right font-normal">Cartes actives</th>
            </tr>
          </thead>
          <tbody>
            {(orgs.data ?? []).map((org) => (
              <tr key={org.id} className="border-t border-border">
                <td className="p-3">
                  <Link href={`/admin/entreprises/${org.id}`} className="font-medium underline hover:text-accent">
                    {org.name}
                  </Link>
                </td>
                <td className="p-3 text-muted">{formatDate(org.created_at)}</td>
                <td className="p-3 text-right tabular-nums">{count(members.data, org.id)}</td>
                <td className="p-3 text-right tabular-nums">{count(stores.data, org.id)}</td>
                <td className="p-3 text-right tabular-nums">{(cards.data ?? []).filter((c) => c.organization_id === org.id && c.status === "active").length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(orgs.data ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted">Aucune entreprise.</p>}
      </div>
    </div>
  );
}
