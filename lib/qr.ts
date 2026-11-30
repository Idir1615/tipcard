import QRCode from "qrcode";
import { cardUrl } from "@/lib/validation";

// Fichier QR code d'une carte, à télécharger : PNG 1024 px (écran, impression simple) ou SVG (imprimeur).
// Le QR pointe vers /q/<code> pour que les scans QR soient comptés à part des scans NFC.
export async function qrDownloadResponse(card: { code: string; name: string | null }, format: string | null): Promise<Response> {
  const url = cardUrl(card.code, "q");
  const fileName = `qr-${slugify(card.name ?? card.code)}`;
  const options = { errorCorrectionLevel: "M" as const, margin: 2, color: { dark: "#1a1814", light: "#ffffff" } };

  if (format === "svg") {
    const svg = await QRCode.toString(url, { ...options, type: "svg" });
    return new Response(svg, { headers: download("image/svg+xml", `${fileName}.svg`) });
  }
  const png = await QRCode.toBuffer(url, { ...options, width: 1024 });
  return new Response(new Uint8Array(png), { headers: download("image/png", `${fileName}.png`) });
}

export function download(contentType: string, fileName: string) {
  return {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${fileName}"`,
    "Cache-Control": "private, no-store",
  };
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "carte"
  );
}

// ---------- QR code avec logo au centre ----------
// Le logo est envoyé au moment du téléchargement et n'est JAMAIS stocké.
// Correction d'erreur « H » (30 %) : le logo (environ 5 % de la surface) ne gêne pas la lecture.

export const LOGO_MAX_BYTES = 1_000_000;

// Seuls PNG et JPEG sont acceptés (vérifiés par leur signature, pas par le nom du fichier). SVG refusé : il peut contenir du script.
export function isAcceptedLogo(bytes: Uint8Array): boolean {
  const png = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const jpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return png || jpeg;
}

// SVG du QR code (modules dessinés un par un) avec le logo (PNG en data URI) centré sur un fond blanc.
export function qrSvgWithLogo(url: string, logoPngBase64: string): string {
  const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
  const size = qr.modules.size;
  const margin = 2;
  const total = size + margin * 2;
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (qr.modules.get(y, x)) path += `M${x + margin} ${y + margin}h1v1h-1z`;
    }
  }
  const box = total * 0.24;
  const boxPos = (total - box) / 2;
  const logo = box * 0.82;
  const logoPos = (total - logo) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="#ffffff"/>` +
    `<path d="${path}" fill="#1a1814"/>` +
    `<rect x="${boxPos}" y="${boxPos}" width="${box}" height="${box}" rx="${box * 0.15}" fill="#ffffff"/>` +
    `<image x="${logoPos}" y="${logoPos}" width="${logo}" height="${logo}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${logoPngBase64}"/>` +
    `</svg>`
  );
}

export async function qrWithLogoResponse(card: { code: string; name: string | null }, logo: Uint8Array, format: string | null): Promise<Response> {
  const sharp = (await import("sharp")).default;
  // Logo réencodé en PNG 256 px : supprime métadonnées et contenus inattendus.
  const cleanLogo = await sharp(logo).resize(256, 256, { fit: "inside" }).png().toBuffer();
  const svg = qrSvgWithLogo(cardUrl(card.code, "q"), cleanLogo.toString("base64"));
  const fileName = `qr-logo-${slugify(card.name ?? card.code)}`;
  if (format === "svg") return new Response(svg, { headers: download("image/svg+xml", `${fileName}.svg`) });
  const png = await sharp(Buffer.from(svg), { density: 300 }).resize(1024, 1024).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: download("image/png", `${fileName}.png`) });
}
