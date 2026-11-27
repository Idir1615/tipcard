import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { adminSaveSettings } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { adminInput, adminLabel, formatDateTime } from "@/components/admin/ui";
import { PageSkeleton } from "@/components/Skeleton";

// Réglages du site public, modifiables sans toucher au code ni redéployer.
export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings />
    </Suspense>
  );
}

async function Settings() {
  await connection();
  const { db } = await requireAdmin();
  const { data } = await db.from("site_settings").select("key, value, updated_at");
  const value = (key: string) => {
    const v = (data ?? []).find((row) => row.key === key)?.value;
    return typeof v === "string" ? v : "";
  };
  const lastUpdate = (data ?? []).map((row) => row.updated_at as string).sort().at(-1);
  const { data: signupCode } = await db.from("private_settings").select("updated_at").eq("key", "signup_code").maybeSingle();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Paramètres du <em className="text-accent">site</em>
      </h1>
      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-2xl">
        <AdminForm action={adminSaveSettings} submitLabel="Enregistrer" className="flex flex-col gap-5">
          <label className={adminLabel}>
            Email de contact
            <input name="contact_email" type="email" defaultValue={value("contact_email")} placeholder="contact@…" className={adminInput} />
            <span className="text-xs font-normal text-muted">Affiche le bouton « Nous écrire » sur la page d&apos;accueil. Vide : bouton masqué.</span>
          </label>
          <label className={adminLabel}>
            Bandeau d&apos;information sur la page d&apos;accueil
            <input name="homepage_banner" maxLength={200} defaultValue={value("homepage_banner")} placeholder="Ex. : Offre de lancement jusqu'au 31 décembre" className={adminInput} />
            <span className="text-xs font-normal text-muted">200 caractères maximum. Vide : aucun bandeau.</span>
          </label>
          <fieldset className="flex flex-col gap-3 rounded-xl border border-border p-4">
            <legend className="px-1 text-sm font-bold">Pilote gratuit (bêta)</legend>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="beta_mode" defaultChecked={value("beta_mode") === "on"} />
              Mode bêta : bandeau « Version bêta » et bouton « Donner mon avis » dans l&apos;espace commerçant
            </label>
            <label className={adminLabel}>
              Code d&apos;accès à l&apos;inscription {signupCode ? "(un code est défini : saisissez-en un autre pour le remplacer)" : "(aucun : inscription libre)"}
              <input name="signup_code" minLength={6} maxLength={64} autoComplete="off" placeholder="Ex. : PILOTE-2026" className={adminInput} />
              <span className="text-xs font-normal text-muted">
                Donné aux testeurs. Gardé secret (jamais affiché, ni ici, ni au journal). Les personnes invitées par un collègue n&apos;en ont pas besoin.
              </span>
            </label>
            {signupCode && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="remove_signup_code" />
                Supprimer le code (inscription libre)
              </label>
            )}
          </fieldset>
        </AdminForm>
        <p className="mt-4 text-xs text-muted">Dernière modification : {formatDateTime(lastUpdate)}. Chaque modification est inscrite au journal.</p>
      </section>
    </div>
  );
}
