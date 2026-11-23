// Validations côté serveur, identiques aux contraintes de la base.

// Liens de collecte d'avis Google acceptés, et RIEN d'autre (liste fermée, ancrée du début à la fin) :
//   https://search.google.com/local/writereview?placeid=<id>   (lien officiel « Écrire un avis »)
//   https://g.page/r/<id>/review                                (lien court de la fiche Google)
//   https://maps.app.goo.gl/<id>                                (lien court Google Maps)
// Refuse : http, autres domaines, faux sous-domaines (google.evil.com), redirections Google (google.com/url?q=…).
// Même expression que la contrainte SQL stores_google_review_url_check (migration 0007).
export const GOOGLE_REVIEW_URL_PATTERN =
  /^https:\/\/(search\.google\.com\/local\/writereview\?placeid=[A-Za-z0-9_-]+(&[A-Za-z0-9_.%=-]*)*|g\.page\/r\/[A-Za-z0-9_-]+\/review\/?|maps\.app\.goo\.gl\/[A-Za-z0-9_-]+\/?)$/;

export function isGoogleReviewUrl(value: unknown): value is string {
  return typeof value === "string" && value.length <= 500 && GOOGLE_REVIEW_URL_PATTERN.test(value);
}
export const CARD_CODE_PATTERN = /^[a-zA-Z0-9]{10}$/;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readText(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

// Retire les paramètres de suivi (utm_…) ajoutés par certains sites lors du copier-coller.
export function cleanGoogleUrl(raw: string): string {
  try {
    const url = new URL(raw);
    [...url.searchParams.keys()].filter((k) => k.startsWith("utm_")).forEach((k) => url.searchParams.delete(k));
    return url.toString();
  } catch {
    return raw;
  }
}

// Adresse publique d'une carte (NFC ou QR).
export function cardUrl(code: string, source: "n" | "q" = "n"): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://insidy-nfc.vercel.app";
  return `${base}/${source}/${code}`;
}

// ============================================================
// Destinations « site de l'entreprise » (mêmes règles que la migration 0012)
// ============================================================

// Adresse de page acceptée : https, hôte classique (pas d'IP, pas d'identifiants, pas de port), 500 caractères max.
export const WEBSITE_URL_PATTERN = /^https:\/\/([a-z0-9-]+\.)+[a-z]{2,24}(\/[^\s]*)?$/;
const DOMAIN_PATTERN = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
// Raccourcisseurs, redirecteurs, hébergements de pages libres et nos propres domaines : jamais acceptés.
const BLOCKED_DOMAIN_PATTERN =
  /(^|\.)(bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|is\.gd|buff\.ly|cutt\.ly|rebrand\.ly|shorturl\.at|linktr\.ee|lnk\.bio|google\.[a-z.]+|g\.page|vercel\.app|netlify\.app|github\.io|pages\.dev|web\.app|firebaseapp\.com|supabase\.co|ngrok\.io|ngrok-free\.app)$/;

export function isBlockedDomain(domain: string): boolean {
  return BLOCKED_DOMAIN_PATTERN.test(domain);
}

// « https://www.MbDesign.fr/menu » → « mbdesign.fr ». Renvoie null si ce n'est pas un domaine valide.
export function normalizeDomain(input: string): string | null {
  const raw = input.trim().toLowerCase();
  let host = raw;
  try {
    host = new URL(raw.includes("://") ? raw : `https://${raw}`).hostname;
  } catch {
    return null;
  }
  host = host.replace(/^www\./, "");
  return DOMAIN_PATTERN.test(host) && host.length <= 253 ? host : null;
}

// Nettoie une adresse de page saisie par le commerçant. Renvoie null si elle n'est pas acceptable.
export function normalizeWebsiteUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  [...url.searchParams.keys()].filter((k) => k.startsWith("utm_")).forEach((k) => url.searchParams.delete(k));
  const result = `https://${url.hostname.toLowerCase()}${url.pathname === "/" && !url.search && !url.hash ? "" : url.pathname}${url.search}${url.hash}`;
  return result.length <= 500 && WEBSITE_URL_PATTERN.test(result) && !isBlockedDomain(url.hostname.toLowerCase()) ? result : null;
}

// Hôte d'une adresse, sans « www. » (même logique que url_host en SQL).
export function urlHost(url: string): string {
  return (url.match(/^https:\/\/([^/?#]+)/)?.[1] ?? "").toLowerCase().replace(/^www\./, "");
}

// Dernier verrou avant une redirection : lien d'avis Google OU page de site au format accepté.
// (L'appartenance du domaine à l'entreprise et sa validation sont vérifiées par la base à chaque scan.)
export function isSafeRedirect(value: unknown): value is string {
  return (
    isGoogleReviewUrl(value) ||
    (typeof value === "string" && value.length <= 500 && WEBSITE_URL_PATTERN.test(value) && !isBlockedDomain(urlHost(value)))
  );
}

// ============================================================
// Google Places (migration 0013)
// ============================================================

// Identifiant Google d'un établissement (Place ID) : même règle que la contrainte SQL.
export const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{10,300}$/;

// Lien « Écrire un avis » officiel, fabriqué à partir du Place ID (accepté par isGoogleReviewUrl).
export function buildGoogleReviewUrl(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${placeId}`;
}
