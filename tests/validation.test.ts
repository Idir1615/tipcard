import { describe, expect, it } from "vitest";
import { CARD_CODE_PATTERN, GOOGLE_REVIEW_URL_PATTERN, cardUrl, cleanGoogleUrl } from "@/lib/validation";

describe("lien Google « Écrire un avis »", () => {
  it.each([
    "https://search.google.com/local/writereview?placeid=ChIJK4CGOdNv5kcRzk_6-H163As",
    "https://g.page/r/abc/review",
    "https://maps.app.goo.gl/abc",
    "https://www.google.fr/maps/place/abc",
  ])("accepte %s", (url) => expect(GOOGLE_REVIEW_URL_PATTERN.test(url)).toBe(true));

  it.each([
    "http://search.google.com/local/writereview?placeid=x", // pas https
    "https://evil.com/search.google.com/", // autre domaine
    "https://search.google.com.evil.com/", // faux sous-domaine
    "javascript:alert(1)",
    "",
  ])("refuse %s", (url) => expect(GOOGLE_REVIEW_URL_PATTERN.test(url)).toBe(false));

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
