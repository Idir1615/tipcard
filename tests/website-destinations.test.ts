import { describe, expect, it } from "vitest";
import { isBlockedDomain, isSafeRedirect, normalizeDomain, normalizeWebsiteUrl, urlHost } from "@/lib/validation";

describe("domaine déclaré par l'entreprise", () => {
  it.each([
    ["mbdesign.fr", "mbdesign.fr"],
    ["https://www.MbDesign.fr/menu", "mbdesign.fr"],
    ["shop.mbdesign.fr", "shop.mbdesign.fr"],
  ])("%s → %s", (input, expected) => expect(normalizeDomain(input)).toBe(expected));

  it.each(["", "pas un site", "http://", "192.168.1.1", "localhost"])("refuse %s", (input) => expect(normalizeDomain(input)).toBeNull());

  it.each(["bit.ly", "tinyurl.com", "linktr.ee", "google.com", "google.fr", "g.page", "monsite.vercel.app", "x.github.io"])(
    "domaine interdit : %s",
    (domain) => expect(isBlockedDomain(domain)).toBe(true),
  );
  it("un domaine normal n'est pas interdit", () => expect(isBlockedDomain("mbdesign.fr")).toBe(false));
});

describe("adresse de page saisie par le commerçant", () => {
  it.each([
    ["https://mbdesign.fr", "https://mbdesign.fr"],
    ["https://MBDESIGN.fr/Menu?table=3", "https://mbdesign.fr/Menu?table=3"],
    ["https://mbdesign.fr/reserver?utm_source=insta", "https://mbdesign.fr/reserver"],
  ])("%s → %s", (input, expected) => expect(normalizeWebsiteUrl(input)).toBe(expected));

  it.each([
    ["http", "http://mbdesign.fr/"],
    ["identifiants dans l'adresse", "https://mbdesign.fr@evil.com/"],
    ["port", "https://mbdesign.fr:8443/"],
    ["adresse IP", "https://192.168.1.1/"],
    ["raccourcisseur", "https://bit.ly/abc"],
    ["javascript", "javascript:alert(1)"],
    ["trop longue", `https://mbdesign.fr/${"a".repeat(600)}`],
  ])("refuse : %s", (_label, input) => expect(normalizeWebsiteUrl(input)).toBeNull());

  it("hôte sans www (même logique qu'en SQL)", () => expect(urlHost("https://www.mbdesign.fr/menu")).toBe("mbdesign.fr"));
});

describe("dernier verrou avant redirection", () => {
  it.each(["https://search.google.com/local/writereview?placeid=ABC", "https://mbdesign.fr/menu"])("accepte %s", (url) =>
    expect(isSafeRedirect(url)).toBe(true),
  );
  it.each(["http://mbdesign.fr/", "https://bit.ly/x", "https://www.google.com/url?q=https://evil.com", "https://1.2.3.4/", null])(
    "refuse %s",
    (url) => expect(isSafeRedirect(url)).toBe(false),
  );
});
