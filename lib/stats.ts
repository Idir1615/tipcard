// Calculs des statistiques de scans (sans accès à la base : testables).
// Règle : un scan n'est jamais un avis ; aucune donnée manquante n'est masquée.

export type ScanRow = {
  day: string; // « AAAA-MM-JJ », heure de Paris
  card_id: string;
  store_id: string | null;
  source: "nfc" | "qr";
  device_type: string | null;
  redirected: boolean;
  destination_type?: "google_review" | "website" | null;
  scans: number;
};

export const PERIODS = { "7": "7 jours", "30": "30 jours", "365": "12 mois" } as const;
export type Period = keyof typeof PERIODS;

const DAY_MS = 86_400_000;

// Clé « AAAA-MM-JJ » à l'heure de Paris.
export function parisDay(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

function monthStart(now: Date, monthsBack: number): string {
  const [year, month] = parisDay(now).split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 - monthsBack, 1));
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((Date.parse(toKey) - Date.parse(fromKey)) / DAY_MS) + 1;
}

// Période en cours et période précédente de même durée (pour l'évolution).
export function periodWindows(period: Period, now: Date) {
  const today = parisDay(now);
  if (period === "365") {
    return { today, start: monthStart(now, 11), previousStart: monthStart(now, 23) };
  }
  const days = Number(period);
  return {
    today,
    start: parisDay(new Date(now.getTime() - (days - 1) * DAY_MS)),
    previousStart: parisDay(new Date(now.getTime() - (2 * days - 1) * DAY_MS)),
  };
}

// Instant à demander à la base : minuit (avec marge de fuseau) du début de la période précédente.
export function querySince(period: Period, now: Date): string {
  return `${periodWindows(period, now).previousStart}T00:00:00+02:00`;
}

// Évolution en % par rapport à la période précédente ; null s'il n'y a rien à comparer.
export function evolution(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function formatEvolution(value: number | null): string {
  if (value === null) return "Pas de période précédente à comparer";
  if (value === 0) return "Stable vs période précédente";
  return `${value > 0 ? "+" : ""}${value} % vs période précédente`;
}

const sumScans = (rows: ScanRow[]) => rows.reduce((n, r) => n + Number(r.scans), 0);

function rank(rows: ScanRow[], keyOf: (r: ScanRow) => string | null) {
  const totals = new Map<string, number>();
  rows.forEach((r) => {
    const key = keyOf(r);
    if (key) totals.set(key, (totals.get(key) ?? 0) + Number(r.scans));
  });
  return [...totals.entries()].map(([id, scans]) => ({ id, scans })).sort((a, b) => b.scans - a.scans);
}

function buckets(period: Period, now: Date, start: string) {
  if (period === "365") {
    return Array.from({ length: 12 }, (_, i) => {
      const key = monthStart(now, 11 - i).slice(0, 7);
      const label = new Date(`${key}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "short", timeZone: "Europe/Paris" });
      return { key, label };
    });
  }
  const days = Number(period);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.parse(`${start}T12:00:00Z`) + i * DAY_MS);
    return {
      key: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }),
    };
  });
}

export function computeStats(allRows: ScanRow[], period: Period, now: Date) {
  const { today, start, previousStart } = periodWindows(period, now);
  const rows = allRows.filter((r) => r.day >= start && r.day <= today);
  const previousRows = allRows.filter((r) => r.day >= previousStart && r.day < start);
  const sum = (filter: (r: ScanRow) => boolean) => sumScans(rows.filter(filter));

  const total = sumScans(rows);
  const previousTotal = sumScans(previousRows);
  const elapsedDays = daysBetween(start, today);

  const timeline = buckets(period, now, start).map((b) => ({
    ...b,
    scans: sum((r) => (period === "365" ? r.day.slice(0, 7) : r.day) === b.key),
  }));

  return {
    total,
    previousTotal,
    evolution: evolution(total, previousTotal),
    today: sum((r) => r.day === today),
    dailyAverage: elapsedDays > 0 ? Math.round((total / elapsedDays) * 10) / 10 : 0,
    redirected: sum((r) => r.redirected),
    notRedirected: sum((r) => !r.redirected),
    // Redirections par destination (anciens scans sans type = avis Google, seule destination possible à l'époque).
    destinations: {
      google: sum((r) => r.redirected && (r.destination_type ?? "google_review") === "google_review"),
      website: sum((r) => r.redirected && r.destination_type === "website"),
    },
    sources: { nfc: sum((r) => r.source === "nfc"), qr: sum((r) => r.source === "qr") },
    // Toutes les catégories, y compris les appareils non identifiés : la somme fait toujours le total.
    devices: {
      ios: sum((r) => r.device_type === "ios"),
      android: sum((r) => r.device_type === "android"),
      desktop: sum((r) => r.device_type === "desktop"),
      unknown: sum((r) => !["ios", "android", "desktop"].includes(r.device_type ?? "")),
    },
    timeline,
    byCard: rank(rows, (r) => r.card_id),
    byStore: rank(rows, (r) => r.store_id),
    previousByCard: new Map(rank(previousRows, (r) => r.card_id).map((c) => [c.id, c.scans])),
  };
}

export function percent(part: number, total: number) {
  return total === 0 ? "—" : `${Math.round((part / total) * 100)} %`;
}
