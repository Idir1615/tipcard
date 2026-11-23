import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/validation";
import { qrDownloadResponse } from "@/lib/qr";

// QR code d'une carte du commerçant connecté.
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

  return qrDownloadResponse(card, request.nextUrl.searchParams.get("format"));
}
