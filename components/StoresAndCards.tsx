import { createClient } from "@/lib/supabase/server";
import { computeStats, evolution, querySince, type ScanRow } from "@/lib/stats";
import { StoreForm } from "@/components/StoreForm";
import { ActivateCardForm } from "@/components/ActivateCardForm";
import { EditStoreForm } from "@/components/EditStoreForm";
import { CardTile, type CardData } from "@/components/CardTile";

type Store = { id: string; name: string; google_review_url: string | null };

// Boutiques et fiches de leurs cartes (la RLS filtre automatiquement).
export async function StoresAndCards({ now }: { now: Date }) {
  const supabase = await createClient();
  const [{ data: stores }, { data: cards }, { data: rows }] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url").order("created_at"),
    supabase.from("cards").select("id, code, name, status, store_id, created_at, activated_at").order("created_at"),
    supabase.rpc("scan_stats", { p_since: querySince("30", now) }),
  ]);
  const storeList = (stores ?? []) as Store[];
  const cardList = (cards ?? []) as CardData[];

  // Scans de chaque carte sur 30 jours, et sur les 30 jours d'avant (évolution).
  const stats = computeStats((rows ?? []) as ScanRow[], "30", now);
  const scans30 = new Map(stats.byCard.map((c) => [c.id, c.scans]));

  if (storeList.length === 0) {
    return (
      <section className="mt-10 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-3xl">
          Ajoutez votre <em className="text-accent">première boutique</em>
        </h2>
        <p className="mt-2 mb-6 text-muted">Chaque boutique a son lien Google « Écrire un avis ».</p>
        <StoreForm />
      </section>
    );
  }

  return (
    <div className="mt-10 flex flex-col gap-10">
      {storeList.map((store) => {
        const storeCards = cardList.filter((card) => card.store_id === store.id);
        return (
          <section key={store.id} className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-3xl">{store.name}</h2>
            <a href={store.google_review_url ?? "#"} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm text-muted underline">
              {store.google_review_url}
            </a>
            <EditStoreForm store={store} />

            {storeCards.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
                Aucune carte dans cette boutique. Activez-en une avec le code inscrit au dos de la carte (formulaire ci-dessous).
              </p>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {storeCards.map((card) => (
                  <CardTile
                    key={card.id}
                    card={card}
                    storeName={store.name}
                    googleReviewUrl={store.google_review_url}
                    scans30={scans30.get(card.id) ?? 0}
                    evolution30={evolution(scans30.get(card.id) ?? 0, stats.previousByCard.get(card.id) ?? 0)}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-6">
          <h3 className="mb-4 font-bold">Activer une carte</h3>
          <ActivateCardForm stores={storeList.map(({ id, name }) => ({ id, name }))} />
        </section>
        <section className="rounded-2xl border border-border bg-card p-6">
          <h3 className="mb-4 font-bold">Ajouter une boutique</h3>
          <StoreForm />
        </section>
      </div>
    </div>
  );
}
