import { describe, expect, it } from "vitest";
import { DEMO_CARDS, demoScanRows } from "@/lib/demo-data";
import { computeStats } from "@/lib/stats";

describe("données de la démo", () => {
  const now = new Date("2026-11-30T12:00:00Z");

  it("sont identiques à chaque génération (pas de clignotement)", () => {
    expect(demoScanRows(now)).toEqual(demoScanRows(now));
  });

  it("ne référencent que les cartes de la démo et donnent des statistiques non vides", () => {
    const rows = demoScanRows(now);
    const ids = new Set(DEMO_CARDS.map((c) => c.id));
    expect(rows.every((r) => ids.has(r.card_id) && r.scans > 0)).toBe(true);
    const stats = computeStats(rows, "30", now);
    expect(stats.total).toBeGreaterThan(0);
    expect(stats.evolution).not.toBeNull();
  });
});
