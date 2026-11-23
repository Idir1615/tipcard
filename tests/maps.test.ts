import { afterEach, describe, expect, it, vi } from "vitest";
import { canShowMap, mapEmbedUrl, mapsOpenUrl } from "@/lib/maps";

const store = { name: "MB DESIGN", address: "12 rue de la Roquette, 75011 Paris", google_place_id: null };

afterEach(() => vi.unstubAllEnvs());

describe("carte Google Maps d'une boutique", () => {
  it("affichable seulement avec une adresse ou une fiche Google reliée", () => {
    expect(canShowMap(store)).toBe(true);
    expect(canShowMap({ ...store, address: null })).toBe(false);
    expect(canShowMap({ ...store, address: null, google_place_id: "ChIJK4CGOdNv5kcRzk_6-H163As" })).toBe(true);
  });

  it("sans clé : carte Google intégrée sur le nom + l'adresse", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY", "");
    const url = new URL(mapEmbedUrl(store));
    expect(url.origin).toBe("https://maps.google.com");
    expect(url.searchParams.get("q")).toBe("MB DESIGN, 12 rue de la Roquette, 75011 Paris");
    expect(url.searchParams.get("output")).toBe("embed");
  });

  it("avec la clé Embed : API officielle, fiche exacte via le Place ID", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY", "embed-key");
    const url = new URL(mapEmbedUrl({ ...store, google_place_id: "ChIJK4CGOdNv5kcRzk_6-H163As" }));
    expect(url.href.startsWith("https://www.google.com/maps/embed/v1/place?")).toBe(true);
    expect(url.searchParams.get("q")).toBe("place_id:ChIJK4CGOdNv5kcRzk_6-H163As");
  });

  it("lien « Ouvrir dans Google Maps » au format officiel, adresse encodée", () => {
    const url = new URL(mapsOpenUrl({ ...store, name: "Café & Co" }));
    expect(url.href.startsWith("https://www.google.com/maps/search/?")).toBe(true);
    expect(url.searchParams.get("query")).toBe("Café & Co, 12 rue de la Roquette, 75011 Paris");
  });
});
