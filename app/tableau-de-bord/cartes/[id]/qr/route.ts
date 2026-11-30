import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/validation";
import { LOGO_MAX_BYTES, isAcceptedLogo, qrDownloadResponse, qrWithLogoResponse } from "@/lib/qr";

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

// QR code avec le logo envoyé dans le formulaire (non stocké).
export async function POST(request: NextRequest, ctx: RouteContext<"/tableau-de-bord/cartes/[id]/qr">) {
  const { id } = await ctx.params;
  if (!UUID_PATTERN.test(id)) return new Response("Carte introuvable", { status: 404 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Non connecté", { status: 401 });
  const { data: card } = await supabase.from("cards").select("code, name").eq("id", id).maybeSingle();
  if (!card) return new Response("Carte introuvable", { status: 404 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("logo");
  if (!(file instanceof File) || file.size === 0) return new Response("Choisissez un logo (PNG ou JPEG).", { status: 400 });
  if (file.size > LOGO_MAX_BYTES) return new Response("Logo trop lourd (1 Mo maximum).", { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isAcceptedLogo(bytes)) return new Response("Format refusé : PNG ou JPEG uniquement.", { status: 415 });

  try {
    return await qrWithLogoResponse(card, bytes, String(form?.get("format") ?? "png"));
  } catch {
    return new Response("Image illisible. Essayez un autre fichier PNG ou JPEG.", { status: 400 });
  }
}
