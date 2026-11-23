import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AUTOCOMPLETE_FIELD_MASK,
  DETAILS_FIELD_MASK,
  fetchPlaceDetails,
  fetchSuggestions,
  isGooglePlacesEnabled,
  mapPlaceDetails,
  mapSuggestions,
} from "@/lib/google-places";
import { PLACE_ID_PATTERN, buildGoogleReviewUrl, isGoogleReviewUrl } from "@/lib/validation";

const PLACE_ID = "ChIJK4CGOdNv5kcRzk_6-H163As";
const SESSION = "6f1c2a4e-8b3d-4c5e-9f7a-1b2c3d4e5f60";

describe("Place ID et lien d'avis", () => {
  it("le lien fabriqué est accepté par la liste fermée existante (les cartes n'ont rien à changer)", () => {
    expect(buildGoogleReviewUrl(PLACE_ID)).toBe(`https://search.google.com/local/writereview?placeid=${PLACE_ID}`);
    expect(isGoogleReviewUrl(buildGoogleReviewUrl(PLACE_ID))).toBe(true);
  });
  it.each(["", "court", "ChIJ<script>", "../../etc/passwd", "a".repeat(301)])("Place ID refusé : %s", (id) => expect(PLACE_ID_PATTERN.test(id)).toBe(false));
});

describe("conversion des réponses Google", () => {
  it("suggestions : nom + adresse, entrées invalides ignorées", () => {
    expect(
      mapSuggestions({
        suggestions: [
          { placePrediction: { placeId: PLACE_ID, structuredFormat: { mainText: { text: "MBS Design" }, secondaryText: { text: "Paris, France" } } } },
          { placePrediction: { placeId: "bad id!", structuredFormat: { mainText: { text: "Piège" } } } },
          {},
        ],
      }),
    ).toEqual([{ placeId: PLACE_ID, name: "MBS Design", address: "Paris, France" }]);
  });

  it("fiche complète", () => {
    const place = mapPlaceDetails({
      id: PLACE_ID,
      displayName: { text: "MBS Design" },
      formattedAddress: "1 rue X, 75011 Paris",
      rating: 4.6,
      userRatingCount: 128,
      websiteUri: "https://mbsdesign.fr/",
      nationalPhoneNumber: "01 23 45 67 89",
      googleMapsUri: "https://maps.google.com/?cid=1",
      regularOpeningHours: { weekdayDescriptions: ["lundi: 09:00–18:00"] },
      reviews: [
        {
          rating: 5,
          text: { text: "Super" },
          relativePublishTimeDescription: "il y a 2 semaines",
          publishTime: "2026-11-01T10:00:00Z",
          authorAttribution: { displayName: "Marie", uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a" },
        },
      ],
    });
    expect(place).toMatchObject({ placeId: PLACE_ID, name: "MBS Design", rating: 4.6, ratingCount: 128, phone: "01 23 45 67 89" });
    expect(place?.reviews[0]).toEqual({
      rating: 5,
      text: "Super",
      relativeTime: "il y a 2 semaines",
      publishTime: "2026-11-01T10:00:00Z",
      author: { name: "Marie", uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a" },
    });
  });

  it("établissement sans avis, sans site ni horaires : aucune erreur", () => {
    expect(mapPlaceDetails({ id: PLACE_ID, displayName: { text: "Nouveau" } })).toMatchObject({
      rating: null,
      ratingCount: 0,
      reviews: [],
      website: null,
      openingHours: [],
    });
  });

  it("liens non https venant de Google ignorés (jamais de lien javascript: affiché)", () => {
    const place = mapPlaceDetails({ id: PLACE_ID, websiteUri: "javascript:alert(1)", reviews: [{ authorAttribution: { uri: "http://x", photoUri: "data:x" } }] });
    expect(place?.website).toBeNull();
    expect(place?.reviews[0].author).toMatchObject({ uri: null, photoUri: null, name: "Utilisateur Google" });
  });

  it("5 avis au maximum", () => {
    expect(mapPlaceDetails({ id: PLACE_ID, reviews: Array.from({ length: 8 }, () => ({})) })?.reviews).toHaveLength(5);
  });
});

describe("appels à Google (réseau simulé)", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sans clé : désactivé, AUCUN appel réseau (donc aucun coût)", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(isGooglePlacesEnabled()).toBe(false);
    expect(await fetchSuggestions("MBS Design", SESSION)).toEqual({ ok: false, error: "disabled" });
    expect(await fetchPlaceDetails(PLACE_ID)).toEqual({ ok: false, error: "disabled" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("suggestions : clé en en-tête, Field Mask strict, jeton de session, français", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ suggestions: [] })));
    vi.stubGlobal("fetch", fetchMock);
    await fetchSuggestions("MBS Design", SESSION);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://places.googleapis.com/v1/places:autocomplete");
    expect(init.headers).toMatchObject({ "X-Goog-Api-Key": "test-key", "X-Goog-FieldMask": AUTOCOMPLETE_FIELD_MASK });
    expect(JSON.parse(init.body)).toMatchObject({ input: "MBS Design", sessionToken: SESSION, languageCode: "fr" });
  });

  it("fiche : Field Mask strict (jamais *), jeton transmis, clé jamais dans l'adresse", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: PLACE_ID, displayName: { text: "MBS" } })));
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchPlaceDetails(PLACE_ID, SESSION);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain(`/places/${PLACE_ID}?`);
    expect(url).toContain(`sessionToken=${SESSION}`);
    expect(url).not.toContain("test-key");
    expect(init.headers["X-Goog-FieldMask"]).toBe(DETAILS_FIELD_MASK);
    expect(DETAILS_FIELD_MASK).not.toContain("*");
    expect(result.ok).toBe(true);
  });

  it.each([
    [403, "unavailable"],
    [429, "unavailable"],
    [500, "unavailable"],
    [404, "not_found"],
  ])("réponse Google %i → erreur propre « %s »", async (status, error) => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status })));
    expect(await fetchPlaceDetails(PLACE_ID)).toEqual({ ok: false, error });
  });

  it("panne réseau → erreur propre", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await fetchSuggestions("MBS Design", SESSION)).toEqual({ ok: false, error: "unavailable" });
  });

  it("Place ID invalide : refusé sans appeler Google", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchPlaceDetails("bad id!")).toEqual({ ok: false, error: "not_found" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
