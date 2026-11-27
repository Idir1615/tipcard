// Tests de bout en bout : le site vu de l'extérieur, comme un visiteur (lecture seule : aucune donnée créée,
// aucun scan enregistré — les codes testés n'existent pas).
// Lancer : npm run test:e2e (site en ligne par défaut, ou E2E_BASE_URL=http://localhost:3000).
import { describe, expect, it } from "vitest";

const BASE = (process.env.E2E_BASE_URL ?? "https://insidy-nfc.vercel.app").replace(/\/$/, "");
const get = (path: string) => fetch(`${BASE}${path}`, { redirect: "manual", headers: { "user-agent": "insidy-e2e" } });
const location = (r: Response) => new URL(r.headers.get("location") ?? "", BASE).pathname;

describe(`parcours public (${BASE})`, () => {
  it.each(["/", "/connexion", "/inscription", "/mot-de-passe-oublie", "/carte-indisponible", "/mentions-legales", "/confidentialite", "/conditions"])(
    "%s s'affiche",
    async (path) => expect((await get(path)).status).toBe(200),
  );

  it("en-têtes de sécurité présents", async () => {
    const response = await get("/");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  it("adresse inconnue : page 404", async () => expect((await get("/page-qui-n-existe-pas")).status).toBe(404));
});

describe("redirection des cartes", () => {
  it.each(["/n/ZZZZZZZZZZ", "/q/ZZZZZZZZZZ", "/n/code-invalide"])("%s (carte inconnue) → 302 vers « carte indisponible »", async (path) => {
    const response = await get(path);
    expect(response.status).toBe(302);
    expect(location(response)).toBe("/carte-indisponible");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
});

describe("accès protégés (visiteur non connecté)", () => {
  it.each(["/tableau-de-bord", "/tableau-de-bord/cartes", "/tableau-de-bord/parametres"])("%s → page de connexion", async (path) => {
    const response = await get(path);
    expect([302, 303, 307]).toContain(response.status);
    expect(location(response)).toBe("/connexion");
  });

  it.each(["/admin", "/admin/cartes", "/admin/cartes/export?lot=x", "/admin/utilisateurs"])("%s → 404 (l'admin ne se révèle pas)", async (path) => {
    expect((await get(path)).status).toBe(404);
  });

  it("invitation avec un faux jeton : « invitation expirée », aucune information", async () => {
    const response = await get(`/invitation/${"a".repeat(43)}`);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("expirée");
  });
});

describe("santé du service", () => {
  it("/sante : base et redirection opérationnelles", async () => {
    const response = await get("/sante");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok" });
  });
});
