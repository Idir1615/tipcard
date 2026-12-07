import { randomInt } from "node:crypto";

// Codes publics des cartes : 10 caractères aléatoires (générateur cryptographique), imprévisibles.
// Sans caractères ambigus (0/O, 1/l/I) pour pouvoir recopier le code à la main.
export const CARD_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export function generateCardCode(): string {
  return Array.from({ length: 10 }, () => CARD_CODE_ALPHABET[randomInt(CARD_CODE_ALPHABET.length)]).join("");
}

export function generateCardCodes(count: number): string[] {
  const codes = new Set<string>();
  while (codes.size < count) codes.add(generateCardCode());
  return [...codes];
}

