import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectDeviceType, handleScan } from "@/lib/scan";

const GOOGLE_URL = "https://search.google.com/local/writereview?placeid=ABC";
const request = (path: string, userAgent = "Mozilla/5.0 (iPhone)") =>
  new Request(`https://insidy-nfc.vercel.app${path}`, { headers: { "user-agent": userAgent } });

// Simule la réponse de la fonction SQL record_scan.
function mockRecordScan(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("redirection d'une carte", () => {
  it("carte active : 302 immédiat vers Google, sans cache", async () => {
    const fetchMock = mockRecordScan(GOOGLE_URL);
    const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(GOOGLE_URL);
    expect(response.headers.get("cache-control")).toBe("no-store");
    // Un seul appel à la base, avec la source et l'appareil.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ p_code: "QXopA58jdZ", p_source: "nfc", p_device_type: "ios" });
  });

  it("carte vers le site de l'entreprise (domaine validé par la base) : 302 vers la page", async () => {
    mockRecordScan("https://mbdesign.fr/menu");
    const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");
    expect(response.headers.get("location")).toBe("https://mbdesign.fr/menu");
  });

  it("source QR transmise", async () => {
    const fetchMock = mockRecordScan(GOOGLE_URL);
    await handleScan(request("/q/QXopA58jdZ"), "QXopA58jdZ", "qr");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).p_source).toBe("qr");
  });

  it("carte inconnue, en attente ou désactivée : page « carte indisponible »", async () => {
    mockRecordScan(null);
    const response = await handleScan(request("/n/Inconnu123"), "Inconnu123", "nfc");
    expect(response.headers.get("location")).toBe("https://insidy-nfc.vercel.app/carte-indisponible?code=Inconnu123");
  });

  it("code invalide : aucune requête à la base", async () => {
    const fetchMock = mockRecordScan(GOOGLE_URL);
    const response = await handleScan(request("/n/bad"), "bad'code", "nfc");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toMatch(/\/carte-indisponible(\?code=[A-Za-z0-9]{10})?$/);
  });

  it.each([
    "https://www.google.com/url?q=https://evil.com",
    "http://search.google.com/local/writereview?placeid=ABC",
    "https://bit.ly/abc",
    "https://192.168.1.1/",
    "https://mbdesign.fr@evil.com/",
    "javascript:alert(1)",
  ])(
    "même si la base renvoie un lien piégé (%s), aucune redirection vers ce lien",
    async (url) => {
      mockRecordScan(url);
      const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");
      expect(response.headers.get("location")).toMatch(/\/carte-indisponible(\?code=[A-Za-z0-9]{10})?$/);
    },
  );

  it("refuse de rediriger vers une adresse non https", async () => {
    mockRecordScan("javascript:alert(1)");
    const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");
    expect(response.headers.get("location")).toMatch(/\/carte-indisponible(\?code=[A-Za-z0-9]{10})?$/);
  });

  it("base en panne : page « carte indisponible », jamais d'erreur technique", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toMatch(/\/carte-indisponible(\?code=[A-Za-z0-9]{10})?$/);
  });

  it("erreur HTTP de la base : page « carte indisponible »", async () => {
    mockRecordScan({ message: "boom" }, 500);
    const response = await handleScan(request("/n/QXopA58jdZ"), "QXopA58jdZ", "nfc");
    expect(response.headers.get("location")).toMatch(/\/carte-indisponible(\?code=[A-Za-z0-9]{10})?$/);
  });
});

describe("type d'appareil", () => {
  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "ios"],
    ["Mozilla/5.0 (Linux; Android 15; Pixel 9)", "android"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "desktop"],
    ["curl/8.0", "other"],
    [null, "other"],
  ])("%s → %s", (userAgent, expected) => expect(detectDeviceType(userAgent)).toBe(expected));
});
