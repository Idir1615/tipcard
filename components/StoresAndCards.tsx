import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/validation";
import { detachCard, setCardStatus } from "@/app/tableau-de-bord/actions";
import { StoreForm } from "@/components/StoreForm";
import { ActivateCardForm } from "@/components/ActivateCardForm";
import { EditStoreForm } from "@/components/EditStoreForm";
import { RenameCardForm } from "@/components/RenameCardForm";

type Card = { id: string; code: string; name: string | null; status: "pending" | "active" | "disabled"; store_id: string | null };
type Store = { id: string; name: string; google_review_url: string | null };

const STATUS_LABELS: Record<Card["status"], string> = {
  pending: "En attente",
  active: "Active",
  disabled: "Désactivée",
};

// Boutiques et cartes de l'organisation (la RLS filtre automatiquement).
export async function StoresAndCards() {
  const supabase = await createClient();
  const [{ data: stores }, { data: cards }] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url").order("created_at"),
    supabase.from("cards").select("id, code, name, status, store_id").order("created_at"),
  ]);
  const storeList = (stores ?? []) as Store[];
  const cardList = (cards ?? []) as Card[];

  return (
    <div className="mt-10 flex flex-col gap-10">
      {storeList.length === 0 ? (
        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-3xl">Ajoutez votre <em className="text-accent">première boutique</em></h2>
          <p className="mt-2 mb-6 text-muted">Chaque boutique a son lien Google « Écrire un avis ».</p>
          <StoreForm />
        </section>
      ) : (
        <>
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
                  <p className="mt-6 text-sm text-muted">Aucune carte pour l&apos;instant.</p>
                ) : (
                  <ul className="mt-6 divide-y divide-border">
                    {storeCards.map((card) => (
                      <li key={card.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="font-bold">{card.name}</p>
                          <p className="truncate font-mono text-xs text-muted">{cardUrl(card.code)}</p>
                          <RenameCardForm card={card} />
                          <p className="mt-1 flex gap-3 text-xs">
                            <span className="text-muted">QR code :</span>
                            <a href={`/tableau-de-bord/cartes/${card.id}/qr`} download className="underline hover:text-accent">PNG</a>
                            <a href={`/tableau-de-bord/cartes/${card.id}/qr?format=svg`} download className="underline hover:text-accent">SVG (imprimeur)</a>
                          </p>
                          <details className="mt-1 text-xs">
                            <summary className="cursor-pointer text-muted hover:text-error">Retirer la carte</summary>
                            <form action={detachCard} className="mt-2 flex flex-wrap items-center gap-2">
                              <input type="hidden" name="card_id" value={card.id} />
                              <span className="text-muted">Elle redeviendra « en attente » et pourra être réactivée avec son code. Les scans passés restent dans vos statistiques.</span>
                              <button type="submit" className="rounded-full border border-error px-3 py-1 text-error hover:bg-error hover:text-background">
                                Confirmer le retrait
                              </button>
                            </form>
                          </details>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-xs font-medium ${card.status === "active" ? "bg-lilas" : "bg-subtle text-muted"}`}>
                            {STATUS_LABELS[card.status]}
                          </span>
                          <form action={setCardStatus}>
                            <input type="hidden" name="card_id" value={card.id} />
                            <input type="hidden" name="status" value={card.status === "active" ? "disabled" : "active"} />
                            <button type="submit" className="rounded-full border border-border px-3 py-1 text-xs hover:bg-subtle">
                              {card.status === "active" ? "Désactiver" : "Réactiver"}
                            </button>
                          </form>
                        </div>
                      </li>
                    ))}
                  </ul>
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
        </>
      )}
    </div>
  );
}
