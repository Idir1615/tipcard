import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { UUID_PATTERN } from "@/lib/validation";
import { qrDownloadResponse } from "@/lib/qr";

// QR code de n'importe quelle carte (admin), y compris les cartes vierges avant impression.
export async function GET(request: NextRequest, ctx: RouteContext<"/admin/cartes/[id]/qr">) {
  const { db } = await requireAdmin();
  const { id } = await ctx.params;
  if (!UUID_PATTERN.test(id)) return new Response("Carte introuvable", { status: 404 });

  const { data: card } = await db.from("cards").select("code, name").eq("id", id).maybeSingle();
  if (!card) return new Response("Carte introuvable", { status: 404 });

  return qrDownloadResponse(card, request.nextUrl.searchParams.get("format"));
}
