import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listAllUsers } from "@/lib/admin-users";
import { computeStats, formatEvolution, querySince, type ScanRow } from "@/lib/stats";
import { UUID_PATTERN } from "@/lib/validation";
import { adminAddMember, adminDeleteOrganization, adminRemoveMember, adminRenameOrganization, adminSetMemberRole } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { adminInput, adminLabel, formatDate } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

const ROLES = { owner: "Admin de l'organisation", manager: "Responsable de magasin", collaborator: "Collaborateur" } as const;
const STATUS = { pending: "Vierge", active: "Active", disabled: "Désactivée" } as const;

export default function AdminOrganizationPage({ params }: PageProps<"/admin/entreprises/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Organization params={params} />
    </Suspense>
  );
}

async function Organization({ params }: { params: PageProps<"/admin/entreprises/[id]">["params"] }) {
  await connection();
  const { db } = await requireAdmin();
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();

  const now = new Date();
  const [{ data: org }, members, stores, cards, scans, users] = await Promise.all([
    db.from("organizations").select("id, name, created_at").eq("id", id).maybeSingle(),
    db.from("organization_members").select("user_id, role, created_at").eq("organization_id", id),
    db.from("stores").select("id, name, google_review_url").eq("organization_id", id).order("created_at"),
    db.from("cards").select("id, code, name, status, store_id, activated_at").eq("organization_id", id).order("created_at"),
    db.rpc("scan_stats", { p_since: querySince("30", now) }),
    listAllUsers(db),
  ]);
  if (!org) notFound();

  const storeIds = new Set((stores.data ?? []).map((s) => s.id));
  const stats = computeStats(((scans.data ?? []) as ScanRow[]).filter((r) => r.store_id && storeIds.has(r.store_id)), "30", now);
  const emailOf = new Map(users.map((u) => [u.id, u.email ?? "—"]));
  const storeName = new Map((stores.data ?? []).map((s) => [s.id, s.name]));
  const scansByCard = new Map(stats.byCard.map((c) => [c.id, c.scans]));

  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/entreprises" className="text-sm text-muted underline">
        ← Toutes les entreprises
      </Link>
      <div>
        <h1 className="text-5xl">{org.name}</h1>
        <p className="mt-1 text-sm text-muted">Inscrite le {formatDate(org.created_at)}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          ["Scans sur 30 jours", stats.total, formatEvolution(stats.evolution)],
          ["Scans aujourd'hui", stats.today, ""],
          ["Boutiques", (stores.data ?? []).length, ""],
          ["Cartes actives", (cards.data ?? []).filter((c) => c.status === "active").length, `${(cards.data ?? []).length} au total`],
        ].map(([label, value, hint]) => (
          <div key={String(label)} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
            {hint && <p className="text-xs text-muted">{hint}</p>}
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-2xl">Renommer l&apos;entreprise</h2>
        <AdminForm action={adminRenameOrganization} submitLabel="Enregistrer">
          <input type="hidden" name="organization_id" value={org.id} />
          <label className={adminLabel}>
            Nom
            <input name="name" required maxLength={120} defaultValue={org.name} className={adminInput} />
          </label>
        </AdminForm>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl">Membres</h2>
        <ul className="mt-4 divide-y divide-border">
          {(members.data ?? []).map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-start justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-medium">{emailOf.get(m.user_id) ?? "Compte supprimé"}</p>
                <p className="text-xs text-muted">
                  {ROLES[m.role as keyof typeof ROLES]} depuis le {formatDate(m.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-4">
                <AdminForm action={adminSetMemberRole} submitLabel={m.role === "owner" ? "Passer responsable" : "Passer admin"}>
                  <input type="hidden" name="organization_id" value={org.id} />
                  <input type="hidden" name="user_id" value={m.user_id} />
                  <input type="hidden" name="role" value={m.role === "owner" ? "manager" : "owner"} />
                </AdminForm>
                <AdminForm action={adminRemoveMember} submitLabel="Retirer" danger>
                  <input type="hidden" name="organization_id" value={org.id} />
                  <input type="hidden" name="user_id" value={m.user_id} />
                </AdminForm>
              </div>
            </li>
          ))}
        </ul>
        <h3 className="mt-6 mb-2 font-bold">Ajouter un membre</h3>
        <p className="mb-3 text-xs text-muted">La personne doit déjà avoir un compte (inscription sur /inscription) et n&apos;appartenir à aucune entreprise.</p>
        <AdminForm action={adminAddMember} submitLabel="Ajouter">
          <input type="hidden" name="organization_id" value={org.id} />
          <label className={adminLabel}>
            Email
            <input name="email" type="email" required className={adminInput} />
          </label>
          <label className={adminLabel}>
            Rôle
            <select name="role" defaultValue="manager" className={adminInput}>
              <option value="manager">Responsable de magasin</option>
              <option value="collaborator">Collaborateur</option>
              <option value="owner">Admin de l&apos;organisation</option>
            </select>
          </label>
        </AdminForm>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-2xl">Boutiques</h2>
        {(stores.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">Aucune boutique.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {(stores.data ?? []).map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-3 py-2">
                <span className="font-medium">{s.name}</span>
                <a href={s.google_review_url ?? "#"} target="_blank" rel="noopener noreferrer" className="truncate text-muted underline">
                  Page Google ↗
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-2xl">Cartes</h2>
          <Link href="/admin/cartes" className="text-sm text-muted underline">
            Gérer dans « Cartes et lots »
          </Link>
        </div>
        {(cards.data ?? []).length === 0 ? (
          <p className="text-sm text-muted">Aucune carte.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 font-normal">Code</th>
                  <th className="py-2 font-normal">Nom</th>
                  <th className="py-2 font-normal">Boutique</th>
                  <th className="py-2 font-normal">Statut</th>
                  <th className="py-2 text-right font-normal">Scans 30 j</th>
                </tr>
              </thead>
              <tbody>
                {(cards.data ?? []).map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="py-2 font-mono">{c.code}</td>
                    <td className="py-2">{c.name ?? "—"}</td>
                    <td className="py-2">{c.store_id ? storeName.get(c.store_id) : "—"}</td>
                    <td className="py-2">{STATUS[c.status as keyof typeof STATUS]}</td>
                    <td className="py-2 text-right tabular-nums">{scansByCard.get(c.id) ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="rounded-2xl border border-error bg-card p-6">
        <h2 className="text-2xl text-error">Supprimer l&apos;entreprise</h2>
        <ul className="mt-2 list-disc pl-5 text-sm text-muted">
          <li>Ses boutiques, ses statistiques (scans), ses sites et ses invitations sont supprimés définitivement.</li>
          <li>Ses cartes sont remises en stock (vierges) et pourront servir à un autre client.</li>
          <li>Les comptes des membres restent, sans entreprise : bloquez-les ou supprimez-les dans Utilisateurs si besoin.</li>
        </ul>
        <AdminForm action={adminDeleteOrganization} submitLabel="Supprimer définitivement" danger className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="organization_id" value={org.id} />
          <label className={adminLabel}>
            Pour confirmer, tapez « {org.name} »
            <input name="confirm_name" required autoComplete="off" className={adminInput} />
          </label>
        </AdminForm>
      </section>
    </div>
  );
}
