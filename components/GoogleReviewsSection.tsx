import { createClient } from "@/lib/supabase/server";
import { isGooglePlacesEnabled } from "@/lib/google-places";
import { StoreGoogleButton } from "@/components/StoreGoogleButton";
import { StoreMapPanel } from "@/components/StoreMapPanel";

// Avis Google des boutiques, À CÔTÉ des scans (jamais mélangés : un scan n'est pas un avis).
// - Avec la clé Places : fiche détaillée au clic (note, nombre d'avis, 5 avis), dans le quota gratuit.
// - Sans clé (gratuit, sans carte bancaire) : carte Google Maps intégrée ; la note et les avis s'ouvrent dans Google Maps.
//   (La carte sans clé n'affiche pas la note : vérifié le 30/11.)
// Règles Google : ces chiffres ne sont jamais stockés, donc pas d'historique.
export async function GoogleReviewsSection() {
  const placesEnabled = isGooglePlacesEnabled();
  const supabase = await createClient();
  const { data: stores } = await supabase.from("stores").select("id, name, address, google_place_id, google_review_url").order("name");
  if (!stores?.length) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-3xl">
        Vos <em className="text-accent">avis Google</em>
      </h2>
      <p className="mt-2 text-sm text-muted">
        {placesEnabled
          ? "Note et nombre d'avis actuels, lus en direct sur Google."
          : "Cliquez sur « Ouvrir dans Google Maps » pour voir votre note et vos avis."}{" "}
        Ce sont de vrais avis, à ne pas confondre avec les scans ci-dessus.
      </p>
      {/* Répondre aux avis : se fait sur Google (compte Google de la fiche). Lien direct, sans clé ni accès à l'API. */}
      <a
        href="https://business.google.com/reviews"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-block rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90"
      >
        Répondre à mes avis sur Google ↗
      </a>
      <p className="mt-2 text-xs text-muted">Connectez-vous avec le compte Google qui gère votre fiche. Répondre à chaque avis améliore votre visibilité.</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {stores.map((store) =>
          placesEnabled && store.google_place_id ? (
            <div key={store.id} className="rounded-2xl border border-border p-4">
              <p className="font-bold">{store.name}</p>
              <StoreGoogleButton placeId={store.google_place_id} />
            </div>
          ) : (
            <StoreMapPanel key={store.id} store={store} />
          ),
        )}
      </div>
      <p className="mt-4 text-xs text-muted">
        Astuce : notez le nombre d&apos;avis le jour où vous posez vos cartes, puis comparez chaque mois. Google ne nous autorise pas à conserver ces chiffres pour vous.
      </p>
    </section>
  );
}
