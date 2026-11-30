import { describe, expect, it } from "vitest";
import { clientHealth } from "@/lib/client-health";

const now = new Date("2026-11-30T12:00:00Z");

describe("suivi des clients", () => {
  it("actif : cartes actives et scans récents", () => {
    expect(clientHealth({ createdAt: "2026-01-01T00:00:00Z", activeCards: 2, scans30: 15 }, now)).toBe("active");
  });
  it("nouveau : inscrit depuis moins de 14 jours, même sans carte", () => {
    expect(clientHealth({ createdAt: "2026-11-25T00:00:00Z", activeCards: 0, scans30: 0 }, now)).toBe("new");
  });
  it("à relancer : aucune carte active après 14 jours", () => {
    expect(clientHealth({ createdAt: "2026-10-01T00:00:00Z", activeCards: 0, scans30: 0 }, now)).toBe("follow_up");
  });
  it("à relancer : des cartes mais aucun scan depuis 30 jours", () => {
    expect(clientHealth({ createdAt: "2026-10-01T00:00:00Z", activeCards: 3, scans30: 0 }, now)).toBe("follow_up");
  });
});
