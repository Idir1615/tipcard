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
