import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { CreateBatchForm } from "@/components/admin/CreateBatchForm";
import { AdminCardAction } from "@/components/admin/AdminCardAction";
import { PageSkeleton } from "@/components/Skeleton";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { AdminForm } from "@/components/admin/AdminForm";
import { adminSetCardNumber } from "@/app/admin/actions";
import { UUID_PATTERN, cardUrl } from "@/lib/validation";
import { formatShortCode } from "@/lib/short-code";

const PAGE_SIZE = 50;
const STATUS = { pending: "Vierge", active: "Active", disabled: "Désactivée" } as const;

export default function AdminCardsPage({ searchParams }: PageProps<"/admin/cartes">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Cards searchParams={searchParams} />
    </Suspense>
  );
}

async function Cards({ searchParams }: { searchParams: PageProps<"/admin/cartes">["searchParams"] }) {
  await connection();
  const { db } = await requireAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().replace(/[^A-Za-z0-9]/g, "").slice(0, 10) : "";
  const status = typeof params.statut === "string" && params.statut in STATUS ? params.statut : "";
  const batch = typeof params.lot === "string" ? params.lot.slice(0, 60) : "";
  const page = Math.max(1, Number(params.page) || 1);
  // Filtre par entreprise : id d'entreprise, ou « stock » pour les cartes vierges sans client.
  const orgFilter = typeof params.entreprise === "string" && (params.entreprise === "stock" || UUID_PATTERN.test(params.entreprise)) ? params.entreprise : "";

  // Requête filtrée et paginée côté base (prévu pour des milliers de cartes).
  // short_code : migration 0019 (repli sans la colonne tant qu'elle n'est pas exécutée).
  const buildQuery = (fields: string) => {
    let query = db
      .from("cards")
      .select(`${fields}, organizations(name), stores(name)`, { count: "exact" })
      // Rangement par entreprise (cartes d'une même entreprise regroupées, stock à la fin), puis les plus récentes.
      .order("organization_id", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    if (search) query = search.length === 6 && fields.includes("short_code") ? query.or(`code.ilike.%${search}%,short_code.eq.${search.toUpperCase()}`) : query.ilike("code", `%${search}%`);
    if (status) query = query.eq("status", status);
    if (batch) query = query.eq("batch_label", batch);
    if (orgFilter) query = orgFilter === "stock" ? query.is("organization_id", null) : query.eq("organization_id", orgFilter);
    return query;
  };
  const BASE_FIELDS = "id, code, name, status, batch_label, created_at, organization_id";

  const [first, { data: batchRows }, { data: orgs }] = await Promise.all([
    buildQuery(`${BASE_FIELDS}, short_code, number`),
    db.from("cards").select("batch_label").not("batch_label", "is", null),
    db.from("organizations").select("id, name").order("name"),
  ]);
  // Replis : sans la colonne number (migration 0021), puis sans short_code (0019).
  let result = first;
  if (result.error) result = await buildQuery(`${BASE_FIELDS}, short_code`);
  if (result.error) result = await buildQuery(BASE_FIELDS);
  const cards = result.data as unknown as ({ id: string; code: string; short_code?: string; number?: number | null; name: string | null; status: string; batch_label: string | null; organization_id: string | null; organizations: unknown; stores: unknown }[] | null);
  const count = result.count;

  // Sections par entreprise (ordre alphabétique), cartes en stock à la fin.
  const groupMap = new Map<string, { key: string; orgId: string | null; name: string; cards: NonNullable<typeof cards> }>();
  (cards ?? []).forEach((card) => {
    const key = card.organization_id ?? "stock";
    const orgName = (card.organizations as { name: string } | null)?.name ?? "Entreprise";
    if (!groupMap.has(key)) groupMap.set(key, { key, orgId: card.organization_id, name: card.organization_id ? orgName : "Stock (cartes vierges, sans client)", cards: [] });
    groupMap.get(key)!.cards.push(card);
  });
  // Numéro de chaque carte dans son entreprise (1, 2, 3… par ordre de création), le même que voit le commerçant.
  const orgIdsOnPage = [...new Set((cards ?? []).map((c) => c.organization_id).filter((id): id is string => !!id))];
  const numberOf = new Map<string, number>();
  const hasStoredNumbers = (cards ?? []).some((c) => c.number != null);
  (cards ?? []).forEach((c) => c.number != null && numberOf.set(c.id, c.number));
  if (orgIdsOnPage.length && !hasStoredNumbers) {
    const { data: orgCards } = await db.from("cards").select("id, organization_id").in("organization_id", orgIdsOnPage).order("created_at").order("id");
    const counters = new Map<string, number>();
    (orgCards ?? []).forEach((c) => {
      const n = (counters.get(c.organization_id as string) ?? 0) + 1;
      counters.set(c.organization_id as string, n);
      numberOf.set(c.id as string, n);
    });
  }
  groupMap.forEach((g) => g.cards.sort((a, b) => (numberOf.get(a.id) ?? 1e9) - (numberOf.get(b.id) ?? 1e9)));
  const groups = [...groupMap.values()].sort((a, b) => (a.orgId ? 0 : 1) - (b.orgId ? 0 : 1) || a.name.localeCompare(b.name, "fr"));
  const batches = [...new Set((batchRows ?? []).map((b) => b.batch_label as string))].sort();
  const pageCount = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const pageLink = (p: number) => {
    const q = new URLSearchParams({ ...(search && { q: search }), ...(status && { statut: status }), ...(batch && { lot: batch }), ...(orgFilter && { entreprise: orgFilter }), ...(p > 1 && { page: String(p) }) });
    return `/admin/cartes${q.size ? `?${q}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Cartes et <em className="text-accent">lots</em>
      </h1>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl">Créer un lot de cartes</h2>
        <p className="mt-1 mb-4 text-sm text-muted">
          Chaque carte reçoit un code secret de 10 caractères (écrit dans la puce) et un code court à imprimer (ex. K7M-4PX). Choisissez le client : ses cartes
          apparaîtront directement dans son espace, « à installer », sans code à taper. Téléchargez ensuite la liste (CSV) pour écrire les puces.
        </p>
        <CreateBatchForm organizations={(orgs ?? []) as { id: string; name: string }[]} />
      </section>

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
        <label className="flex flex-col gap-1 font-medium">
          Code
          <input name="q" defaultValue={search} placeholder="Ex. : QXopA58jdZ ou K7M4PX" className="rounded-lg border border-border bg-subtle px-3 py-2 font-mono font-normal" />
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Entreprise
          <select name="entreprise" defaultValue={orgFilter} className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal">
            <option value="">Toutes</option>
            <option value="stock">Stock (sans client)</option>
            {(orgs ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Statut
          <select name="statut" defaultValue={status} className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal">
            <option value="">Tous</option>
            {Object.entries(STATUS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Lot
          <select name="lot" defaultValue={batch} className="rounded-lg border border-border bg-subtle px-3 py-2 font-normal">
            <option value="">Tous les lots</option>
            {batches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-full bg-foreground px-5 py-2 font-medium text-background">
          Filtrer
        </button>
        {batch && (
          <a href={`/admin/cartes/export?lot=${encodeURIComponent(batch)}`} className="py-2 underline">
            Exporter ce lot (CSV)
          </a>
        )}
      </form>

      <p className="text-sm text-muted">
        {count ?? 0} carte{(count ?? 0) > 1 ? "s" : ""} · page {page} sur {pageCount}
      </p>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="p-3 font-normal">N°</th>
              <th className="p-3 font-normal">Code</th>
              <th className="p-3 font-normal">Statut</th>
              <th className="p-3 font-normal">Lot</th>
              <th className="p-3 font-normal">Boutique</th>
              <th className="p-3 font-normal">Nom</th>
              <th className="p-3 font-normal">Lien de la puce</th>
              <th className="p-3 font-normal">QR</th>
              <th className="p-3 font-normal">Actions</th>
            </tr>
          </thead>
          {groups.map((group) => (
          <tbody key={group.key} className="border-t-2 border-border">
            <tr className="bg-subtle">
              <th colSpan={9} className="p-3 text-left font-medium">
                {group.orgId ? (
                  <Link href={`/admin/entreprises/${group.orgId}`} className="underline hover:text-accent">
                    {group.name}
                  </Link>
                ) : (
                  <span className="text-muted">{group.name}</span>
                )}
                <span className="ml-2 text-xs font-normal text-muted">
                  {group.cards.length} carte{group.cards.length > 1 ? "s" : ""}
                </span>
              </th>
            </tr>
            {group.cards.map((card) => {
              const org = card.organizations as unknown as { name: string } | null;
              const store = card.stores as unknown as { name: string } | null;
              return (
                <tr key={card.id} className="border-t border-border align-top">
                  <td className="p-3">
                    {numberOf.has(card.id) ? (
                      <details>
                        <summary className="cursor-pointer text-base font-bold tabular-nums hover:text-accent" title="Changer le numéro">
                          {numberOf.get(card.id)}
                        </summary>
                        <AdminForm action={adminSetCardNumber} submitLabel="OK" className="mt-1 flex items-center gap-1">
                          <input type="hidden" name="card_id" value={card.id} />
                          <input name="number" type="number" min={1} max={9999} required defaultValue={numberOf.get(card.id)} className="w-16 rounded-lg border border-border bg-subtle px-2 py-1" />
                        </AdminForm>
                      </details>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="p-3 font-mono">
                    {card.code}
                    {card.short_code && <span className="block text-xs text-muted">{formatShortCode(card.short_code)}</span>}
                  </td>
                  <td className="p-3">{card.status === "pending" && card.organization_id ? "À installer" : STATUS[card.status as keyof typeof STATUS]}</td>
                  <td className="p-3 text-muted">{card.batch_label ?? "—"}</td>
                  <td className="p-3">{org ? (store?.name ?? <span className="text-muted">À choisir par le client</span>) : <span className="text-muted">—</span>}</td>
                  <td className="p-3">{card.name ?? "—"}</td>
                  {/* Lien à écrire dans la puce NFC (ex. avec l'appli NFC Tools). */}
                  <td className="p-3">
                    <CopyLinkButton url={cardUrl(card.code)} label="Copier le lien NFC" />
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    <a href={`/admin/cartes/${card.id}/qr`} download className="underline">
                      PNG
                    </a>{" "}
                    ·{" "}
                    <a href={`/admin/cartes/${card.id}/qr?format=svg`} download className="underline">
                      SVG
                    </a>
                  </td>
                  <td className="flex flex-col gap-1 p-3">
                    {card.status !== "pending" && (
                      <>
                        <AdminCardAction
                          action="adminSetCardStatus"
                          fields={{ card_id: card.id, status: card.status === "active" ? "disabled" : "active" }}
                          label={card.status === "active" ? "Désactiver" : "Réactiver"}
                          confirmLabel="Confirmer"
                        />
                        <AdminCardAction action="adminDetachCard" fields={{ card_id: card.id }} label="Retirer de l'entreprise" confirmLabel="Confirmer le retrait" />
                      </>
                    )}
                    {/* Supprimer : carte perdue, cassée ou créée par erreur. Ses scans disparaissent avec elle. */}
                    <AdminCardAction
                      action="adminDeleteCard"
                      fields={{ card_id: card.id }}
                      label="Supprimer"
                      confirmLabel={card.status === "pending" ? "Supprimer la carte" : "Supprimer (la carte et ses scans)"}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
          ))}
        </table>
        {(cards ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted">Aucune carte ne correspond.</p>}
      </div>

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="flex justify-center gap-2 text-sm">
          {page > 1 && (
            <Link href={pageLink(page - 1)} className="rounded-full border border-border px-4 py-2">
              ← Précédente
            </Link>
          )}
          {page < pageCount && (
            <Link href={pageLink(page + 1)} className="rounded-full border border-border px-4 py-2">
              Suivante →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
