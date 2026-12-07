import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDashboardData } from "@/lib/dashboard-data";
import { getSession } from "@/lib/session";
import { can } from "@/lib/roles";
import { evolution } from "@/lib/stats";
import { CardTile } from "@/components/CardTile";
import { StoreMapPanel } from "@/components/StoreMapPanel";
import { ActivateCardForm } from "@/components/ActivateCardForm";
import { QuickLoginQr } from "@/components/QuickLoginQr";
import { formatShortCode } from "@/lib/short-code";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Mes cartes — Insidy NFC" };

const PAGE_SIZE = 20;
const STATUS_FILTERS = { toutes: "Toutes", active: "Actives", disabled: "Désactivées" } as const;
type StatusFilter = keyof typeof STATUS_FILTERS;

export default function CardsPage({ searchParams }: PageProps<"/tableau-de-bord/cartes">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Cards searchParams={searchParams} />
    </Suspense>
  );
}

async function Cards({ searchParams }: { searchParams: PageProps<"/tableau-de-bord/cartes">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const [{ stores, cards, domains, team, stats30, scans30ByCard }, { membership }] = await Promise.all([getDashboardData(new Date()), getSession()]);
  const role = membership?.role ?? null;
  const readOnly = !can.manageCards(role);
  const emailOf = new Map(team.map((m) => [m.user_id, m.email]));
  // Collaborateurs de chaque boutique (pour attribuer une carte).
  const collaboratorsOf = (storeId: string | null) =>
    team.filter((m) => m.role === "collaborator" && m.store_id === storeId).map(({ user_id, email }) => ({ user_id, email }));
  const approvedDomains = domains.filter((d) => d.status === "approved").map((d) => d.domain);

  // Filtres lus dans l'adresse (partageables, et le bouton « retour » du navigateur fonctionne).
  const storeFilter = typeof params.boutique === "string" && stores.some((s) => s.id === params.boutique) ? params.boutique : "";
  const statusFilter: StatusFilter = typeof params.statut === "string" && params.statut in STATUS_FILTERS ? (params.statut as StatusFilter) : "toutes";
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";
  const page = Math.max(1, Number(params.page) || 1);
  // Arrivée depuis le scan d'une carte neuve (/carte-indisponible) : code prérempli.
  const activateCode = typeof params.activer === "string" && /^[A-Za-z0-9]{10}$/.test(params.activer) ? params.activer : "";

  const storeById = new Map(stores.map((s) => [s.id, s]));
  // Cartes envoyées par Insidy à cette entreprise, pas encore reliées à une boutique (migration 0019).
  const toInstall = readOnly ? [] : cards.filter((c) => c.status === "pending");
  // Numéro de chaque carte (1, 2, 3… par ordre de création dans l'entreprise), le même que dans l'admin Insidy.
  // Numéro enregistré (migration 0021, modifiable par Insidy) ; sinon position dans la liste.
  const numberOf = new Map(cards.map((c, i) => [c.id, c.number ?? i + 1]));
  toInstall.sort((a, b) => (numberOf.get(a.id) ?? 0) - (numberOf.get(b.id) ?? 0));
  const filtered = cards.filter(
    (c) =>
      c.status !== "pending" &&
      (!storeFilter || c.store_id === storeFilter) &&
      (statusFilter === "toutes" || c.status === statusFilter) &&
      (!search || `${c.name ?? ""} ${c.code}`.toLowerCase().includes(search.toLowerCase())),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const linkTo = (changes: Record<string, string | number>) => {
    const next = new URLSearchParams();
    const merged = { boutique: storeFilter, statut: statusFilter === "toutes" ? "" : statusFilter, q: search, ...changes };
    Object.entries(merged).forEach(([k, v]) => {
      // Valeurs par défaut (vide, page 1) omises : adresses plus courtes.
      const value = String(v);
      if (value !== "" && !(k === "page" && value === "1")) next.set(k, value);
    });
    const query = next.toString();
    return `/tableau-de-bord/cartes${query ? `?${query}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        {role === "collaborator" ? "Ma" : "Mes"} <em className="text-accent">{role === "collaborator" ? "carte" : "cartes"}</em>
      </h1>

      {/* Filtres : formulaire GET classique, fonctionne même sans JavaScript (inutiles pour un collaborateur). */}
      {!readOnly && (
      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
        <label className="flex flex-col gap-1 font-medium">
          Boutique
          <select name="boutique" defaultValue={storeFilter} className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal">
            <option value="">Toutes les boutiques</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Statut
          <select name="statut" defaultValue={statusFilter} className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal">
            {Object.entries(STATUS_FILTERS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-40 flex-1 flex-col gap-1 font-medium">
          Recherche
          <input name="q" defaultValue={search} placeholder="Nom ou identifiant" className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal" />
        </label>
        <button type="submit" className="rounded-full bg-foreground px-5 py-2 font-medium text-background hover:opacity-90">
          Filtrer
        </button>
        {(storeFilter || statusFilter !== "toutes" || search) && (
          <Link href="/tableau-de-bord/cartes" className="py-2 text-muted underline hover:text-foreground">
            Réinitialiser
          </Link>
        )}
      </form>
      )}

      <p className="text-sm text-muted">
        {filtered.length} carte{filtered.length > 1 ? "s" : ""}
        {pageCount > 1 && ` · page ${currentPage} sur ${pageCount}`}
      </p>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
          {cards.some((c) => c.status !== "pending")
            ? "Aucune carte ne correspond à ces filtres."
            : readOnly
              ? "Aucune carte ne vous est attribuée pour l'instant. Demandez à votre responsable de vous en attribuer une."
              : "Aucune carte activée pour l'instant. Activez la première avec le code inscrit au dos de la carte."}
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {visible.map((card) => {
            const store = card.store_id ? storeById.get(card.store_id) : undefined;
            return (
              // Carte NFC à gauche, carte Google Maps de sa boutique à droite.
              <div key={card.id} className="grid gap-4 lg:grid-cols-2">
                <CardTile
                  card={card}
                  storeName={store?.name ?? "—"}
                  googleReviewUrl={store?.google_review_url ?? null}
                  scans30={scans30ByCard.get(card.id) ?? 0}
                  evolution30={evolution(scans30ByCard.get(card.id) ?? 0, stats30.previousByCard.get(card.id) ?? 0)}
                  approvedDomains={approvedDomains}
                  readOnly={readOnly}
                  collaborators={collaboratorsOf(card.store_id)}
                  assigneeEmail={card.assigned_user_id ? (emailOf.get(card.assigned_user_id) ?? null) : null}
                />
                {store && <StoreMapPanel store={store} />}
              </div>
            );
          })}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-2 text-sm">
          {currentPage > 1 && (
            <Link href={linkTo({ page: currentPage - 1 })} className="rounded-full border border-border px-4 py-2 hover:bg-subtle">
              ← Précédente
            </Link>
          )}
          <span className="px-2 text-muted">
            {currentPage} / {pageCount}
          </span>
          {currentPage < pageCount && (
            <Link href={linkTo({ page: currentPage + 1 })} className="rounded-full border border-border px-4 py-2 hover:bg-subtle">
              Suivante →
            </Link>
          )}
        </nav>
      )}

      {toInstall.length > 0 && stores.length > 0 && (
        <section className="order-first rounded-2xl border border-accent bg-card p-6">
          <h2 className="text-2xl">
            {toInstall.length} carte{toInstall.length > 1 ? "s" : ""} <em className="text-accent">à installer</em>
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">Insidy vous a envoyé ces cartes. Pour chacune : choisissez la boutique, donnez-lui un nom (ex. Comptoir), et c&apos;est prêt.</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {toInstall.map((c) => (
              <li key={c.id} className="rounded-2xl border border-border p-4">
                <p className="mb-3 flex items-center gap-3 text-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold">{numberOf.get(c.id)}</span>
                  <span>
                    <span className="font-medium">Carte n°{numberOf.get(c.id)}</span>{" "}
                    <span className="font-mono text-xs text-muted">{formatShortCode(c.short_code) || c.code}</span>
                  </span>
                </p>
                <ActivateCardForm stores={stores.map(({ id, name }) => ({ id, name }))} fixedCode={c.code} defaultName={`Carte ${numberOf.get(c.id)}`} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!readOnly && (
      <section id="activer" className={`rounded-2xl border bg-card p-6 md:max-w-3xl ${activateCode ? "order-first border-accent" : "border-border"}`}>
        <h2 className="mb-4 text-2xl">Relier une carte</h2>
        {stores.length === 0 ? (
          <p className="text-sm text-muted">
            Ajoutez d&apos;abord une boutique dans{" "}
            <Link href="/tableau-de-bord/boutiques" className="underline">
              Mes boutiques
            </Link>
            .
          </p>
        ) : activateCode ? (
          // Arrivée depuis le scan d'une carte : le code est déjà connu, formulaire direct.
          <>
            <p className="mb-4 text-sm text-muted">Carte scannée : choisissez sa boutique et donnez-lui un nom.</p>
            <ActivateCardForm stores={stores.map(({ id, name }) => ({ id, name }))} initialCode={activateCode} />
          </>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-6 md:flex-row md:items-center">
              <ol className="flex flex-1 flex-col gap-3 text-sm">
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-bold">1</span>
                  <span>Ouvrez ce site sur votre téléphone et connectez-vous (sur ordinateur : bouton « Me connecter sur mon téléphone »).</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-bold">2</span>
                  <span>Approchez le téléphone de la carte.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-bold">3</span>
                  <span>Touchez « Relier cette carte à ma boutique », choisissez la boutique : c&apos;est prêt.</span>
                </li>
              </ol>
              {/* Sur ordinateur seulement : QR de connexion directe sur le téléphone (migration 0020). */}
              <div className="hidden md:block">
                <QuickLoginQr />
              </div>
            </div>
            <details className="border-t border-border pt-4 text-sm">
              <summary className="cursor-pointer text-muted hover:text-foreground">J&apos;ai un code</summary>
              <div className="mt-4">
                <ActivateCardForm stores={stores.map(({ id, name }) => ({ id, name }))} />
              </div>
            </details>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
