import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listAllUsers } from "@/lib/admin-users";
import { formatDateTime } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

const ACTIONS: Record<string, string> = {
  create_cards: "Création d'un lot de cartes",
  set_card_status: "Statut d'une carte modifié",
  detach_card: "Carte retirée d'une entreprise",
  set_setting: "Paramètre du site modifié",
  rename_organization: "Entreprise renommée",
  add_member: "Membre ajouté",
  set_member_role: "Rôle d'un membre modifié",
  remove_member: "Membre retiré",
  review_domain: "Site d'entreprise validé / refusé",
  set_private_setting: "Code d'accès bêta modifié",
};
const PAGE_SIZE = 100;

// Journal des actions admin : écrit uniquement par la base (fonctions admin_*), impossible à modifier depuis le site.
export default function AdminAuditPage({ searchParams }: PageProps<"/admin/journal">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Audit searchParams={searchParams} />
    </Suspense>
  );
}

async function Audit({ searchParams }: { searchParams: PageProps<"/admin/journal">["searchParams"] }) {
  await connection();
  const { db } = await requireAdmin();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [{ data: rows, count }, users] = await Promise.all([
    db
      .from("admin_audit_log")
      .select("id, admin_id, action, target, details, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    listAllUsers(db),
  ]);
  const emailOf = new Map(users.map((u) => [u.id, u.email]));
  const pageCount = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Journal des <em className="text-accent">actions</em>
      </h1>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">Date</th>
              <th className="p-3 font-normal">Admin</th>
              <th className="p-3 font-normal">Action</th>
              <th className="p-3 font-normal">Cible</th>
              <th className="p-3 font-normal">Détails</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <td className="p-3 whitespace-nowrap text-muted">{formatDateTime(row.created_at)}</td>
                <td className="p-3">{emailOf.get(row.admin_id) ?? "Compte supprimé"}</td>
                <td className="p-3">{ACTIONS[row.action] ?? row.action}</td>
                <td className="p-3 font-mono text-xs">{row.target ?? "—"}</td>
                <td className="p-3 font-mono text-xs break-all text-muted">{JSON.stringify(row.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(rows ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted">Aucune action pour l&apos;instant.</p>}
      </div>
      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex justify-center gap-2 text-sm">
          {page > 1 && (
            <Link href={`/admin/journal?page=${page - 1}`} className="rounded-full border border-border px-4 py-2">
              ← Plus récentes
            </Link>
          )}
          {page < pageCount && (
            <Link href={`/admin/journal?page=${page + 1}`} className="rounded-full border border-border px-4 py-2">
              Plus anciennes →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
