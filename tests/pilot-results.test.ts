import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
vi.mock("@/lib/google-business", () => ({ listReviews: async () => "unavailable" }));

const { buildPilotResults, periodLabel } = await import("@/lib/pilot-results");

describe("résultats du pilote sur l'accueil", () => {
  const start = new Date("2026-12-07T12:00:00Z");
  it("durée lisible : jours, semaines, mois", () => {
    expect(periodLabel(start, new Date("2026-12-10T12:00:00Z"))).toBe("en 3 jours");
    expect(periodLabel(start, new Date("2026-12-28T12:00:00Z"))).toBe("en 3 semaines");
    expect(periodLabel(start, new Date("2027-03-07T12:00:00Z"))).toBe("en 3 mois");
  });

  it("nouveaux avis = total actuel − avis avant les cartes (84), part réelle vers Google", () => {
    const r = buildPilotResults({ reviews: 123, rating: 4.6, scans: 60, toGoogle: 60 }, new Date("2026-12-28T12:00:00Z"));
    expect(r).toMatchObject({ newReviews: 39, reviewsBefore: 84, googleShare: 100, period: "en 3 semaines", from: "7 décembre 2026", to: "28 décembre 2026" });
    expect(buildPilotResults({ reviews: 130, rating: 4.6, scans: 80, toGoogle: 60 }, new Date()).googleShare).toBe(75);
  });

  it("jamais de chiffre négatif", () => {
    expect(buildPilotResults({ reviews: 80, rating: 4.5, scans: 0, toGoogle: 0 }, new Date()).newReviews).toBe(0);
  });
});
