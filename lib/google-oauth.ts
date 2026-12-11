import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Connexion du compte Google du commerçant (OAuth 2.0), pour l'API Google Business Profile.
// Variables (serveur uniquement, jamais NEXT_PUBLIC_) : GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET,
// GOOGLE_TOKEN_KEY (32 octets aléatoires en base64, sert à chiffrer le jeton enregistré en base).

export const GOOGLE_SCOPES = ["openid", "email", "https://www.googleapis.com/auth/business.manage"];
export const OAUTH_STATE_COOKIE = "google_oauth_state";

export function isGoogleBusinessEnabled(): boolean {
  return Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET && tokenKey());
}

export function redirectUri(origin: string): string {
  return `${origin}/tableau-de-bord/google/retour`;
}

export function buildAuthUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: GOOGLE_SCOPES.join(" "),
    access_type: "offline", // jeton de rafraîchissement : lire les avis sans reconnecter à chaque fois
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

// ---------- Chiffrement du jeton (AES-256-GCM) ----------

function tokenKey(): Buffer | null {
  const raw = process.env.GOOGLE_TOKEN_KEY;
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export function encryptToken(plain: string, key: Buffer | null = tokenKey()): string {
  if (!key) throw new Error("GOOGLE_TOKEN_KEY manquante ou invalide (32 octets en base64)");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decryptToken(sealed: string, key: Buffer | null = tokenKey()): string {
  if (!key) throw new Error("GOOGLE_TOKEN_KEY manquante ou invalide (32 octets en base64)");
  const [iv, tag, data] = sealed.split(".").map((p) => Buffer.from(p, "base64url"));
  if (!iv || !tag || !data) throw new Error("jeton chiffré invalide");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

// ---------- Échanges avec Google ----------

type TokenResponse = { access_token?: string; refresh_token?: string; id_token?: string; error?: string };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET ?? "",
      ...body,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return (await response.json()) as TokenResponse;
}

export function exchangeCode(code: string, origin: string) {
  return tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri(origin) });
}

export async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const result = await tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" });
  return result.access_token ?? null;
}

export async function revokeToken(token: string): Promise<void> {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST", signal: AbortSignal.timeout(8000) }).catch(() => {});
}

// Email du compte Google, lu dans l'id_token renvoyé par Google lui-même (canal direct serveur à serveur).
export function emailFromIdToken(idToken: string | undefined): string | null {
  const payload = idToken?.split(".")[1];
  if (!payload) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: unknown };
    return typeof data.email === "string" ? data.email : null;
  } catch {
    return null;
  }
}
