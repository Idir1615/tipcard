import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PERIODS, computeStats, formatEvolution, percent, querySince, type Period, type ScanRow } from "@/lib/stats";

export { PERIODS, type Period };

// Statistiques des SCANS (jamais présentés comme des avis). Aucune donnée manquante n'est masquée.
export async function ScanStats({ period, now }: { period: Period; now: Date }) {
  const supabase = await createClient();
  const [{ data: rows }, cardsResult, { data: stores }, { data: team }] = await Promise.all([
    supabase.rpc("scan_stats", { p_since: querySince(period, now) }),
    supabase.from("cards").select("id, name, assigned_user_id"),
    supabase.from("stores").select("id, name"),
    supabase.rpc("list_team_members"),
  ]);
  // Repli tant que la migration 0017 (colonne assigned_user_id) n'est pas exécutée.
  const cards = cardsResult.error ? (await supabase.from("cards").select("id, name")).data : cardsResult.data;
  const scanRows = (rows ?? []) as ScanRow[];
  return (
    <ScanStatsView
      period={period}
      now={now}
      rows={scanRows}
      cards={(cards ?? []) as { id: string; name: string | null; assigned_user_id?: string | null }[]}
      stores={(stores ?? []) as { id: string; name: string }[]}
      team={(team ?? []) as { user_id: string; email: string }[]}
    />
  );
}

type ViewProps = {
  period: Period;
  now: Date;
  rows: ScanRow[];
  cards: { id: string; name: string | null; assigned_user_id?: string | null }[];
  stores: { id: string; name: string }[];
  team: { user_id: string; email: string }[];
  basePath?: string; // liens de période (ex. « /demo »)
};

// Affichage seul (sans accès à la base) : utilisé par le tableau de bord et par la page démo.
export function ScanStatsView({ period, now, rows, cards, stores, team, basePath = "" }: ViewProps) {
  const stats = computeStats(rows, period, now);
  const cardNames = new Map(cards.map((c) => [c.id as string, (c.name as string | null) ?? "Sans nom"]));
  const storeNames = new Map(stores.map((s) => [s.id as string, s.name as string]));
  const named = (items: { id: string; scans: number }[], names: Map<string, string>, fallback: string) =>
    items.map((item) => ({ ...item, name: names.get(item.id) ?? fallback }));
  const byCard = named(stats.byCard, cardNames, "Carte retirée");
  const byStore = named(stats.byStore, storeNames, "Boutique supprimée");

  // Scans par collaborateur : somme des scans des cartes qui lui sont attribuées.
  const assigneeOf = new Map(cards.map((c) => [c.id as string, c.assigned_user_id ?? null]));
  const emailOf = new Map(team.map((m) => [m.user_id, m.email]));
  const collaboratorTotals = new Map<string, number>();
  stats.byCard.forEach(({ id, scans }) => {
    const user = assigneeOf.get(id);
    if (user) collaboratorTotals.set(user, (collaboratorTotals.get(user) ?? 0) + scans);
  });
  const byCollaborator = [...collaboratorTotals.entries()]
    .map(([id, scans]) => ({ id, scans, name: emailOf.get(id) ?? "Collaborateur" }))
    .sort((a, b) => b.scans - a.scans);
  const { total, devices } = stats;
  const unit = period === "365" ? "par mois" : "par jour";

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl">
          Vos <em className="text-accent">scans</em>
        </h2>
        <nav className="flex gap-1 rounded-full bg-subtle p-1 text-sm" aria-label="Période">
          {(Object.keys(PERIODS) as Period[]).map((p) => (
            <Link
              key={p}
              href={`${basePath}?periode=${p}`}
              scroll={false}
              aria-current={p === period ? "page" : undefined}
              className={`rounded-full px-3 py-1 ${p === period ? "bg-card font-medium shadow-sm" : "text-muted hover:text-foreground"}`}
            >
              {PERIODS[p]}
            </Link>
          ))}
        </nav>
      </div>

      {/* Chiffres clés */}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label={`Scans sur ${PERIODS[period]}`} value={total} hint={formatEvolution(stats.evolution)} />
        <Tile label="Aujourd'hui" value={stats.today} />
        <Tile label="Moyenne par jour" value={stats.dailyAverage.toLocaleString("fr-FR")} />
        <Tile label="Redirections" value={stats.redirected} hint={`${stats.destinations.google} vers Google · ${stats.destinations.website} vers votre site`} />
        <Tile label="Carte la plus utilisée" value={byCard[0]?.name ?? "—"} hint={byCard[0] ? `${byCard[0].scans} scans` : undefined} small />
        <Tile label="Boutique la plus active" value={byStore[0]?.name ?? "—"} hint={byStore[0] ? `${byStore[0].scans} scans` : undefined} small />
        <Tile label="NFC / QR" value={`${stats.sources.nfc} / ${stats.sources.qr}`} hint={total ? `${percent(stats.sources.nfc, total)} NFC` : undefined} />
        <div className="rounded-xl bg-subtle p-4">
          <p className="text-xs text-muted">Appareils</p>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 text-sm tabular-nums">
            <dt>iPhone</dt>
            <dd className="text-right font-bold">{devices.ios}</dd>
            <dt>Android</dt>
            <dd className="text-right font-bold">{devices.android}</dd>
            <dt>Ordinateur</dt>
            <dd className="text-right font-bold">{devices.desktop}</dd>
            <dt className="text-muted">Non identifié</dt>
            <dd className="text-right font-bold text-muted">{devices.unknown}</dd>
          </dl>
        </div>
      </div>

      {total === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Aucun scan sur cette période. Approchez un téléphone d&apos;une carte active (ou scannez son QR code) pour voir les premiers chiffres.
        </p>
      ) : (
        <>
          {/* Scans dans le temps : une seule série, barres orange avec infobulle */}
          <h3 className="mt-8 font-bold">Scans {unit}</h3>
          <div className="mt-4 flex h-40 items-end gap-[2px] border-b border-border" role="img" aria-label={`Scans ${unit}, ${PERIODS[period]}`}>
            {stats.timeline.map((b) => (
              <div key={b.key} className="group relative flex h-full flex-1 items-end">
                <div
                  className="w-full rounded-t bg-accent group-hover:bg-accent-dark"
                  style={{ height: b.scans ? `${Math.max(3, (b.scans / Math.max(1, ...stats.timeline.map((t) => t.scans))) * 100)}%` : 0 }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-1 text-xs text-background group-hover:block">
                  {b.label} : {b.scans} scan{b.scans > 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{stats.timeline[0].label}</span>
            <span>{stats.timeline[stats.timeline.length - 1].label}</span>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted">Voir le tableau</summary>
            <table className="mt-2 w-full text-left">
              <tbody>
                {stats.timeline
                  .filter((b) => b.scans > 0)
                  .map((b) => (
                    <tr key={b.key} className="border-t border-border">
                      <td className="py-1">{b.label}</td>
                      <td className="py-1 text-right tabular-nums">{b.scans}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>

          <Podium items={byCard} periodLabel={PERIODS[period]} />

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <Ranking title="Par carte" items={byCard} total={total} />
            <Ranking title="Par boutique" items={byStore} total={total} />
          </div>
          {byCollaborator.length > 0 && (
            <div className="mt-8 md:w-1/2 md:pr-4">
              <Ranking title="Par collaborateur" items={byCollaborator} total={total} />
            </div>
          )}
        </>
      )}

      {/* Définitions : évite les mauvaises interprétations */}
      <dl className="mt-8 grid gap-3 rounded-xl bg-subtle p-4 text-xs text-muted md:grid-cols-3">
        <div>
          <dt className="font-bold text-foreground">Scan</dt>
          <dd>Un téléphone a ouvert le lien d&apos;une de vos cartes (NFC ou QR). Ce n&apos;est pas un avis.</dd>
        </div>
        <div>
          <dt className="font-bold text-foreground">Redirection</dt>
          <dd>
            Le client a été envoyé vers la destination de la carte : votre page d&apos;avis Google ou votre site. Les autres scans ({stats.notRedirected})
            concernent une carte désactivée ou une destination indisponible.
          </dd>
        </div>
        <div>
          <dt className="font-bold text-foreground">Non identifié</dt>
          <dd>Appareil que le navigateur n&apos;a pas permis de reconnaître. Il est compté dans le total, pas masqué.</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">Les avis réellement publiés sont affichés à part, dans « Vos avis Google » (boutiques reliées à Google).</p>
    </section>
  );
}

function Tile({ label, value, hint, small }: { label: string; value: number | string; hint?: string; small?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl bg-subtle p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 truncate font-bold tabular-nums ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Ranking({ title, items, total }: { title: string; items: { id: string; name: string; scans: number }[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.scans));
  return (
    // min-w-0 : sans lui, un nom long réserve toute sa largeur et la page déborde sur téléphone.
    <div className="min-w-0">
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.id}>
            <div className="flex justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{item.name}</span>
              <span className="shrink-0 tabular-nums text-muted">
                {item.scans} · {percent(item.scans, total)}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-subtle">
              <div className="h-2 rounded-full bg-accent" style={{ width: `${(item.scans / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Podium des cartes les plus scannées sur la période (défi « serveur du mois »). Affiché dès 2 cartes scannées.
// Ordre visuel classique : 2e, 1er, 3e. Ce sont des scans, pas des avis.
function Podium({ items, periodLabel }: { items: { id: string; name: string; scans: number }[]; periodLabel: string }) {
  const top = items.filter((i) => i.scans > 0).slice(0, 3);
  if (top.length < 2) return null;
  const places = [
    { rank: 2, item: top[1], height: "h-20", color: "bg-lilas" },
    { rank: 1, item: top[0], height: "h-28", color: "bg-accent" },
    { rank: 3, item: top[2], height: "h-14", color: "bg-beige" },
  ].filter((p) => p.item);
  return (
    <section className="mt-8 rounded-xl border border-border p-5" aria-label="Podium des cartes">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-bold">Podium des cartes</h3>
        <span className="text-xs text-muted">Sur {periodLabel}</span>
      </div>
      <ol className="mt-4 flex items-end justify-center gap-3">
        {places.map(({ rank, item, height, color }) => (
          <li key={item!.id} className="flex min-w-0 max-w-36 flex-1 flex-col items-center text-center">
            <span className="w-full truncate text-sm font-medium" title={item!.name}>
              {item!.name}
            </span>
            <span className="text-xs text-muted tabular-nums">{item!.scans} scans</span>
            <span className={`mt-2 flex w-full items-start justify-center rounded-t-xl pt-2 text-lg font-bold ${height} ${color}`}>
              {rank === 1 ? "1er" : `${rank}e`}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted">Classement par nombre de scans. Une bonne idée de petit défi d&apos;équipe : la carte la plus présentée du mois.</p>
    </section>
  );
}
