import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { decryptToken, refreshAccessToken } from "@/lib/google-oauth";

// Lecture des avis et réponses via l'API Google Business Profile, au nom du compte Google connecté par
// l'admin de l'entreprise. Les avis ne sont JAMAIS enregistrés chez Insidy : lus en direct à chaque affichage.

export type GoogleError = "not_connected" | "not_approved" | "expired" | "unavailable";
// verified : fiche validée par son propriétaire. Une fiche non validée est souvent un doublon, sans les vrais avis.
export type BusinessLocation = { name: string; title: string; address: string | null; verified: boolean };
export type BusinessReview = {
  name: string; // accounts/…/locations/…/reviews/… (sert à répondre)
  author: string;
  photo: string | null;
  rating: number | null;
  text: string | null;
  createdAt: string;
  reply: { text: string; updatedAt: string } | null;
};
export type ReviewsPage = { reviews: BusinessReview[]; average: number | null; total: number; nextPageToken: string | null };

export const LOCATION_NAME_PATTERN = /^accounts\/[0-9]+\/locations\/[0-9]+$/;
export const REVIEW_NAME_PATTERN = /^accounts\/[0-9]+\/locations\/[0-9]+\/reviews\/[A-Za-z0-9_-]+$/;
const STARS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

function serviceDb() {
  return createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Jeton d'accès (valable 1 h) obtenu à partir du jeton de rafraîchissement chiffré de l'entreprise.
async function accessTokenFor(organizationId: string): Promise<string | GoogleError> {
  const { data } = await serviceDb().from("google_connections").select("refresh_token_enc").eq("organization_id", organizationId).maybeSingle();
  if (!data) return "not_connected";
  try {
    return (await refreshAccessToken(decryptToken(data.refresh_token_enc as string))) ?? "expired";
  } catch {
    return "expired";
  }
}

// knownToken : jeton déjà obtenu (lecture de plusieurs pages d'avis sans redemander un jeton à chaque page).
async function googleFetch<T>(organizationId: string, url: string, init: RequestInit = {}, knownToken?: string): Promise<T | GoogleError> {
  const token = knownToken ?? (await accessTokenFor(organizationId));
  if (token === "not_connected" || token === "expired" || token === "not_approved" || token === "unavailable") return token;
  try {
    const response = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    // Accès à l'API pas encore accordé par Google (quota à 0) ou API non activée.
    if (response.status === 403 || response.status === 429) return "not_approved";
    if (response.status === 401) return "expired";
    if (!response.ok) return "unavailable";
    return (response.status === 204 ? {} : await response.json()) as T;
  } catch {
    return "unavailable";
  }
}

const isError = (value: unknown): value is GoogleError => typeof value === "string";

// Toutes les fiches que le compte Google connecté gère (pour relier chaque boutique à la sienne).
export async function listLocations(organizationId: string): Promise<BusinessLocation[] | GoogleError> {
  const accounts = await googleFetch<{ accounts?: { name: string }[] }>(organizationId, "https://mybusinessaccountmanagement.googleapis.com/v1/accounts");
  if (isError(accounts)) return accounts;
  const locations: BusinessLocation[] = [];
  for (const account of (accounts.accounts ?? []).slice(0, 10)) {
    const result = await googleFetch<{
      locations?: { name: string; title?: string; storefrontAddress?: { addressLines?: string[]; locality?: string }; metadata?: { hasVoiceOfMerchant?: boolean } }[];
    }>(
      organizationId,
      `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress,metadata&pageSize=100`,
    );
    if (isError(result)) return result;
    (result.locations ?? []).forEach((l) => {
      const name = `${account.name}/${l.name}`; // accounts/X + locations/Y
      if (!LOCATION_NAME_PATTERN.test(name)) return;
      const address = [...(l.storefrontAddress?.addressLines ?? []), l.storefrontAddress?.locality].filter(Boolean).join(", ");
      locations.push({ name, title: l.title ?? "Sans nom", address: address || null, verified: l.metadata?.hasVoiceOfMerchant === true });
    });
  }
  // Fiches validées d'abord : ce sont elles qui portent les vrais avis.
  return locations.sort((a, b) => Number(b.verified) - Number(a.verified));
}

// Fiche à relier automatiquement à une boutique, parmi les fiches VALIDÉES seulement (un doublon non validé
// porte le même nom mais aucun avis) : la seule fiche s'il n'y a qu'une boutique, sinon celle du même nom.
export function matchLocation(storeName: string, storeCount: number, locations: BusinessLocation[]): BusinessLocation | null {
  const verified = locations.filter((l) => l.verified);
  if (storeCount === 1 && verified.length === 1) return verified[0];
  return verified.find((l) => sameName(l.title, storeName)) ?? null;
}

// « CM CAFE PARIS 15 » = « Cm Café Paris 15 » (sans accents, casse ni espaces en trop).
function sameName(a: string, b: string) {
  const clean = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  return clean(a) === clean(b);
}

type RawReview = {
  name?: string;
  reviewer?: { displayName?: string; profilePhotoUrl?: string; isAnonymous?: boolean };
  starRating?: string;
  comment?: string;
  createTime?: string;
  reviewReply?: { comment?: string; updateTime?: string };
};

// « (Translated by Google) … (Original) texte » → texte ; « texte (Translated by Google) … » → texte.
export function originalText(comment: string): string {
  const original = comment.indexOf("(Original)\n");
  if (original !== -1) return comment.slice(original + "(Original)\n".length).trim();
  return comment.split("(Translated by Google)")[0].trim() || comment.trim();
}

export function mapReview(raw: RawReview): BusinessReview | null {
  if (!raw.name || !REVIEW_NAME_PATTERN.test(raw.name)) return null;
  return {
    name: raw.name,
    author: raw.reviewer?.isAnonymous ? "Utilisateur Google" : (raw.reviewer?.displayName ?? "Utilisateur Google"),
    photo: raw.reviewer?.profilePhotoUrl?.startsWith("https://") ? raw.reviewer.profilePhotoUrl : null,
    rating: raw.starRating ? (STARS[raw.starRating] ?? null) : null,
    // Google ajoute parfois la traduction automatique : on garde le texte d'origine.
    text: raw.comment ? originalText(raw.comment) : null,
    createdAt: raw.createTime ?? "",
    reply: raw.reviewReply?.comment ? { text: raw.reviewReply.comment, updatedAt: raw.reviewReply.updateTime ?? "" } : null,
  };
}

// Avis d'une fiche, les plus récents d'abord (50 par page).
export async function listReviews(organizationId: string, locationName: string, pageToken?: string, knownToken?: string): Promise<ReviewsPage | GoogleError> {
  if (!LOCATION_NAME_PATTERN.test(locationName)) return "unavailable";
  const params = new URLSearchParams({ pageSize: "50", orderBy: "updateTime desc", ...(pageToken && { pageToken }) });
  const result = await googleFetch<{ reviews?: RawReview[]; averageRating?: number; totalReviewCount?: number; nextPageToken?: string }>(
    organizationId,
    `https://mybusiness.googleapis.com/v4/${locationName}/reviews?${params}`,
    {},
    knownToken,
  );
  if (isError(result)) return result;
  return {
    reviews: (result.reviews ?? []).map(mapReview).filter((r): r is BusinessReview => r !== null),
    average: typeof result.averageRating === "number" ? result.averageRating : null,
    total: result.totalReviewCount ?? 0,
    nextPageToken: result.nextPageToken ?? null,
  };
}

// TOUS les avis d'une fiche (jusqu'à maxPages × 50), pour les objectifs et le filtre « Sans réponse ».
// complete = false si la fiche a encore plus d'avis que la limite (les compteurs sont alors des minimums).
export async function listAllReviews(
  organizationId: string,
  locationName: string,
  maxPages = 10,
): Promise<(Omit<ReviewsPage, "nextPageToken"> & { complete: boolean }) | GoogleError> {
  const token = await accessTokenFor(organizationId);
  // Le jeton est lui-même un texte : on compare aux codes d'erreur, pas au type.
  if (Object.hasOwn(GOOGLE_ERROR_MESSAGES, token)) return token as GoogleError;
  const first = await listReviews(organizationId, locationName, undefined, token);
  if (isError(first)) return first;
  const reviews = [...first.reviews];
  let next = first.nextPageToken;
  for (let page = 1; next && page < maxPages; page++) {
    const more = await listReviews(organizationId, locationName, next, token);
    if (isError(more)) break; // on garde ce qui a déjà été lu
    reviews.push(...more.reviews);
    next = more.nextPageToken;
  }
  return { reviews, average: first.average, total: first.total, complete: !next };
}

// Étiquette de cache des avis d'une fiche (vidée dès qu'une réponse est publiée ou supprimée).
export const reviewsCacheTag = (locationName: string) => `google-reviews:${locationName}`;

// Tous les avis d'une fiche, gardés 2 minutes en mémoire : la page Avis et la Vue d'ensemble s'ouvrent sans attendre
// Google à chaque fois. Une erreur n'est gardée que quelques secondes.
export async function getAllReviewsCached(organizationId: string, locationName: string) {
  "use cache";
  cacheTag(reviewsCacheTag(locationName));
  const result = await listAllReviews(organizationId, locationName);
  if (typeof result === "string") cacheLife("seconds");
  else cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  return result;
}

type RawMedia = { googleUrl?: string; thumbnailUrl?: string; mediaFormat?: string; locationAssociation?: { category?: string } };

// Image d'une fiche servie par Google (pas d'autre domaine accepté).
const isGoogleImage = (url: string | undefined): url is string => !!url && /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//.test(url);

// Logo de la fiche (sinon sa photo de profil), parmi les photos de la fiche. null si aucune.
export function pickLogo(items: RawMedia[]): string | null {
  for (const category of ["LOGO", "PROFILE"]) {
    const item = items.find((m) => m.locationAssociation?.category === category && m.mediaFormat !== "VIDEO");
    const url = item && (isGoogleImage(item.thumbnailUrl) ? item.thumbnailUrl : item.googleUrl);
    if (isGoogleImage(url)) return url;
  }
  return null;
}

// Logo d'une fiche, gardé en cache quelques heures (une requête Google au plus par fiche et par période).
// Gratuit (API Business Profile). Ne renvoie qu'une adresse d'image publique, jamais le jeton.
export async function getLocationLogo(organizationId: string, locationName: string): Promise<string | null> {
  "use cache";
  const result = LOCATION_NAME_PATTERN.test(locationName)
    ? await googleFetch<{ mediaItems?: RawMedia[] }>(organizationId, `https://mybusiness.googleapis.com/v4/${locationName}/media?pageSize=100`)
    : "unavailable";
  // Pas de logo (ou Google indisponible / pas encore connecté) : on réessaie quelques minutes plus tard seulement.
  const logo = isError(result) ? null : pickLogo(result.mediaItems ?? []);
  if (logo) cacheLife("hours");
  else cacheLife("minutes");
  return logo;
}

// Répondre (ou modifier sa réponse). Google limite la réponse à 4 096 octets.
export async function replyToReview(organizationId: string, reviewName: string, text: string): Promise<true | GoogleError> {
  if (!REVIEW_NAME_PATTERN.test(reviewName)) return "unavailable";
  const result = await googleFetch(organizationId, `https://mybusiness.googleapis.com/v4/${reviewName}/reply`, {
    method: "PUT",
    body: JSON.stringify({ comment: text }),
  });
  return isError(result) ? result : true;
}

export async function deleteReply(organizationId: string, reviewName: string): Promise<true | GoogleError> {
  if (!REVIEW_NAME_PATTERN.test(reviewName)) return "unavailable";
  const result = await googleFetch(organizationId, `https://mybusiness.googleapis.com/v4/${reviewName}/reply`, { method: "DELETE" });
  return isError(result) ? result : true;
}

export const GOOGLE_ERROR_MESSAGES: Record<GoogleError, string> = {
  not_connected: "Connectez votre compte Google dans Paramètres pour voir tous vos avis ici.",
  not_approved: "Bientôt disponible : Google n'a pas encore ouvert l'accès aux avis pour Insidy NFC.",
  expired: "La connexion à Google a expiré. Reconnectez votre compte Google dans Paramètres.",
  unavailable: "Google ne répond pas pour le moment. Réessayez dans quelques minutes.",
};
