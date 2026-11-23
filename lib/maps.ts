// Liens et carte Google Maps d'une boutique — GRATUITS.
// - Lien « Ouvrir dans Google Maps » : format officiel « Maps URLs », sans clé ni coût.
// - Carte intégrée : Maps Embed API officielle (gratuite, sans limite) si NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY est
//   renseignée (clé publique par nature, à restreindre au domaine du site) ; sinon, carte Google intégrée sans clé.

type MapStore = { name: string; address: string | null; google_place_id?: string | null };

function query(store: MapStore): string {
  return store.address ? `${store.name}, ${store.address}` : store.name;
}

// Carte affichable seulement si Google peut trouver l'établissement : adresse ou fiche Google reliée.
export function canShowMap(store: MapStore): boolean {
  return Boolean(store.address || store.google_place_id);
}

export function mapEmbedUrl(store: MapStore): string {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
  if (key) {
    const q = store.google_place_id ? `place_id:${store.google_place_id}` : query(store);
    return `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({ key, q, language: "fr" })}`;
  }
  return `https://maps.google.com/maps?${new URLSearchParams({ q: query(store), hl: "fr", z: "16", output: "embed" })}`;
}

export function mapsOpenUrl(store: MapStore): string {
  const params = new URLSearchParams({ api: "1", query: query(store) });
  if (store.google_place_id) params.set("query_place_id", store.google_place_id);
  return `https://www.google.com/maps/search/?${params}`;
}
