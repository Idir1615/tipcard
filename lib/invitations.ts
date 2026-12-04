import { createHash, randomBytes } from "node:crypto";

// Jeton d'invitation : 32 octets aléatoires (générateur cryptographique), en base64url → 43 caractères.
// Il n'est JAMAIS stocké : la base ne garde que son empreinte SHA-256.
export const INVITATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Pages vers lesquelles on peut revenir après connexion ou inscription (liste fermée : jamais un site extérieur).
export function isSafeNextPath(path: unknown): path is string {
  return typeof path === "string" && (/^\/invitation\/[A-Za-z0-9_-]{43}$/.test(path) || path === "/tableau-de-bord" || /^\/tableau-de-bord\/cartes\?activer=[A-Za-z0-9]{10}$/.test(path));
}
