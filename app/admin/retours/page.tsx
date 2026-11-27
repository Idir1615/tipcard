import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listAllUsers } from "@/lib/admin-users";
import { formatDateTime } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

// Retours envoyés par les testeurs du pilote (bouton « Donner mon avis »).
export default function AdminFeedbackPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Feedback />
    </Suspense>
  );
}

async function Feedback() {
  await connection();
  const { db } = await requireAdmin();
  const [{ data: rows }, { data: orgs }, users] = await Promise.all([
    db.from("feedback").select("id, organization_id, user_id, message, page, created_at").order("created_at", { ascending: false }).limit(200),
    db.from("organizations").select("id, name"),
    listAllUsers(db),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name]));
  const emailOf = new Map(users.map((u) => [u.id, u.email]));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Retours des <em className="text-accent">testeurs</em>
      </h1>
      {(rows ?? []).length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Aucun retour pour l&apos;instant. Activez le mode bêta dans « Paramètres du site » pour afficher le bouton « Donner mon avis ».
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {(rows ?? []).map((row) => (
            <li key={row.id} className="rounded-2xl border border-border bg-card p-5 text-sm">
              <p className="whitespace-pre-line">{row.message}</p>
              <p className="mt-3 text-xs text-muted">
                {formatDateTime(row.created_at)} · {(row.user_id && emailOf.get(row.user_id)) ?? "Compte supprimé"} ·{" "}
                {row.organization_id ? (
                  <Link href={`/admin/entreprises/${row.organization_id}`} className="underline">
                    {orgName.get(row.organization_id) ?? "—"}
                  </Link>
                ) : (
                  "sans entreprise"
                )}
                {row.page && ` · page ${row.page}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
