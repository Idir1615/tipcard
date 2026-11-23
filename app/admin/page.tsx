import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { computeStats, formatEvolution, querySince, type ScanRow } from "@/lib/stats";
import { PageSkeleton } from "@/components/Skeleton";

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

const formatDate = (value: string) => new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

async function Overview() {
  await connection();
  const { db } = await requireAdmin();
  const now = new Date();

  const [orgs, stores, cards, members, scans, users] = await Promise.all([
    db.from("organizations").select("id, name, created_at").order("created_at", { ascending: false }),
    db.from("stores").select("id, organization_id"),
    db.from("cards").select("id, status, organization_id"),
    db.from("organization_members").select("organization_id"),
    db.rpc("scan_stats", { p_since: querySince("30", now) }),
    db.auth.admin.listUsers({ perPage: 1 }),
  ]);
  // Consommation Google Places du mois (plafonds volontairement sous la gratuité de Google : coût 0 €).
  const monthStart = `${new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }).slice(0, 7)}-01`;
  const { data: googleUsage } = await db.from("google_api_usage_monthly").select("kind, calls").eq("month", monthStart);
  const usage = (kind: string) => (googleUsage ?? []).find((u) => u.kind === kind)?.calls ?? 0;

  const organizations = orgs.data ?? [];
  const cardList = cards.data ?? [];
  const stats = computeStats((scans.data ?? []) as ScanRow[], "30", now);

  // Scans sur 30 jours par entreprise (via la boutique de chaque scan).
  const orgByStore = new Map((stores.data ?? []).map((s) => [s.id as string, s.organization_id as string]));
  const scansByOrg = new Map<string, number>();
  stats.byStore.forEach(({ id, scans: n }) => {
    const org = orgByStore.get(id);
    if (org) scansByOrg.set(org, (scansByOrg.get(org) ?? 0) + n);
  });
  const count = (list: { organization_id: string | null }[], org: string) => list.filter((x) => x.organization_id === org).length;

  const byStatus = (status: string) => cardList.filter((c) => c.status === status).length;
  const totalUsers = (users.data as { total?: number } | null)?.total ?? "—";

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Vue <em className="text-accent">globale</em>
      </h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label="Entreprises" value={organizations.length} />
        <Tile label="Utilisateurs inscrits" value={totalUsers} />
        <Tile label="Boutiques" value={(stores.data ?? []).length} />
        <Tile label="Scans aujourd'hui" value={stats.today} />
        <Tile label="Scans sur 30 jours" value={stats.total} hint={formatEvolution(stats.evolution)} />
        <Tile label="Cartes actives" value={byStatus("active")} />
        <Tile label="Cartes désactivées" value={byStatus("disabled")} />
        <Tile label="Cartes vierges (stock)" value={byStatus("pending")} />
      </div>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl">
          Google Places : <em className="text-accent">quota gratuit</em> du mois
        </h2>
        <p className="mt-1 text-sm text-muted">
          Insidy s&apos;arrête de lui-même avant les seuils gratuits de Google : coût 0 €. Au-delà, la recherche Google affiche un message et l&apos;ajout manuel
          reste possible.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Tile label="Fiches Google (plafond Insidy 900 / gratuit Google 1 000)" value={`${usage("details")} / 900`} />
          <Tile label="Suggestions de recherche (plafond Insidy 8 000)" value={`${usage("autocomplete")} / 8 000`} />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-3xl">
          <em className="text-accent">Entreprises</em>
        </h2>
        {organizations.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Aucune entreprise inscrite.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 font-normal">Entreprise</th>
                  <th className="py-2 font-normal">Inscrite le</th>
                  <th className="py-2 text-right font-normal">Membres</th>
                  <th className="py-2 text-right font-normal">Boutiques</th>
                  <th className="py-2 text-right font-normal">Cartes</th>
                  <th className="py-2 text-right font-normal">Scans 30 j</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr key={org.id} className="border-t border-border">
                    <td className="py-2 font-medium">
                      <Link href={`/admin/entreprises/${org.id}`} className="underline hover:text-accent">
                        {org.name}
                      </Link>
                    </td>
                    <td className="py-2 text-muted">{formatDate(org.created_at)}</td>
                    <td className="py-2 text-right tabular-nums">{count(members.data ?? [], org.id)}</td>
                    <td className="py-2 text-right tabular-nums">{count(stores.data ?? [], org.id)}</td>
                    <td className="py-2 text-right tabular-nums">{count(cardList, org.id)}</td>
                    <td className="py-2 text-right tabular-nums">{scansByOrg.get(org.id) ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Tile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
