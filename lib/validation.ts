// Validations côté serveur, identiques aux contraintes de la base.

export const GOOGLE_REVIEW_URL_PATTERN = /^https:\/\/(search\.google\.com|g\.page|www\.google\.[a-z.]+|maps\.app\.goo\.gl)\//;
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
