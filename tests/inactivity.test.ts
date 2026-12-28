import { describe, expect, it } from "vitest";
import { inactivityAlert, parisDay } from "@/lib/inactivity";

const now = new Date("2026-12-28T12:00:00Z");
const card = (id: string, activated: string) => ({ id, name: `Carte ${id}`, activated_at: activated });

describe("alerte cartes inactives", () => {
  it("jour de Paris (minuit passé à Paris, pas encore en UTC)", () => {
    expect(parisDay(new Date("2026-12-27T23:30:00Z"))).toBe("2026-12-28");
  });

  it("cas réel CM Café : dernier scan le 17/12 → aucun scan depuis 11 jours", () => {
    const cards = [card("1", "2026-12-07T10:00:00Z"), card("2", "2026-12-07T10:00:00Z"), card("3", "2026-12-07T10:00:00Z")];
    const last = new Map([
      ["1", "2026-12-17"],
      ["2", "2026-12-16"],
      ["3", "2026-12-10"],
    ]);
    const alert = inactivityAlert(cards, last, now);
    expect(alert).toMatchObject({ daysSinceLastScan: 11, organizationSilent: true });
    expect(alert.silentCards.map((c) => [c.id, c.days])).toEqual([["3", 18]]); // seule la carte 3 dépasse 14 jours
  });

  it("scans récents : pas d'alerte", () => {
    const alert = inactivityAlert([card("1", "2026-11-01T10:00:00Z")], new Map([["1", "2026-12-27"]]), now);
    expect(alert).toEqual({ daysSinceLastScan: 1, organizationSilent: false, silentCards: [] });
  });

  it("cartes toutes neuves (moins de 7 jours) : pas d'alerte même sans scan", () => {
    expect(inactivityAlert([card("1", "2026-12-25T10:00:00Z")], new Map(), now)).toMatchObject({ organizationSilent: false, silentCards: [] });
  });

  it("carte jamais scannée depuis 2 mois : signalée, en premier", () => {
    const cards = [card("1", "2026-10-01T10:00:00Z"), card("2", "2026-10-01T10:00:00Z")];
    const alert = inactivityAlert(cards, new Map([["1", "2026-12-01"]]), now);
    expect(alert.silentCards.map((c) => [c.id, c.days])).toEqual([
      ["2", null],
      ["1", 27],
    ]);
  });
});
