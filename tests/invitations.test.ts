import { describe, expect, it } from "vitest";
import { INVITATION_TOKEN_PATTERN, generateInvitationToken, hashInvitationToken, isSafeNextPath } from "@/lib/invitations";

describe("jetons d'invitation", () => {
  it("43 caractères base64url, tous différents", () => {
    const tokens = Array.from({ length: 200 }, generateInvitationToken);
    tokens.forEach((t) => expect(INVITATION_TOKEN_PATTERN.test(t)).toBe(true));
    expect(new Set(tokens).size).toBe(200);
  });

  it("seule l'empreinte SHA-256 est stockée : stable, 64 caractères hexadécimaux, différente du jeton", () => {
    const token = generateInvitationToken();
    const hash = hashInvitationToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInvitationToken(token)).toBe(hash);
    expect(hash).not.toContain(token);
  });
});

describe("retour après connexion (liste fermée)", () => {
  it.each(["/tableau-de-bord", "/tableau-de-bord/cartes?activer=QXopA58jdZ", `/invitation/${"a".repeat(43)}`])("accepte %s", (path) => expect(isSafeNextPath(path)).toBe(true));
  it.each(["https://evil.com", "//evil.com", "/admin", `/invitation/${"a".repeat(42)}`, "/invitation/../admin", null, ""])("refuse %s", (path) =>
    expect(isSafeNextPath(path)).toBe(false),
  );
});
