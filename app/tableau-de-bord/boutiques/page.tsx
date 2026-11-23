import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDashboardData } from "@/lib/dashboard-data";
import { EditStoreForm } from "@/components/EditStoreForm";
import { StoreForm } from "@/components/StoreForm";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Mes boutiques — Insidy NFC" };

export default function StoresPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Stores />
    </Suspense>
  );
}

async function Stores() {
  await connection();
  const { stores, cards, stats30 } = await getDashboardData(new Date());
  const scansByStore = new Map(stats30.byStore.map((s) => [s.id, s.scans]));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Mes <em className="text-accent">boutiques</em>
      </h1>

      {stores.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Aucune boutique pour l&apos;instant. Ajoutez la première avec le formulaire ci-dessous.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {stores.map((store) => {
            const storeCards = cards.filter((c) => c.store_id === store.id);
            const active = storeCards.filter((c) => c.status === "active").length;
            return (
              <section key={store.id} className="rounded-2xl border border-border bg-card p-6">
                <h2 className="truncate text-3xl">{store.name}</h2>
                <a href={store.google_review_url ?? "#"} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-sm text-muted underline">
                  Voir la page Google ↗
                </a>
                <dl className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-muted">Cartes actives</dt>
                    <dd className="text-2xl font-bold tabular-nums">
                      {active} / {storeCards.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Scans sur 30 jours</dt>
                    <dd className="text-2xl font-bold tabular-nums">{scansByStore.get(store.id) ?? 0}</dd>
                  </div>
                </dl>
                <Link href={`/tableau-de-bord/cartes?boutique=${store.id}`} className="mt-4 inline-block text-sm underline hover:text-accent">
                  Voir les cartes de cette boutique
                </Link>
                <EditStoreForm store={store} />
              </section>
            );
          })}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-xl">
        <h2 className="mb-4 text-2xl">Ajouter une boutique</h2>
        <StoreForm />
      </section>
    </div>
  );
}
