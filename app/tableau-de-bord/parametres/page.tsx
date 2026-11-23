import type { Metadata } from "next";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { ChangePasswordForm, OrganizationNameForm } from "@/components/SettingsForms";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Paramètres — Insidy NFC" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  const { user, organization } = await getSession();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        <em className="text-accent">Paramètres</em>
      </h1>

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
        <h2 className="mb-4 text-2xl">Entreprise</h2>
        <OrganizationNameForm name={organization?.name ?? ""} />
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
        <h2 className="text-2xl">Compte</h2>
        <p className="mt-2 mb-4 text-sm text-muted">
          Connecté avec <span className="font-medium text-foreground">{user?.email}</span>
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
