import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Carte indisponible",
  robots: { index: false },
};

const CODE_PATTERN = /^[A-Za-z0-9]{10}$/;

// Carte inconnue, en attente d'activation ou désactivée : message simple, sans erreur technique.
// Si le code est transmis, un lien discret permet au commerçant d'activer une carte neuve en 2 clics
// (l'activation reste soumise à la connexion et au statut « en attente », vérifiés par la base).
export default function UnavailableCardPage({
  searchParams,
}: PageProps<"/carte-indisponible">) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
        <h1 className="text-3xl">
          Cette carte n&apos;est <em className="text-accent">pas disponible</em>
        </h1>
        <p className="mt-4 text-muted">
          Elle n&apos;est pas encore reliée à un établissement ou a été désactivée. Merci de vous
          adresser à l&apos;établissement.
        </p>
        <Suspense fallback={null}>
          <ActivateLink searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ActivateLink({
  searchParams,
}: {
  searchParams: PageProps<"/carte-indisponible">["searchParams"];
}) {
  const { code } = await searchParams;
  const validCode =
    typeof code === "string" && CODE_PATTERN.test(code) ? code : null;
  if (!validCode) return null;
  return (
    <div className="mt-6 border-t border-border pt-6 text-sm">
      <p className="text-muted">
        Vous êtes le commerçant et cette carte est neuve ?
      </p>
      <Link
        href={`/tableau-de-bord/cartes?activer=${validCode}`}
        className="mt-3 inline-block rounded-full bg-accent px-5 py-2.5 font-medium text-foreground hover:bg-accent-dark"
      >
        Relier cette carte à ma boutique
      </Link>
    </div>
  );
}
