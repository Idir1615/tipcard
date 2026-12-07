import { describe, expect, it } from "vitest";
import { SHORT_CODE_PATTERN, formatShortCode, normalizeShortCode } from "@/lib/short-code";

describe("code court des cartes", () => {
  it("accepte la saisie avec tiret, espaces ou minuscules", () => {
    expect(normalizeShortCode(" k7m-4px ")).toBe("K7M4PX");
    expect(normalizeShortCode("K7M 4PX")).toBe("K7M4PX");
    expect(SHORT_CODE_PATTERN.test(normalizeShortCode("k7m-4px"))).toBe(true);
  });

  it("refuse les caractères ambigus et les mauvaises longueurs", () => {
    expect(SHORT_CODE_PATTERN.test("K0M4PX")).toBe(false); // 0
    expect(SHORT_CODE_PATTERN.test("KIM4PX")).toBe(false); // I
    expect(SHORT_CODE_PATTERN.test("K7M4P")).toBe(false);
    expect(SHORT_CODE_PATTERN.test("K7M4PXX")).toBe(false);
  });

  it("affiche le code en deux groupes", () => {
    expect(formatShortCode("K7M4PX")).toBe("K7M-4PX");
    expect(formatShortCode(undefined)).toBe("");
  });
});
