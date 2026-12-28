import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/session";
import { signOut } from "@/app/connexion/actions";
import { CreateOrganizationForm } from "@/components/CreateOrganizationForm";
import { DashboardNav } from "@/components/DashboardNav";
import { LiveRefresh } from "@/components/LiveRefresh";
import { BetaBanner } from "@/components/BetaBanner";
import { getSiteSettings } from "@/lib/site-settings";
import { ROLE_LABELS } from "@/lib/roles";
import { PageSkeleton } from "@/components/Skeleton";
import { StoreLogo } from "@/components/StoreLogo";
import { getLocationLogo } from "@/lib/google-business";

// Mise en page commune à toutes les pages de l'espace commerçant.
export default function DashboardLayout({ children }: LayoutProps<"/tableau-de-bord">) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/tableau-de-bord" className="font-display text-2xl">
            Insidy <em className="text-accent">NFC</em>
          </Link>
          <Suspense>
            <Account />
          </Suspense>
        </div>
      </header>
      <Suspense>
        <Beta />
      </Suspense>

      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl p-4 md:p-6">
            <PageSkeleton />
          </div>
        }
      >
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

// Bandeau du pilote, affiché si le mode bêta est activé dans l'admin (réglage en cache).
async function Beta() {
  const { betaMode } = await getSiteSettings();
  return betaMode ? <BetaBanner /> : null;
}

async function Account() {
  // Dépend de la requête (cookie de session) : rendu à la demande, jamais précalculé
  // (sinon Next tombe sur l'heure courante lue par Supabase : avertissement « Date.now() while prerendering »).
  await connection();
  const { supabase, user } = await getSession();
  if (!user) return null;
  // Bouton « Admin » visible uniquement des administrateurs (rôle vérifié par la base).
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
      <span className="hidden truncate text-muted sm:inline">{user.email}</span>
      {isAdmin && (
        <Link href="/admin" className="rounded-full bg-foreground px-4 py-1.5 whitespace-nowrap text-background hover:opacity-90">
          Admin
        </Link>
      )}
      <form action={signOut}>
        <button type="submit" className="rounded-full border border-border px-4 py-1.5 whitespace-nowrap hover:bg-subtle">
          Se déconnecter
        </button>
      </form>
    </div>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  await connection();
  const { user, organization, membership } = await getSession();
  // Double vérification côté serveur (le proxy ne suffit pas à lui seul).
  if (!user) redirect("/connexion");

  // Premier passage : création de l'entreprise avant d'accéder au reste.
  if (!organization) {
    return (
      <main className="p-6">
        <div className="mx-auto mt-10 max-w-sm rounded-2xl border border-border bg-card p-8">
          <h1 className="text-4xl">
            Bienvenue <em className="text-accent">!</em>
          </h1>
          <p className="mt-3 text-muted">Pour commencer, indiquez le nom de votre entreprise.</p>
          <p className="mt-2 text-xs text-muted">Un collègue vous a invité(e) ? Ouvrez plutôt le lien d&apos;invitation qu&apos;il vous a transmis.</p>
          <CreateOrganizationForm />
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:flex-row md:gap-10 md:p-6">
      <aside className="md:w-52 md:shrink-0 print:hidden">
        {/* Logo de la fiche Google (si le compte Google est connecté), chargé à part pour ne pas ralentir le menu. */}
        <Suspense>
          <OrganizationLogo organizationId={organization.id} name={organization.name} />
        </Suspense>
        {/* Nom de l'entreprise : raccourci vers Paramètres → Entreprise pour l'admin (seul autorisé à le modifier). */}
        {membership?.role === "owner" ? (
          <Link
            href="/tableau-de-bord/parametres#entreprise"
            title="Modifier le nom de l'entreprise"
            className="group mb-3 hidden items-center gap-2 px-4 text-xs font-medium tracking-wide text-muted uppercase hover:text-foreground md:flex"
          >
            <span className="truncate">{organization.name}</span>
            <span aria-hidden className="text-sm normal-case opacity-60 group-hover:opacity-100">✎</span>
            <span className="sr-only">Modifier le nom de l&apos;entreprise</span>
          </Link>
        ) : (
          <p className="mb-3 hidden truncate px-4 text-xs font-medium tracking-wide text-muted uppercase md:block">{organization.name}</p>
        )}
        {membership && <p className="mb-3 hidden px-4 text-xs text-muted md:block">{ROLE_LABELS[membership.role]}</p>}
        <div className="mb-3 md:px-4">
          <LiveRefresh />
        </div>
        <DashboardNav role={membership?.role ?? null} />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

// Logo de la première boutique reliée à sa fiche Google (RLS : seulement les boutiques visibles). Rien sinon.
async function OrganizationLogo({ organizationId, name }: { organizationId: string; name: string }) {
  const { supabase } = await getSession();
  const { data: store, error } = await supabase
    .from("stores")
    .select("google_location_name")
    .not("google_location_name", "is", null)
    .order("name")
    .limit(1)
    .maybeSingle();
  if (error || !store?.google_location_name) return null;
  const logo = await getLocationLogo(organizationId, store.google_location_name as string);
  if (!logo) return null;
  return (
    <div className="mb-3 hidden px-4 md:block">
      <StoreLogo src={logo} name={name} size={56} />
    </div>
  );
}
