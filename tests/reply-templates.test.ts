import { describe, expect, it } from "vitest";
import { firstName, replyTemplates } from "@/lib/reply-templates";

describe("réponses types aux avis", () => {
  it("prénom de l'auteur, rien pour un auteur anonyme", () => {
    expect(firstName("Estelle Drct")).toBe("Estelle");
    expect(firstName("Utilisateur Google")).toBeNull();
    expect(firstName("  ")).toBeNull();
  });

  it("avis positif : remerciements personnalisés (prénom + boutique)", () => {
    const templates = replyTemplates(5, "Estelle Drct", "CM CAFE");
    expect(templates.length).toBeGreaterThanOrEqual(2);
    expect(templates[0].text).toContain("Estelle");
    expect(templates[0].text).toContain("CM CAFE");
    expect(templates.every((t) => !t.text.includes("désolés"))).toBe(true);
  });

  it("avis négatif : excuses, jamais de remerciement pour le « super avis »", () => {
    const templates = replyTemplates(1, "Thomas Person", "CM CAFE");
    expect(templates.map((t) => t.label)).toContain("Excuses");
    expect(templates.every((t) => !t.text.includes("super avis"))).toBe(true);
  });

  it("3 étoiles ou sans note : réponse neutre", () => {
    expect(replyTemplates(3, "Utilisateur Google", "CM CAFE")[0].text.startsWith("Bonjour,")).toBe(true);
    expect(replyTemplates(null, "Léa", "")[0].text).toContain("notre établissement");
  });

  it("variantes différentes et sous la limite Google (4 096 octets)", () => {
    for (const rating of [1, 3, 5]) {
      const texts = replyTemplates(rating, "Estelle", "CM CAFE").map((t) => t.text);
      expect(new Set(texts).size).toBe(texts.length);
      texts.forEach((t) => expect(Buffer.byteLength(t)).toBeLessThan(4096));
    }
  });
});
