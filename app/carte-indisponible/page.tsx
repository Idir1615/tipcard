import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Carte indisponible",
  robots: { index: false },
};

// Carte inconnue, en attente d'activation ou désactivée : message simple, sans erreur technique.
export default function UnavailableCardPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-semibold text-zinc-900">Cette carte n&apos;est pas disponible</h1>
        <p className="mt-3 text-zinc-600">
          Elle n&apos;est pas encore activée ou a été désactivée. Merci de vous adresser à l&apos;établissement.
        </p>
      </div>
    </main>
  );
}
