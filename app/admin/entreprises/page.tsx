import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { formatDate } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";
import { HEALTH_LABELS, clientHealth, type ClientHealth } from "@/lib/client-health";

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
  const now = new Date();
  const since90 = new Date(now.getTime() - 90 * 86_400_000).toISOString();
  const since30 = now.getTime() - 30 * 86_400_000;
  const [orgs, members, stores, cards, scans] = await Promise.all([
    db.from("organizations").select("id, name, created_at").order("created_at", { ascending: false }),
    db.from("organization_members").select("organization_id"),
    db.from("stores").select("organization_id"),
    db.from("cards").select("organization_id, status"),
    // Scans des 90 derniers jours (date seulement) : activité et dernier scan de chaque client.
    db.from("scan_events").select("organization_id, created_at").gte("created_at", since90).order("created_at", { ascending: false }).limit(100000),
  ]);
  const activity = new Map<string, { scans30: number; last: string | null }>();
  (scans.data ?? []).forEach((s) => {
    const entry = activity.get(s.organization_id) ?? { scans30: 0, last: s.created_at };
    if (Date.parse(s.created_at) >= since30) entry.scans30++;
    activity.set(s.organization_id, entry);
  });
  const rows = (orgs.data ?? []).map((org) => {
    const activeCards = (cards.data ?? []).filter((c) => c.organization_id === org.id && c.status === "active").length;
    const { scans30, last } = activity.get(org.id) ?? { scans30: 0, last: null };
    return { ...org, activeCards, scans30, last, health: clientHealth({ createdAt: org.created_at, activeCards, scans30 }, now) };
  });
  const order: Record<ClientHealth, number> = { follow_up: 0, new: 1, active: 2 };
  rows.sort((a, b) => order[a.health] - order[b.health]);
  const followUps = rows.filter((r) => r.health === "follow_up").length;
  const count = (rows: { organization_id: string | null }[] | null, id: string) => (rows ?? []).filter((r) => r.organization_id === id).length;

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        <em className="text-accent">Entreprises</em>
      </h1>
      <p className="text-sm text-muted">
        {followUps > 0 ? `${followUps} client${followUps > 1 ? "s" : ""} à relancer (affichés en premier).` : "Aucun client à relancer."} « À relancer » = aucune
        carte active ou aucun scan depuis 30 jours, après 14 jours d&apos;inscription.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">Entreprise</th>
              <th className="p-3 font-normal">Inscrite le</th>
              <th className="p-3 text-right font-normal">Membres</th>
              <th className="p-3 text-right font-normal">Boutiques</th>
              <th className="p-3 text-right font-normal">Cartes actives</th>
              <th className="p-3 text-right font-normal">Scans 30 j</th>
              <th className="p-3 font-normal">Dernier scan</th>
              <th className="p-3 font-normal">Suivi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((org) => (
              <tr key={org.id} className="border-t border-border">
                <td className="p-3">
                  <Link href={`/admin/entreprises/${org.id}`} className="font-medium underline hover:text-accent">
                    {org.name}
                  </Link>
                </td>
                <td className="p-3 text-muted">{formatDate(org.created_at)}</td>
                <td className="p-3 text-right tabular-nums">{count(members.data, org.id)}</td>
                <td className="p-3 text-right tabular-nums">{count(stores.data, org.id)}</td>
                <td className="p-3 text-right tabular-nums">{org.activeCards}</td>
                <td className="p-3 text-right tabular-nums">{org.scans30}</td>
                <td className="p-3 text-muted">{org.last ? formatDate(org.last) : "Plus de 90 jours / jamais"}</td>
                <td className="p-3">
                  <span title={HEALTH_LABELS[org.health].hint} className={`rounded-full px-3 py-1 text-xs font-medium ${HEALTH_LABELS[org.health].className}`}>
                    {HEALTH_LABELS[org.health].label}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(orgs.data ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted">Aucune entreprise.</p>}
      </div>
    </div>
  );
}
