import { describe, expect, it } from "vitest";
import { isRecent, levelFor, ratingDistribution, reviewGoals } from "@/lib/engagement";

describe("niveau de l'établissement (scans)", () => {
  it("niveau 1 sans scan, 10 scans pour le niveau 2", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, remaining: 10, progress: 0 });
    expect(levelFor(9)).toMatchObject({ level: 1, remaining: 1 });
    expect(levelFor(10)).toMatchObject({ level: 2, name: "En route", remaining: 40 });
  });

  it("progression entre deux paliers (CM Café : 44 scans)", () => {
    const info = levelFor(44);
    expect(info).toMatchObject({ level: 2, remaining: 6, next: { level: 3, name: "Habitué", min: 50 } });
    expect(info.progress).toBeCloseTo(34 / 40);
  });

  it("niveau maximum : plus de palier suivant", () => {
    expect(levelFor(5000)).toMatchObject({ level: 6, next: null, remaining: 0, progress: 1 });
  });

  it("valeur négative ou décimale ramenée à un entier ≥ 0", () => {
    expect(levelFor(-3).scans).toBe(0);
    expect(levelFor(12.7).scans).toBe(12);
  });
});

describe("objectifs d'avis (calculés en direct, jamais stockés)", () => {
  const now = new Date("2026-12-28T12:00:00Z");
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  it("compte les avis des 30 derniers jours et des 30 jours d'avant", () => {
    const goals = reviewGoals(
      [
        { createdAt: daysAgo(1), reply: { text: "Merci" } },
        { createdAt: daysAgo(29), reply: null },
        { createdAt: daysAgo(31), reply: { text: "Merci" } },
        { createdAt: daysAgo(59), reply: { text: "Merci" } },
        { createdAt: daysAgo(90), reply: null },
      ],
      now,
    );
    expect(goals).toEqual({ last30: 2, previous30: 2, unanswered: 2, responseRate: 60 });
  });

  it("aucun avis : pas de taux de réponse", () => {
    expect(reviewGoals([], now)).toEqual({ last30: 0, previous30: 0, unanswered: 0, responseRate: null });
  });

  it("date illisible : ignorée pour les périodes, comptée pour les réponses", () => {
    expect(reviewGoals([{ createdAt: "", reply: null }], now)).toMatchObject({ last30: 0, unanswered: 1, responseRate: 0 });
  });
});

describe("répartition des notes et avis récents", () => {
  it("compte chaque note de 5★ à 1★, sans les avis sans note", () => {
    const rows = ratingDistribution([{ rating: 5 }, { rating: 5 }, { rating: 4 }, { rating: 1 }, { rating: null }]);
    expect(rows.map((r) => r.stars)).toEqual([5, 4, 3, 2, 1]);
    expect(rows[0]).toEqual({ stars: 5, count: 2, percent: 50 });
    expect(rows[2]).toEqual({ stars: 3, count: 0, percent: 0 });
  });

  it("aucun avis : 0 % partout", () => {
    expect(ratingDistribution([]).every((r) => r.percent === 0)).toBe(true);
  });

  it("« Nouveau » : moins de 7 jours", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    expect(isRecent("2026-12-27T12:00:00Z", now)).toBe(true);
    expect(isRecent("2026-12-20T12:00:00Z", now)).toBe(false);
    expect(isRecent("", now)).toBe(false);
    expect(isRecent("2026-12-30T12:00:00Z", now)).toBe(false); // date future : ignorée
  });
});
