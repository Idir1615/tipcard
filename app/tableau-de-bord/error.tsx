"use client";

// Erreur pendant le chargement d'une page de l'espace commerçant (réseau coupé, base indisponible…).
// Jamais de message technique : une explication simple et un bouton pour réessayer.
export default function DashboardError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border border-border bg-card p-8 text-center">
      <h1 className="text-4xl">
        Un petit <em className="text-accent">souci</em>
      </h1>
      <p className="mt-4 text-muted">
        Impossible de charger cette page pour le moment. Vérifiez votre connexion internet, puis réessayez. Vos cartes continuent de fonctionner normalement.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-full bg-accent px-6 py-3 font-medium text-foreground transition-colors hover:bg-accent-dark"
      >
        Réessayer
      </button>
    </div>
  );
}
