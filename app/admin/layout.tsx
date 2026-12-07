import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "@/app/connexion/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { listAllUsers } from "@/lib/admin-users";
import { clientHealth } from "@/lib/client-health";

export const metadata: Metadata = { title: "Administration — Insidy NFC", robots: { index: false, follow: false } };

// Espace d'administration de la plateforme : présentation distincte de l'espace commerçant (fond sombre).
// RIEN n'est affiché avant la vérification du rôle (même pas l'en-tête) : un non-admin ne doit pas deviner que /admin existe.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { user, db } = await requireAdmin();
  // Bulles de notification : ce qui attend une action de l'admin.
  const weekAgo = new Date(new Date().getTime() - 7 * 86_400_000).toISOString(); // nouveautés de la semaine
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const [{ count: domainsToReview }, { count: newFeedback }, { count: cardsToLink }, { data: orgs }, { data: activeCards }, users] = await Promise.all([
    db.from("organization_domains").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("feedback").select("id", { count: "exact", head: true }).gte("created_at", weekAgo),
    // Cartes envoyées à un client mais pas encore reliées à une boutique.
    db.from("cards").select("id", { count: "exact", head: true }).eq("status", "pending").not("organization_id", "is", null),
    db.from("organizations").select("id, created_at"),
    db.from("cards").select("organization_id").eq("status", "active"),
    listAllUsers(db),
  ]);
  // Clients « À relancer » : même règle que la page Entreprises (lib/client-health.ts).
  const activeByOrg = new Map<string, number>();
  (activeCards ?? []).forEach((c) => activeByOrg.set(c.organization_id as string, (activeByOrg.get(c.organization_id as string) ?? 0) + 1));
  const scans30 = await Promise.all(
    (orgs ?? []).map(async (o) => (await db.from("scan_events").select("id", { count: "exact", head: true }).eq("organization_id", o.id).gte("created_at", monthAgo)).count ?? 0),
  );
  const followUp = (orgs ?? []).filter(
    (o, i) => clientHealth({ createdAt: o.created_at as string, activeCards: activeByOrg.get(o.id as string) ?? 0, scans30: scans30[i] }, now) === "follow_up",
  ).length;
  const newUsers = users.filter((u) => Date.parse(u.created_at) >= Date.parse(weekAgo)).length;

  const badges = {
    "/admin/entreprises": followUp,
    "/admin/utilisateurs": newUsers,
    "/admin/cartes": cardsToLink ?? 0,
    "/admin/domaines": domainsToReview ?? 0,
    "/admin/retours": newFeedback ?? 0,
  };
  return (
    <div className="min-h-screen">
      <header className="bg-foreground text-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/admin" className="font-display text-2xl">
            Insidy <em className="text-accent">Admin</em>
          </Link>
          <form action={signOut}>
            <button type="submit" className="rounded-full border border-background/30 px-4 py-1.5 text-sm hover:bg-background/10">
              Se déconnecter
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 md:flex-row md:gap-10 md:p-6">
        <aside className="md:w-52 md:shrink-0">
          <p className="mb-3 hidden truncate px-4 text-xs text-muted md:block">{user.email}</p>
          <AdminNav badges={badges} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
