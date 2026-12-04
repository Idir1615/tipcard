import { describe, expect, it } from "vitest";
import { buildReportEmail, reportMonths, summarize, type ReportScan } from "@/lib/monthly-report";

const now = new Date("2026-12-01T07:00:00Z");
const scan = (created_at: string, extra: Partial<ReportScan> = {}): ReportScan => ({ card_id: "c1", store_id: "s1", source: "nfc", redirected: true, created_at, ...extra });

describe("rapport mensuel", () => {
  it("prend le mois écoulé", () => {
    const m = reportMonths(now);
    expect(m.label).toBe("novembre 2026");
    expect(m.start.toISOString()).toBe("2026-11-01T00:00:00.000Z");
    expect(m.previousStart.toISOString()).toBe("2026-10-01T00:00:00.000Z");
  });

  it("compte le mois, le mois précédent et les cartes", () => {
    const rows = [scan("2026-11-03T10:00:00Z"), scan("2026-11-20T10:00:00Z", { source: "qr", card_id: "c2" }), scan("2026-10-15T10:00:00Z"), scan("2026-12-01T01:00:00Z")];
    const data = summarize(rows, reportMonths(now), new Map([["c1", "Comptoir"]]));
    expect(data).toMatchObject({ total: 2, previousTotal: 1, nfc: 1, qr: 1, redirected: 2 });
    expect(data.topCards.map((c) => c.name)).toContain("Comptoir");
  });

  it("échappe les noms et ne parle jamais d'avis obtenus", () => {
    const data = summarize([scan("2026-11-03T10:00:00Z")], reportMonths(now), new Map([["c1", "<b>x</b>"]]));
    const email = buildReportEmail({ scopeName: "Café <script>", monthLabel: "novembre 2026", data, siteUrl: "https://exemple.fr" });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(email.html).toContain("ce n'est pas un avis");
    expect(email.subject).toContain("1 scan ");
  });

  it("signale les cartes actives sans scan dans le mois", () => {
    const active = [{ id: "c1", name: "Comptoir" }, { id: "c3", name: "Terrasse" }, { id: "c4", name: "<i>Bar</i>" }];
    const data = summarize([scan("2026-11-03T10:00:00Z"), scan("2026-10-03T10:00:00Z", { card_id: "c3" })], reportMonths(now), new Map(), active);
    expect(data.inactiveCards).toEqual(["<i>Bar</i>", "Terrasse"]);
    const email = buildReportEmail({ scopeName: "Café", monthLabel: "novembre 2026", data, siteUrl: "https://exemple.fr" });
    expect(email.html).toContain("aucun scan ce mois-ci");
    expect(email.html).toContain("&lt;i&gt;Bar&lt;/i&gt;");
    expect(email.text).toContain("Terrasse");
  });

  it("aucune alerte si toutes les cartes ont servi", () => {
    const data = summarize([scan("2026-11-03T10:00:00Z")], reportMonths(now), new Map(), [{ id: "c1", name: "Comptoir" }]);
    expect(data.inactiveCards).toEqual([]);
    expect(buildReportEmail({ scopeName: "Café", monthLabel: "novembre 2026", data, siteUrl: "https://exemple.fr" }).html).not.toContain("À vérifier");
  });
});
