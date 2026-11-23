import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { cardUrl } from "@/lib/validation";
import { download, slugify } from "@/lib/qr";

// Export CSV d'un lot de cartes, pour le fournisseur / l'imprimeur : code, lien NFC à écrire, lien QR à imprimer.
export async function GET(request: NextRequest) {
  const { db } = await requireAdmin();
  const batch = request.nextUrl.searchParams.get("lot")?.slice(0, 60) ?? "";
  if (!batch) return new Response("Lot manquant", { status: 400 });

  const { data: cards } = await db.from("cards").select("code, status, created_at").eq("batch_label", batch).order("created_at");
  const lines = [
    ["code", "lien_nfc", "lien_qr", "statut"],
    ...(cards ?? []).map((c) => [c.code, cardUrl(c.code, "n"), cardUrl(c.code, "q"), c.status]),
  ];
  // Séparateur « ; » et BOM : ouverture directe dans Excel en français.
  const csv = "\uFEFF" + lines.map((l) => l.join(";")).join("\r\n");
  return new Response(csv, { headers: download("text/csv; charset=utf-8", `lot-${slugify(batch)}.csv`) });
}
