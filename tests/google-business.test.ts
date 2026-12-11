import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildAuthUrl, decryptToken, emailFromIdToken, encryptToken } from "@/lib/google-oauth";
import { LOCATION_NAME_PATTERN, REVIEW_NAME_PATTERN, mapReview, originalText } from "@/lib/google-business";

const key = randomBytes(32);

describe("jeton Google chiffré", () => {
  it("chiffre puis déchiffre", () => {
    const sealed = encryptToken("1//refresh-token-secret", key);
    expect(sealed).not.toContain("refresh-token-secret");
    expect(decryptToken(sealed, key)).toBe("1//refresh-token-secret");
  });

  it("deux chiffrements du même jeton sont différents (IV aléatoire)", () => {
    expect(encryptToken("abc", key)).not.toBe(encryptToken("abc", key));
  });

  it("refuse un jeton modifié ou une mauvaise clé", () => {
    const sealed = encryptToken("abc", key);
    const [iv, tag, data] = sealed.split(".");
    const tampered = [iv, tag, Buffer.from("zzz").toString("base64url")].join(".");
    expect(() => decryptToken(tampered, key)).toThrow();
    expect(() => decryptToken(`${iv}.${tag}.${data}`, randomBytes(32))).toThrow();
  });

  it("refuse de chiffrer sans clé", () => {
    expect(() => encryptToken("abc", null)).toThrow();
  });
});

describe("connexion Google (OAuth)", () => {
  it("adresse d'autorisation : accès hors ligne, scope Business Profile, state", () => {
    const url = new URL(buildAuthUrl("https://insidy-nfc.vercel.app", "etat123"));
    expect(url.hostname).toBe("accounts.google.com");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("scope")).toContain("business.manage");
    expect(url.searchParams.get("state")).toBe("etat123");
    expect(url.searchParams.get("redirect_uri")).toBe("https://insidy-nfc.vercel.app/tableau-de-bord/google/retour");
  });

  it("lit l'email dans l'id_token", () => {
    const payload = Buffer.from(JSON.stringify({ email: "cafe@gmail.com" })).toString("base64url");
    expect(emailFromIdToken(`x.${payload}.y`)).toBe("cafe@gmail.com");
    expect(emailFromIdToken(undefined)).toBeNull();
    expect(emailFromIdToken("pas-un-jeton")).toBeNull();
  });
});

describe("avis Google Business Profile", () => {
  it("convertit un avis (étoiles, auteur, réponse)", () => {
    const review = mapReview({
      name: "accounts/1/locations/2/reviews/AbC_1",
      reviewer: { displayName: "Marie", profilePhotoUrl: "https://lh3.googleusercontent.com/x" },
      starRating: "FOUR",
      comment: "Très bon café",
      createTime: "2026-12-01T10:00:00Z",
      reviewReply: { comment: "Merci Marie !", updateTime: "2026-12-02T10:00:00Z" },
    });
    expect(review).toMatchObject({ author: "Marie", rating: 4, text: "Très bon café", reply: { text: "Merci Marie !" } });
  });

  it("auteur anonyme, photo non https ignorée, nom d'avis invalide refusé", () => {
    expect(mapReview({ name: "accounts/1/locations/2/reviews/x", reviewer: { isAnonymous: true, profilePhotoUrl: "http://x" } })).toMatchObject({
      author: "Utilisateur Google",
      photo: null,
    });
    expect(mapReview({ name: "../../autre" })).toBeNull();
  });

  it("garde le texte d'origine quand Google traduit", () => {
    expect(originalText("(Translated by Google) Great coffee\n\n(Original)\nSuper café")).toBe("Super café");
    expect(originalText("Super café\n\n(Translated by Google)\nGreat coffee")).toBe("Super café");
    expect(originalText("Simple")).toBe("Simple");
  });

  it("formats acceptés pour les fiches et les avis", () => {
    expect(LOCATION_NAME_PATTERN.test("accounts/123/locations/456")).toBe(true);
    expect(LOCATION_NAME_PATTERN.test("accounts/123/locations/456/../x")).toBe(false);
    expect(REVIEW_NAME_PATTERN.test("accounts/1/locations/2/reviews/AbC-_9")).toBe(true);
    expect(REVIEW_NAME_PATTERN.test("accounts/1/locations/2/reviews/a/b")).toBe(false);
  });
});
