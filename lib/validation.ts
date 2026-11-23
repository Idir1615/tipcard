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
