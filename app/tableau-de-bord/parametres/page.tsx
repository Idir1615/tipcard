import type { Metadata } from "next";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { ChangePasswordForm, DeleteAccountForm, MonthlyReportForm, OrganizationNameForm } from "@/components/SettingsForms";
import { PageSkeleton } from "@/components/Skeleton";
import { TeamSection } from "@/components/TeamSection";
import { GoogleConnectionSection } from "@/components/GoogleConnectionSection";

export const metadata: Metadata = { title: "Paramètres — Insidy NFC" };

export default function SettingsPage({ searchParams }: PageProps<"/tableau-de-bord/parametres">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings searchParams={searchParams} />
    </Suspense>
  );
}

async function Settings({ searchParams }: { searchParams: PageProps<"/tableau-de-bord/parametres">["searchParams"] }) {
  const { google } = await searchParams;
  const { supabase, user, organization, membership } = await getSession();
  // Bilan mensuel (migration 0018) : absent tant que la colonne n'existe pas, et réservé aux admins et responsables.
  const report =
    user && (membership?.role === "owner" || membership?.role === "manager")
      ? await supabase.from("organization_members").select("monthly_report").eq("user_id", user.id).maybeSingle()
      : null;
  const reportEnabled = report && !report.error ? (report.data?.monthly_report as boolean | undefined) : undefined;
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        <em className="text-accent">Paramètres</em>
      </h1>

      {/* Nom de l'entreprise : modifiable par l'admin de l'organisation uniquement (règle aussi appliquée par la base). */}
      {membership?.role === "owner" && (
        <section id="entreprise" className="scroll-mt-6 rounded-2xl border border-border bg-card p-6 md:max-w-xl">
          <h2 className="mb-4 text-2xl">Entreprise</h2>
          <OrganizationNameForm name={organization?.name ?? ""} />
        </section>
      )}

      <GoogleConnectionSection result={typeof google === "string" ? google : undefined} />

      <TeamSection />

      {reportEnabled !== undefined && (
        <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
          <h2 className="text-2xl">Emails de suivi</h2>
          <p className="mt-2 mb-4 text-sm text-muted">
            Le 1er de chaque mois : nombre de scans du mois écoulé, évolution et cartes les plus utilisées
            {membership?.role === "manager" ? " (votre boutique)" : ""}. Et un email de félicitations quand vous passez un nouveau niveau.
          </p>
          <MonthlyReportForm enabled={reportEnabled} />
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
        <h2 className="text-2xl">Compte</h2>
        <p className="mt-2 mb-4 text-sm text-muted">
          Connecté avec <span className="font-medium text-foreground">{user?.email}</span>
        </p>
        <ChangePasswordForm />
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
        <h2 className="text-2xl">Mes données</h2>
        <p className="mt-2 mb-4 text-sm text-muted">
          Téléchargez toutes les données de votre entreprise : boutiques, cartes et scans par jour (fichier JSON).
        </p>
        <a href="/tableau-de-bord/parametres/export" download className="inline-block rounded-full border border-border px-5 py-2.5 text-sm font-medium hover:bg-subtle">
          Exporter mes données
        </a>
      </section>

      <section className="rounded-2xl border border-error/40 bg-card p-6 md:max-w-xl">
        <h2 className="text-2xl">Supprimer mon compte</h2>
        <p className="mt-2 mb-4 text-sm text-muted">
          Supprime définitivement votre compte, votre entreprise, ses boutiques et ses statistiques. Vos cartes cessent de rediriger (vers Google ou votre site)
          (elles affichent « carte indisponible »). Cette action est irréversible : pensez à exporter vos données avant.
        </p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}
