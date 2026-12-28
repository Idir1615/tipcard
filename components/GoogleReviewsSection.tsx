import Link from "next/link";
import { getSession } from "@/lib/session";
import { isGoogleBusinessEnabled } from "@/lib/google-oauth";
import { BusinessReviews } from "@/components/BusinessReviews";
import { isGooglePlacesEnabled } from "@/lib/google-places";
import { StoreGoogleButton } from "@/components/StoreGoogleButton";
import { StoreMapPanel } from "@/components/StoreMapPanel";

// Avis Google des boutiques (page « Avis Google »), séparés des scans : un scan n'est jamais un avis.
// - Avec la clé Places : fiche détaillée au clic (note, nombre d'avis, 5 avis), dans le quota gratuit.
// - Sans clé (gratuit, sans carte bancaire) : carte Google Maps intégrée ; la note et les avis s'ouvrent dans Google Maps.
//   (La carte sans clé n'affiche pas la note : vérifié le 30/11.)
// Règles Google : ces chiffres ne sont jamais stockés, donc pas d'historique.
export async function GoogleReviewsSection() {
  const placesEnabled = isGooglePlacesEnabled();
  const { supabase, organization, membership } = await getSession();
  // google_location_name : migration 0022 (repli sans la colonne tant qu'elle n'est pas exécutée).
  const withLocation = await supabase.from("stores").select("id, name, address, google_place_id, google_review_url, google_location_name").order("name");
  const stores = (withLocation.error
    ? (await supabase.from("stores").select("id, name, address, google_place_id, google_review_url").order("name")).data
    : withLocation.data) as { id: string; name: string; address: string | null; google_place_id: string | null; google_review_url: string | null; google_location_name?: string | null }[] | null;
  if (!stores?.length) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6 text-sm text-muted">
        Ajoutez d&apos;abord votre boutique dans{" "}
        <Link href="/tableau-de-bord/boutiques" className="font-medium text-foreground underline">
          Mes boutiques
        </Link>{" "}
        : ses avis Google apparaîtront ici.
      </section>
    );
  }
  // Compte Google connecté (API Business Profile) : tous les avis + réponses pour les boutiques reliées à leur fiche.
  const { data: connection } = isGoogleBusinessEnabled() ? await supabase.rpc("google_connection_status").maybeSingle() : { data: null };
  const businessConnected = Boolean((connection as { connected?: boolean } | null)?.connected) && !!organization;
  // Toutes les boutiques reliées à leur fiche : avis et réponses directement ici, plus besoin du lien vers Google.
  const allLinked = businessConnected && stores.every((s) => s.google_location_name);

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <p className="text-sm text-muted">
        {allLinked
          ? "Tous vos avis, lus en direct sur Google. Répondez directement ici : vos réponses sont publiées sur Google."
          : placesEnabled
            ? "Note et nombre d'avis actuels, lus en direct sur Google."
            : "Cliquez sur « Ouvrir dans Google Maps » pour voir votre note et vos avis."}{" "}
        Ce sont de vrais avis, à ne pas confondre avec les scans (page Statistiques).
      </p>
      {!businessConnected && membership?.role === "owner" && isGoogleBusinessEnabled() && (
        <p className="mt-3 rounded-xl bg-subtle p-3 text-sm">
          Pour voir <strong>tous</strong> vos avis ici et y répondre sans quitter Insidy :{" "}
          <Link href="/tableau-de-bord/parametres#google" className="font-medium underline">
            connectez votre compte Google
          </Link>
          .
        </p>
      )}
      {!allLinked && (
        <>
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
        </>
      )}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {stores.map((store) =>
          businessConnected && store.google_location_name ? (
            <BusinessReviews
              key={store.id}
              organizationId={organization!.id}
              storeName={store.name}
              locationName={store.google_location_name}
              canReply={membership?.role === "owner" || (membership?.role === "manager" && membership.store_id === store.id)}
            />
          ) : placesEnabled && store.google_place_id ? (
            <div key={store.id} className="rounded-2xl border border-border p-4">
              <p className="font-bold">{store.name}</p>
              <StoreGoogleButton placeId={store.google_place_id} />
            </div>
          ) : (
            <StoreMapPanel key={store.id} store={store} />
          ),
        )}
      </div>
      {!allLinked && (
        <p className="mt-4 text-xs text-muted">
          Astuce : notez le nombre d&apos;avis le jour où vous posez vos cartes, puis comparez chaque mois. Google ne nous autorise pas à conserver ces chiffres
          pour vous.
        </p>
      )}
    </section>
  );
}
