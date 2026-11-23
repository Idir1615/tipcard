import { describe, expect, it } from "vitest";
import { computeStats, evolution, formatEvolution, periodWindows, type ScanRow } from "@/lib/stats";

// 23/11/2026 à 12 h, heure de Paris.
const NOW = new Date("2026-11-23T11:00:00Z");

const row = (day: string, scans: number, extra: Partial<ScanRow> = {}): ScanRow => ({
  day,
  card_id: "card-a",
  store_id: "store-a",
  source: "nfc",
  device_type: "ios",
  redirected: true,
  scans,
  ...extra,
});

describe("périodes", () => {
  it("7 jours : du 17 au 23, période précédente du 10 au 16", () => {
    expect(periodWindows("7", NOW)).toEqual({ today: "2026-11-23", start: "2026-11-17", previousStart: "2026-11-10" });
  });
  it("12 mois : du 1er décembre 2025, précédente du 1er décembre 2024", () => {
    expect(periodWindows("365", NOW)).toEqual({ today: "2026-11-23", start: "2025-12-01", previousStart: "2024-12-01" });
  });
});

describe("évolution", () => {
  it("calcule le pourcentage", () => {
    expect(evolution(118, 100)).toBe(18);
    expect(evolution(50, 100)).toBe(-50);
  });
  it("rien à comparer si la période précédente est vide (pas de « +∞ % »)", () => {
    expect(evolution(10, 0)).toBeNull();
    expect(formatEvolution(null)).toBe("Pas de période précédente à comparer");
  });
  it("affiche le signe", () => {
    expect(formatEvolution(18)).toBe("+18 % vs période précédente");
    expect(formatEvolution(-5)).toBe("-5 % vs période précédente");
  });
});

describe("statistiques sur 7 jours", () => {
  const rows: ScanRow[] = [
    row("2026-11-23", 3), // aujourd'hui
    row("2026-11-20", 4, { device_type: "android", source: "qr" }),
    row("2026-11-18", 2, { device_type: "desktop", redirected: false }),
    row("2026-11-17", 1, { device_type: null, card_id: "card-b", store_id: "store-b" }),
    row("2026-11-12", 5), // période précédente
    row("2026-11-01", 99), // hors des deux périodes
  ];
  const stats = computeStats(rows, "7", NOW);

  it("total, aujourd'hui, moyenne et évolution", () => {
    expect(stats.total).toBe(10);
    expect(stats.today).toBe(3);
    expect(stats.dailyAverage).toBe(1.4); // 10 / 7
    expect(stats.previousTotal).toBe(5);
    expect(stats.evolution).toBe(100);
  });

  it("appareils : la somme fait toujours le total, rien n'est masqué", () => {
    const { ios, android, desktop, unknown } = stats.devices;
    expect({ ios, android, desktop, unknown }).toEqual({ ios: 3, android: 4, desktop: 2, unknown: 1 });
    expect(ios + android + desktop + unknown).toBe(stats.total);
  });

  it("appareil inconnu compté comme « non identifié »", () => {
    const only = computeStats([row("2026-11-23", 2, { device_type: null }), row("2026-11-23", 1, { device_type: "other" })], "7", NOW);
    expect(only.devices.unknown).toBe(3);
    expect(only.total).toBe(3);
  });

  it("redirigés et non redirigés", () => {
    expect(stats.redirected).toBe(8);
    expect(stats.notRedirected).toBe(2);
  });

  it("redirections par destination (anciens scans sans type = Google)", () => {
    const mixed = computeStats(
      [row("2026-11-23", 2), row("2026-11-23", 3, { destination_type: "website" }), row("2026-11-23", 1, { redirected: false })],
      "7",
      NOW,
    );
    expect(mixed.destinations).toEqual({ google: 2, website: 3 });
  });

  it("carte et boutique les plus actives", () => {
    expect(stats.byCard[0]).toEqual({ id: "card-a", scans: 9 });
    expect(stats.byStore[0]).toEqual({ id: "store-a", scans: 9 });
  });

  it("une barre par jour, du plus ancien au plus récent", () => {
    expect(stats.timeline).toHaveLength(7);
    expect(stats.timeline[0].key).toBe("2026-11-17");
    expect(stats.timeline[6]).toMatchObject({ key: "2026-11-23", scans: 3 });
  });
});
