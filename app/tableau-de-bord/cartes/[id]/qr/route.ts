import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN, cardUrl } from "@/lib/validation";

// Télécharge le QR code d'une carte : PNG (écran, impression simple) ou SVG (imprimeur, taille illimitée).
// Le QR pointe vers /q/<code> pour que les scans QR soient comptés à part des scans NFC.
export async function GET(request: NextRequest, ctx: RouteContext<"/tableau-de-bord/cartes/[id]/qr">) {
  const { id } = await ctx.params;
  if (!UUID_PATTERN.test(id)) return new Response("Carte introuvable", { status: 404 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Non connecté", { status: 401 });

  // La RLS ne renvoie la carte que si elle appartient à l'organisation de l'utilisateur.
  const { data: card } = await supabase.from("cards").select("code, name").eq("id", id).maybeSingle();
  if (!card) return new Response("Carte introuvable", { status: 404 });

  const url = cardUrl(card.code, "q");
  const fileName = `qr-${slugify(card.name ?? card.code)}`;
  const options = { errorCorrectionLevel: "M" as const, margin: 2, color: { dark: "#1a1814", light: "#ffffff" } };

  if (request.nextUrl.searchParams.get("format") === "svg") {
    const svg = await QRCode.toString(url, { ...options, type: "svg" });
    return new Response(svg, { headers: download("image/svg+xml", `${fileName}.svg`) });
  }

  const png = await QRCode.toBuffer(url, { ...options, width: 1024 });
  return new Response(new Uint8Array(png), { headers: download("image/png", `${fileName}.png`) });
}

function download(contentType: string, fileName: string) {
  return {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${fileName}"`,
    "Cache-Control": "private, no-store",
  };
}

function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "carte"
  );
}
