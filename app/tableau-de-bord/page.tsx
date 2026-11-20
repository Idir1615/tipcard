import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/connexion/actions";
import { CreateOrganizationForm } from "@/components/CreateOrganizationForm";

export const metadata: Metadata = { title: "Tableau de bord — Insidy NFC" };

export default function DashboardPage() {
  // Next 16 (cacheComponents) : les données liées à la session sont chargées dans un Suspense.
  return (
    <Suspense fallback={<p className="p-6 text-muted">Chargement…</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Double vérification côté serveur (le proxy ne suffit pas à lui seul).
  if (!user) redirect("/connexion");

  // La RLS ne renvoie que l'organisation dont l'utilisateur est membre.
  const { data: organization } = await supabase.from("organizations").select("id, name").maybeSingle();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <span className="font-medium">Insidy NFC</span>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-muted">{user.email}</span>
          <form action={signOut}>
            <button type="submit" className="rounded-full border border-border px-4 py-1.5 hover:bg-subtle">
              Se déconnecter
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-6">
        {organization ? (
          <>
            <h1 className="mt-6 text-5xl">
              Bonjour, <em className="text-accent">{organization.name}</em>
            </h1>
            <p className="mt-4 text-muted">Vos boutiques, vos cartes et vos statistiques arrivent ici.</p>
          </>
        ) : (
          <div className="mx-auto mt-10 max-w-sm rounded-2xl border border-border bg-card p-8">
            <h1 className="text-4xl">
              Bienvenue <em className="text-accent">!</em>
            </h1>
            <p className="mt-3 text-muted">Pour commencer, indiquez le nom de votre entreprise.</p>
            <CreateOrganizationForm />
          </div>
        )}
      </main>
    </div>
  );
}
