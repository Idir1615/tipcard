import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDashboardData } from "@/lib/dashboard-data";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { redirect } from "next/navigation";
import { EditStoreForm } from "@/components/EditStoreForm";
import { StoreForm } from "@/components/StoreForm";
import { RequestDomainForm } from "@/components/DomainForms";
import { GooglePlaceSearch } from "@/components/GooglePlaceSearch";
import { StoreGoogleButton } from "@/components/StoreGoogleButton";
import { isGooglePlacesEnabled } from "@/lib/google-places";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Mes boutiques — Insidy NFC" };

const DOMAIN_STATUS = {
  pending: { label: "En cours de vérification", className: "bg-subtle text-muted" },
  approved: { label: "Validé", className: "bg-lilas" },
  rejected: { label: "Refusé", className: "bg-subtle text-error" },
} as const;

export default function StoresPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Stores />
    </Suspense>
  );
}

async function Stores() {
  await connection();
  const [{ stores, cards, domains, stats30 }, { membership }] = await Promise.all([getDashboardData(new Date()), getSession()]);
  const role = membership?.role ?? null;
  // Le collaborateur n'a pas de page boutiques (il consulte ses cartes).
  if (role === "collaborator") redirect("/tableau-de-bord/cartes");
  const isOwner = can.manageStores(role);
  const scansByStore = new Map(stats30.byStore.map((s) => [s.id, s.scans]));
  const googleEnabled = isGooglePlacesEnabled();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        {isOwner ? "Mes" : "Ma"} <em className="text-accent">{isOwner ? "boutiques" : "boutique"}</em>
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
                {store.google_place_id && <p className="mt-1 text-xs text-muted">Reliée à sa fiche Google</p>}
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
                {store.google_place_id && googleEnabled && <StoreGoogleButton placeId={store.google_place_id} />}
                {!store.google_place_id && googleEnabled && (
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium underline hover:text-accent">Relier à ma fiche Google (note et avis)</summary>
                    <p className="mt-2 mb-3 text-xs text-muted">
                      Cherchez votre établissement : sa note et ses avis apparaîtront dans « Avis Google », et le lien d&apos;avis des cartes sera le lien officiel de Google.
                    </p>
                    <GooglePlaceSearch storeId={store.id} />
                  </details>
                )}
                <EditStoreForm store={store} />
              </section>
            );
          })}
        </div>
      )}

      {/* Sites de l'entreprise et création de boutiques : admin de l'organisation uniquement. */}
      {isOwner && (
      <>
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl">
          Sites de <em className="text-accent">l&apos;entreprise</em>
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Vos cartes peuvent aussi envoyer vers une page de votre site (menu, réservation, catalogue…). Pour la sécurité de vos clients, chaque site est
          vérifié par Insidy avant de pouvoir être utilisé.
        </p>
        {domains.length > 0 && (
          <ul className="mb-5 divide-y divide-border text-sm">
            {domains.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-medium">{d.domain}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${DOMAIN_STATUS[d.status].className}`}>{DOMAIN_STATUS[d.status].label}</span>
              </li>
            ))}
          </ul>
        )}
        <RequestDomainForm />
      </section>

      <section className="rounded-2xl border border-border bg-card p-6 md:max-w-2xl">
        <h2 className="text-2xl">+ Ajouter une boutique</h2>
        {googleEnabled ? (
          <>
            <p className="mt-1 mb-4 text-sm text-muted">Retrouvez votre établissement sur Google : le lien d&apos;avis est créé automatiquement.</p>
            <GooglePlaceSearch />
            <details className="mt-6 text-sm">
              <summary className="cursor-pointer text-muted hover:text-foreground">Ou ajouter la boutique à la main</summary>
              <div className="mt-4">
                <StoreForm />
              </div>
            </details>
          </>
        ) : (
          <div className="mt-4">
            <StoreForm />
          </div>
        )}
      </section>
      </>
      )}
    </div>
  );
}
