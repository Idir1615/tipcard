import { describe, expect, it } from "vitest";
import { isAcceptedLogo, qrSvgWithLogo } from "@/lib/qr";

describe("QR code avec logo", () => {
  it("accepte PNG et JPEG, refuse SVG et le reste", () => {
    expect(isAcceptedLogo(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe(true);
    expect(isAcceptedLogo(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isAcceptedLogo(new TextEncoder().encode("<svg onload=alert(1)>"))).toBe(false);
    expect(isAcceptedLogo(new Uint8Array([]))).toBe(false);
  });
  it("produit un SVG avec le QR et le logo centré", () => {
    const svg = qrSvgWithLogo("https://insidy-nfc.vercel.app/q/ABCDEFGHJK", "AAAA");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('href="data:image/png;base64,AAAA"');
    expect(svg).toContain("<path d=");
  });
});

describe("QR code avec logo : rendu réel", () => {
  it("génère un PNG 1024 px à partir d'un logo PNG", async () => {
    const sharp = (await import("sharp")).default;
    const logo = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#e07a3a" } }).png().toBuffer();
    const { qrWithLogoResponse } = await import("@/lib/qr");
    const response = await qrWithLogoResponse({ code: "ABCDEFGHJK", name: "Comptoir" }, new Uint8Array(logo), "png");
    const png = Buffer.from(await response.arrayBuffer());
    const meta = await sharp(png).metadata();
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect([meta.width, meta.height]).toEqual([1024, 1024]);
  });
});
