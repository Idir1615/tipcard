import { createClient } from "@/lib/supabase/server";
import { isGooglePlacesEnabled } from "@/lib/google-places";
import { StoreGoogleButton } from "@/components/StoreGoogleButton";

// Avis Google des boutiques, À CÔTÉ des scans (jamais mélangés : un scan n'est pas un avis).
// Règles Google : la note et le nombre d'avis ne peuvent pas être stockés, donc pas d'historique.
// Ils sont lus en direct, au clic, dans la limite du quota gratuit.
export async function GoogleReviewsSection() {
  if (!isGooglePlacesEnabled()) return null;
  const supabase = await createClient();
  const { data: stores } = await supabase.from("stores").select("id, name, google_place_id").not("google_place_id", "is", null).order("name");
  if (!stores?.length) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-3xl">
        Vos <em className="text-accent">avis Google</em>
      </h2>
      <p className="mt-2 text-sm text-muted">
        Note et nombre d&apos;avis actuels, lus en direct sur Google. Ce sont de vrais avis, à ne pas confondre avec les scans ci-dessus.
      </p>
      <ul className="mt-4 flex flex-col gap-4">
        {stores.map((store) => (
          <li key={store.id} className="border-t border-border pt-4">
            <p className="font-bold">{store.name}</p>
            <StoreGoogleButton placeId={store.google_place_id as string} />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">
        Astuce : notez le nombre d&apos;avis le jour où vous posez vos cartes, puis comparez chaque mois. Google ne nous autorise pas à conserver ces chiffres pour vous.
      </p>
    </section>
  );
}
