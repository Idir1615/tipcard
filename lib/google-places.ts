import "server-only";
import { PLACE_ID_PATTERN } from "@/lib/validation";

// Client serveur de Google Places API (New). SEUL fichier qui parle à Google.
// - Clé serveur uniquement (GOOGLE_PLACES_API_KEY, jamais NEXT_PUBLIC_).
// - Field Masks stricts : on ne paie que ce qu'on affiche.
// - Sans clé : fonction désactivée proprement (l'ajout manuel de boutique reste disponible).
// - Le quota gratuit est vérifié AVANT chaque appel par l'appelant (fonction SQL consume_google_quota).

const API = "https://places.googleapis.com/v1";
const TIMEOUT_MS = 5000;

// Une recherche terminée par une fiche avec avis est facturée « Place Details Enterprise + Atmosphere »
// (1 000 gratuites / mois) et rend ses suggestions gratuites. On demande donc tout ce qu'on affiche en UN appel.
export const DETAILS_FIELD_MASK = [
  "id",
  "displayName",
  "formattedAddress",
  "rating",
  "userRatingCount",
  "reviews",
  "websiteUri",
  "nationalPhoneNumber",
  "regularOpeningHours.weekdayDescriptions",
  "googleMapsUri",
].join(",");
export const AUTOCOMPLETE_FIELD_MASK = "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat";

export type PlaceSuggestion = { placeId: string; name: string; address: string };
export type PlaceReview = {
  rating: number | null;
  text: string;
  relativeTime: string;
  publishTime: string | null;
  author: { name: string; uri: string | null; photoUri: string | null };
};
export type PlaceDetails = {
  placeId: string;
  name: string;
  address: string | null;
  rating: number | null;
  ratingCount: number;
  reviews: PlaceReview[];
  website: string | null;
  phone: string | null;
  openingHours: string[];
  googleMapsUri: string | null;
};
export type PlacesError = "disabled" | "unavailable" | "not_found";
export type PlacesResult<T> = { ok: true; data: T } | { ok: false; error: PlacesError };

export function isGooglePlacesEnabled(): boolean {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

// ---------- Conversion des réponses Google vers nos types (fonctions pures, testées) ----------

type RawText = { text?: string } | undefined;
type RawSuggestions = {
  suggestions?: { placePrediction?: { placeId?: string; structuredFormat?: { mainText?: RawText; secondaryText?: RawText } } }[];
};
type RawDetails = {
  id?: string;
  displayName?: RawText;
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  googleMapsUri?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  reviews?: {
    rating?: number;
    text?: RawText;
    originalText?: RawText;
    relativePublishTimeDescription?: string;
    publishTime?: string;
    authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  }[];
};

const httpsOrNull = (value: string | undefined) => (value && value.startsWith("https://") ? value : null);

export function mapSuggestions(raw: RawSuggestions): PlaceSuggestion[] {
  return (raw.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId && PLACE_ID_PATTERN.test(p.placeId)))
    .map((p) => ({
      placeId: p.placeId!,
      name: p.structuredFormat?.mainText?.text ?? "",
      address: p.structuredFormat?.secondaryText?.text ?? "",
    }))
    .filter((s) => s.name);
}

export function mapPlaceDetails(raw: RawDetails): PlaceDetails | null {
  if (!raw.id || !PLACE_ID_PATTERN.test(raw.id)) return null;
  return {
    placeId: raw.id,
    name: raw.displayName?.text ?? "",
    address: raw.formattedAddress ?? null,
    rating: typeof raw.rating === "number" ? raw.rating : null,
    ratingCount: raw.userRatingCount ?? 0,
    reviews: (raw.reviews ?? []).slice(0, 5).map((r) => ({
      rating: typeof r.rating === "number" ? r.rating : null,
      text: r.text?.text ?? r.originalText?.text ?? "",
      relativeTime: r.relativePublishTimeDescription ?? "",
      publishTime: r.publishTime ?? null,
      author: {
        name: r.authorAttribution?.displayName ?? "Utilisateur Google",
        uri: httpsOrNull(r.authorAttribution?.uri),
        photoUri: httpsOrNull(r.authorAttribution?.photoUri),
      },
    })),
    website: httpsOrNull(raw.websiteUri),
    phone: raw.nationalPhoneNumber ?? null,
    openingHours: raw.regularOpeningHours?.weekdayDescriptions ?? [],
    googleMapsUri: httpsOrNull(raw.googleMapsUri),
  };
}

// ---------- Appels réseau ----------

async function callGoogle(url: string, init: RequestInit, fieldMask: string): Promise<{ status: number; body: unknown } | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  try {
    const response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": fieldMask },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { status: response.status, body: await response.json().catch(() => null) };
  } catch (error) {
    console.error("google-places: appel impossible", error instanceof Error ? error.name : "erreur");
    return { status: 0, body: null };
  }
}

// Suggestions pendant la frappe (France, en français). Le jeton de session regroupe la recherche et la fiche.
export async function fetchSuggestions(input: string, sessionToken: string): Promise<PlacesResult<PlaceSuggestion[]>> {
  if (!isGooglePlacesEnabled()) return { ok: false, error: "disabled" };
  const result = await callGoogle(
    `${API}/places:autocomplete`,
    { method: "POST", body: JSON.stringify({ input, sessionToken, languageCode: "fr", regionCode: "fr" }) },
    AUTOCOMPLETE_FIELD_MASK,
  );
  if (!result || result.status !== 200) {
    if (result) console.error("google-places: suggestions", result.status);
    return { ok: false, error: "unavailable" };
  }
  return { ok: true, data: mapSuggestions(result.body as RawSuggestions) };
}

// Fiche d'un établissement. Avec le jeton de la recherche : termine la session (suggestions gratuites).
export async function fetchPlaceDetails(placeId: string, sessionToken?: string): Promise<PlacesResult<PlaceDetails>> {
  if (!isGooglePlacesEnabled()) return { ok: false, error: "disabled" };
  if (!PLACE_ID_PATTERN.test(placeId)) return { ok: false, error: "not_found" };

  const params = new URLSearchParams({ languageCode: "fr", regionCode: "fr" });
  if (sessionToken) params.set("sessionToken", sessionToken);
  const result = await callGoogle(`${API}/places/${encodeURIComponent(placeId)}?${params}`, { method: "GET" }, DETAILS_FIELD_MASK);

  if (!result) return { ok: false, error: "disabled" };
  if (result.status === 404 || result.status === 400) return { ok: false, error: "not_found" };
  if (result.status !== 200) {
    console.error("google-places: fiche", result.status);
    return { ok: false, error: "unavailable" };
  }
  const details = mapPlaceDetails(result.body as RawDetails);
  return details ? { ok: true, data: details } : { ok: false, error: "not_found" };
}
