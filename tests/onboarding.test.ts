import { describe, expect, it } from "vitest";
import { getOnboardingSteps } from "@/lib/onboarding";

const done = (input: Parameters<typeof getOnboardingSteps>[0]) => getOnboardingSteps(input).map((s) => [s.key, s.done]);

describe("guide de démarrage", () => {
  it("nouveau commerçant : rien n'est coché", () => {
    expect(done({ storeCount: 0, storesWithAddress: 0, activeCardCount: 0, scanCount: 0 })).toEqual([
      ["store", false],
      ["address", false],
      ["card", false],
      ["scan", false],
    ]);
  });

  it("boutique sans adresse, carte active, scans : seule l'adresse reste", () => {
    expect(done({ storeCount: 1, storesWithAddress: 0, activeCardCount: 1, scanCount: 4 })).toEqual([
      ["store", true],
      ["address", false],
      ["card", true],
      ["scan", true],
    ]);
  });

  it("l'adresse n'est cochée que si TOUTES les boutiques en ont une", () => {
    expect(getOnboardingSteps({ storeCount: 2, storesWithAddress: 1, activeCardCount: 1, scanCount: 1 }).find((s) => s.key === "address")?.done).toBe(false);
    expect(getOnboardingSteps({ storeCount: 2, storesWithAddress: 2, activeCardCount: 1, scanCount: 1 }).find((s) => s.key === "address")?.done).toBe(true);
  });
});
