import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { adminReviewDomain } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { formatDate } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

const STATUS = { pending: "En attente", approved: "Validé", rejected: "Refusé" } as const;

// Validation des sites déclarés par les entreprises, avant que leurs cartes puissent y rediriger.
export default function AdminDomainsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Domains />
    </Suspense>
  );
}

async function Domains() {
  await connection();
  const { db } = await requireAdmin();
  const [{ data: domains }, { data: orgs }, { data: cards }] = await Promise.all([
    db.from("organization_domains").select("id, organization_id, domain, status, requested_at, reviewed_at").order("requested_at", { ascending: false }),
    db.from("organizations").select("id, name"),
    db.from("cards").select("organization_id, destination_type").eq("destination_type", "website"),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name]));
  const sorted = [...(domains ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Sites à <em className="text-accent">valider</em>
      </h1>
      <section className="rounded-2xl border border-border bg-card p-6 text-sm">
        <h2 className="mb-2 text-2xl">Avant de valider</h2>
        <ul className="ml-5 list-disc text-muted">
          <li>Ouvrez le site : il doit correspondre à l&apos;entreprise (nom, adresse, activité).</li>
          <li>Pas de site en construction, de page de connexion ou de formulaire demandant des informations bancaires.</li>
          <li>En cas de doute, refusez : le commerçant garde ses cartes vers l&apos;avis Google.</li>
          <li>Refuser un site déjà validé coupe immédiatement les cartes qui y pointaient (elles affichent « carte indisponible »).</li>
        </ul>
      </section>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">Site</th>
              <th className="p-3 font-normal">Entreprise</th>
              <th className="p-3 font-normal">Demandé le</th>
              <th className="p-3 font-normal">Statut</th>
              <th className="p-3 font-normal">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d) => (
              <tr key={d.id} className="border-t border-border align-top">
                <td className="p-3">
                  {/* Lien d'aperçu : rel="noopener noreferrer" pour ne rien transmettre au site visité. */}
                  <a href={`https://${d.domain}`} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                    {d.domain} ↗
                  </a>
                </td>
                <td className="p-3">
                  <Link href={`/admin/entreprises/${d.organization_id}`} className="underline hover:text-accent">
                    {orgName.get(d.organization_id) ?? "—"}
                  </Link>
                  <p className="text-xs text-muted">
                    {(cards ?? []).filter((c) => c.organization_id === d.organization_id).length} carte(s) vers un site
                  </p>
                </td>
                <td className="p-3 text-muted">{formatDate(d.requested_at)}</td>
                <td className="p-3">{STATUS[d.status as keyof typeof STATUS]}</td>
                <td className="flex flex-wrap gap-2 p-3">
                  {d.status !== "approved" && (
                    <AdminForm action={adminReviewDomain} submitLabel="Valider">
                      <input type="hidden" name="domain_id" value={d.id} />
                      <input type="hidden" name="status" value="approved" />
                    </AdminForm>
                  )}
                  {d.status !== "rejected" && (
                    <AdminForm action={adminReviewDomain} submitLabel={d.status === "approved" ? "Révoquer" : "Refuser"} danger>
                      <input type="hidden" name="domain_id" value={d.id} />
                      <input type="hidden" name="status" value="rejected" />
                    </AdminForm>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && <p className="p-6 text-center text-sm text-muted">Aucun site déclaré.</p>}
      </div>
    </div>
  );
}
