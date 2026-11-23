import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

// Statistiques des SCANS (jamais présentés comme des avis).

type Row = { day: string; card_id: string; store_id: string | null; source: "nfc" | "qr"; device_type: string | null; redirected: boolean; scans: number };

export const PERIODS = { "7": "7 jours", "30": "30 jours", "365": "12 mois" } as const;
export type Period = keyof typeof PERIODS;

const DAY_MS = 86_400_000;

// Clé « AAAA-MM-JJ » à l'heure de Paris.
function parisDay(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

// Sur 12 mois : une barre par mois. Sinon : une barre par jour.
function buildBuckets(period: Period, now: Date) {
  if (period === "365") {
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return { key, label: d.toLocaleDateString("fr-FR", { month: "short" }) };
    });
  }
  const days = Number(period);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getTime() - (days - 1 - i) * DAY_MS);
    return { key: parisDay(d), label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" }) };
  });
}

function percent(part: number, total: number) {
  return total === 0 ? "—" : `${Math.round((part / total) * 100)} %`;
}

export async function ScanStats({ period, now }: { period: Period; now: Date }) {
  const supabase = await createClient();
  // Début de période : 1er jour du mois il y a 11 mois (12 mois), sinon minuit il y a N-1 jours.
  const since =
    period === "365" ? new Date(now.getFullYear(), now.getMonth() - 11, 1) : new Date(now.getTime() - (Number(period) - 1) * DAY_MS);
  since.setHours(0, 0, 0, 0);

  const [{ data: stats }, { data: cards }, { data: stores }] = await Promise.all([
    supabase.rpc("scan_stats", { p_since: since.toISOString() }),
    supabase.from("cards").select("id, name"),
    supabase.from("stores").select("id, name"),
  ]);
  const rows = (stats ?? []) as Row[];
  const cardNames = new Map((cards ?? []).map((c) => [c.id as string, (c.name as string | null) ?? "Sans nom"]));
  const storeNames = new Map((stores ?? []).map((s) => [s.id as string, s.name as string]));

  const sum = (filter: (r: Row) => boolean) => rows.filter(filter).reduce((n, r) => n + Number(r.scans), 0);
  const total = sum(() => true);
  const nfc = sum((r) => r.source === "nfc");
  const qr = sum((r) => r.source === "qr");
  const redirected = sum((r) => r.redirected);
  const ios = sum((r) => r.device_type === "ios");
  const android = sum((r) => r.device_type === "android");

  // Courbe dans le temps.
  const buckets = buildBuckets(period, now).map((b) => ({
    ...b,
    scans: sum((r) => (period === "365" ? r.day.slice(0, 7) : r.day) === b.key),
  }));
  const maxBucket = Math.max(1, ...buckets.map((b) => b.scans));

  // Classements par carte et par boutique.
  const rank = (keyOf: (r: Row) => string | null, names: Map<string, string>) => {
    const totals = new Map<string, number>();
    rows.forEach((r) => {
      const key = keyOf(r);
      if (key) totals.set(key, (totals.get(key) ?? 0) + Number(r.scans));
    });
    return [...totals.entries()].map(([id, scans]) => ({ id, name: names.get(id) ?? "Carte retirée", scans })).sort((a, b) => b.scans - a.scans);
  };
  const byCard = rank((r) => r.card_id, cardNames);
  const byStore = rank((r) => r.store_id, storeNames);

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
              href={`/tableau-de-bord?periode=${p}`}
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
        <Tile label="Scans" value={total} />
        <Tile label="Redirigés vers Google" value={redirected} hint={percent(redirected, total)} />
        <Tile label="NFC / QR" value={`${nfc} / ${qr}`} hint={total ? `${percent(nfc, total)} NFC` : undefined} />
        <Tile label="iPhone / Android" value={`${ios} / ${android}`} />
      </div>

      {total === 0 ? (
        <p className="mt-8 text-sm text-muted">Aucun scan sur cette période. Approchez un téléphone d&apos;une carte active pour voir les premiers chiffres.</p>
      ) : (
        <>
          {/* Scans dans le temps : une seule série, barres orange avec infobulle */}
          <h3 className="mt-8 font-bold">Scans {period === "365" ? "par mois" : "par jour"}</h3>
          <div className="mt-4 flex h-40 items-end gap-[2px] border-b border-border" role="img" aria-label={`Scans ${period === "365" ? "par mois" : "par jour"}, ${PERIODS[period]}`}>
            {buckets.map((b) => (
              <div key={b.key} className="group relative flex h-full flex-1 items-end">
                <div className="w-full rounded-t bg-accent group-hover:bg-accent-dark" style={{ height: b.scans ? `${Math.max(3, (b.scans / maxBucket) * 100)}%` : 0 }} />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-1 text-xs text-background opacity-0 group-hover:opacity-100">
                  {b.label} : {b.scans} scan{b.scans > 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted">
            <span>{buckets[0].label}</span>
            <span>{buckets[buckets.length - 1].label}</span>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted">Voir le tableau</summary>
            <table className="mt-2 w-full text-left">
              <tbody>
                {buckets.filter((b) => b.scans > 0).map((b) => (
                  <tr key={b.key} className="border-t border-border">
                    <td className="py-1">{b.label}</td>
                    <td className="py-1 text-right tabular-nums">{b.scans}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <Ranking title="Par carte" items={byCard} total={total} />
            <Ranking title="Par boutique" items={byStore} total={total} />
          </div>
        </>
      )}

      <p className="mt-8 text-xs text-muted">
        Un scan correspond à l&apos;ouverture du lien d&apos;une carte. Ce n&apos;est pas un avis : le nombre d&apos;avis réellement publiés sera
        récupéré depuis Google dans une prochaine version.
      </p>
    </section>
  );
}

function Tile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl bg-subtle p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Ranking({ title, items, total }: { title: string; items: { id: string; name: string; scans: number }[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.scans));
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.id}>
            <div className="flex justify-between text-sm">
              <span className="truncate">{item.name}</span>
              <span className="tabular-nums text-muted">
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
