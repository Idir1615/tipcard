import Link from "next/link";
import { canShowMap, mapEmbedUrl, mapsOpenUrl } from "@/lib/maps";

// Panneau Google Maps d'une boutique, affiché à droite de ses cartes NFC.
// La carte Google montre d'elle-même la fiche de l'établissement (nom, note, nombre d'avis).
export function StoreMapPanel({
  store,
}: {
  store: { name: string; address: string | null; google_place_id: string | null; google_review_url: string | null };
}) {
  if (!canShowMap(store)) {
    return (
      <aside className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted">
        <p className="font-medium text-foreground">Carte Google Maps de « {store.name} »</p>
        <p>Ajoutez l&apos;adresse de la boutique pour afficher sa carte et sa fiche Google.</p>
        <Link href="/tableau-de-bord/boutiques" className="rounded-full border border-border px-4 py-2 text-foreground hover:bg-subtle">
          Ajouter l&apos;adresse
        </Link>
      </aside>
    );
  }

  return (
    <aside className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <iframe
        title={`Carte Google Maps de ${store.name}`}
        src={mapEmbedUrl(store)}
        className="h-72 w-full border-0 lg:h-full lg:min-h-80"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 text-sm">
        <div className="min-w-0">
          <p className="truncate font-bold">{store.name}</p>
          {store.address && <p className="truncate text-xs text-muted">{store.address}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={mapsOpenUrl(store)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-subtle">
            Ouvrir dans Google Maps ↗
          </a>
          {store.google_review_url && (
            <a href={store.google_review_url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-subtle">
              Page d&apos;avis ↗
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}
