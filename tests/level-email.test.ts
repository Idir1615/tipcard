import { describe, expect, it } from "vitest";
import { buildLevelEmail, levelCrossed, levelWindow } from "@/lib/level-email";
import { levelFor } from "@/lib/engagement";

describe("email « nouveau niveau »", () => {
  it("fenêtre fixe : hier de minuit à minuit (UTC), quelle que soit l'heure de la tâche", () => {
    const early = levelWindow(new Date("2026-12-28T07:00:00Z"));
    const late = levelWindow(new Date("2026-12-28T07:59:00Z"));
    expect(early).toEqual(late);
    expect(early.start.toISOString()).toBe("2026-12-28T00:00:00.000Z");
    expect(early.previousStart.toISOString()).toBe("2026-12-27T00:00:00.000Z");
  });

  it("annonce un palier franchi hier, et seulement celui-là", () => {
    expect(levelCrossed(140, 152)).toMatchObject({ level: 4, name: "Populaire" });
    expect(levelCrossed(60, 70)).toBeNull(); // CM Café : toujours niveau 3, pas d'email
    expect(levelCrossed(150, 160)).toBeNull(); // déjà niveau 4 avant hier : pas de doublon
  });

  it("plusieurs paliers d'un coup : le plus haut", () => {
    expect(levelCrossed(5, 60)).toMatchObject({ level: 3 });
  });

  it("aucun email si les scans baissent (suppression après 13 mois)", () => {
    expect(levelCrossed(160, 140)).toBeNull();
  });

  it("contenu : niveau, total de scans, prochain palier, et rappel qu'un scan n'est pas un avis", () => {
    const email = buildLevelEmail({ scopeName: "CM CAFE", info: levelFor(152), siteUrl: "https://insidy-nfc.vercel.app" });
    expect(email.subject).toBe("CM CAFE passe au niveau 4 « Populaire » ! — Insidy NFC");
    expect(email.text).toContain("152 fois");
    expect(email.text).toContain("Incontournable");
    expect(email.text).toContain("n'est pas un avis");
    expect(email.html).toContain("https://insidy-nfc.vercel.app/tableau-de-bord/statistiques");
  });

  it("nom d'entreprise échappé dans le HTML", () => {
    const email = buildLevelEmail({ scopeName: "<b>Café</b>", info: levelFor(10), siteUrl: "https://x.fr" });
    expect(email.html).not.toContain("<b>Café</b>");
    expect(email.html).toContain("&lt;b&gt;Café&lt;/b&gt;");
  });

  it("niveau maximum : pas de palier suivant", () => {
    expect(buildLevelEmail({ scopeName: "X", info: levelFor(1200), siteUrl: "https://x.fr" }).text).toContain("niveau maximum");
  });
});
