import { describe, expect, it } from "vitest";
import { CARD_CODE_PATTERN, cardUrl, cleanGoogleUrl, isGoogleReviewUrl } from "@/lib/validation";

describe("lien Google « Écrire un avis »", () => {
  it.each([
    "https://search.google.com/local/writereview?placeid=ChIJK4CGOdNv5kcRzk_6-H163As",
    "https://search.google.com/local/writereview?placeid=ChIJK4CGOdNv5kcRzk_6-H163As&hl=fr",
    "https://g.page/r/CQ1a2b3c4d5e6f/review",
    "https://maps.app.goo.gl/AbCdEf123",
  ])("accepte %s", (url) => expect(isGoogleReviewUrl(url)).toBe(true));

  it.each([
    ["pas https", "http://search.google.com/local/writereview?placeid=ABC"],
    ["autre domaine", "https://evil.com/search.google.com/local/writereview?placeid=ABC"],
    ["faux sous-domaine", "https://search.google.com.evil.com/local/writereview?placeid=ABC"],
    ["faux domaine google.*", "https://www.google.evil.com/"],
    ["redirecteur de Google", "https://www.google.com/url?q=https://evil.com"],
    ["page Google qui n'est pas un avis", "https://www.google.com/maps/place/abc"],
    ["avis sans identifiant de fiche", "https://search.google.com/local/writereview"],
    ["identifiant d'utilisateur dans l'adresse", "https://search.google.com@evil.com/local/writereview?placeid=ABC"],
    ["chemin piégé", "https://g.page/r/abc/review/../../evil"],
    ["lien raccourci avec chemin", "https://maps.app.goo.gl/abc/../../evil"],
    ["saut de ligne", "https://maps.app.goo.gl/abc\nhttps://evil.com"],
    ["javascript", "javascript:alert(1)"],
    ["vide", ""],
  ])("refuse : %s", (_label, url) => expect(isGoogleReviewUrl(url)).toBe(false));

  it("refuse une adresse trop longue", () => {
    expect(isGoogleReviewUrl(`https://search.google.com/local/writereview?placeid=${"a".repeat(600)}`)).toBe(false);
  });

  it("refuse ce qui n'est pas du texte", () => {
    expect(isGoogleReviewUrl(null)).toBe(false);
    expect(isGoogleReviewUrl({})).toBe(false);
  });

  it("retire les paramètres utm_ et garde les autres", () => {
    expect(cleanGoogleUrl("https://search.google.com/local/writereview?placeid=ABC&utm_source=chatgpt.com")).toBe(
      "https://search.google.com/local/writereview?placeid=ABC",
    );
  });
});

describe("code de carte", () => {
  it("accepte 10 lettres ou chiffres", () => expect(CARD_CODE_PATTERN.test("QXopA58jdZ")).toBe(true));
  it.each(["court", "QXopA58jdZZ", "QXopA58jd'", "../../etc1"])("refuse %s", (code) => expect(CARD_CODE_PATTERN.test(code)).toBe(false));
});

describe("adresse publique d'une carte", () => {
  it("NFC par défaut, QR sur demande", () => {
    expect(cardUrl("QXopA58jdZ")).toMatch(/\/n\/QXopA58jdZ$/);
    expect(cardUrl("QXopA58jdZ", "q")).toMatch(/\/q\/QXopA58jdZ$/);
  });
});
