import { describe, expect, it } from "vitest";
import { CARD_CODE_ALPHABET, generateCardCode, generateCardCodes } from "@/lib/card-codes";
import { CARD_CODE_PATTERN } from "@/lib/validation";

describe("codes de cartes", () => {
  it("10 caractères valides, sans caractères ambigus", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCardCode();
      expect(CARD_CODE_PATTERN.test(code)).toBe(true);
      expect(code).not.toMatch(/[0O1lI]/);
    }
  });

  it("un lot ne contient jamais deux fois le même code", () => {
    const codes = generateCardCodes(500);
    expect(new Set(codes).size).toBe(500);
  });

  it("alphabet de 57 caractères (≈ 58 bits d'aléa par code)", () => {
    expect(CARD_CODE_ALPHABET).toHaveLength(57);
  });
});
