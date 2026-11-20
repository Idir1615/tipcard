import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Carte indisponible",
  robots: { index: false },
};

// Carte inconnue, en attente d'activation ou désactivée : message simple, sans erreur technique.
export default function UnavailableCardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
        <h1 className="text-3xl">
          Cette carte n&apos;est <em className="text-accent">pas disponible</em>
        </h1>
        <p className="mt-4 text-muted">
          Elle n&apos;est pas encore activée ou a été désactivée. Merci de vous adresser à l&apos;établissement.
        </p>
      </div>
    </main>
  );
}
