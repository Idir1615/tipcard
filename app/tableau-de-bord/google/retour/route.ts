import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { getSession } from "@/lib/session";
import { listLocations, matchLocation } from "@/lib/google-business";
import { OAUTH_STATE_COOKIE, emailFromIdToken, encryptToken, exchangeCode, isGoogleBusinessEnabled } from "@/lib/google-oauth";

// Retour de Google après « Autoriser » : vérification du state, échange du code contre les jetons,
// enregistrement du jeton de rafraîchissement CHIFFRÉ (jamais en clair, jamais lisible depuis le navigateur).
export async function GET(request: NextRequest) {
  const back = (result: string) => Response.redirect(new URL(`/tableau-de-bord/parametres?google=${result}#google`, request.url), 303);
  const { user, organization, membership } = await getSession();
  if (!user || !organization || membership?.role !== "owner" || !isGoogleBusinessEnabled()) return back("erreur");

  const cookieStore = await cookies();
  const expected = cookieStore.get(OAUTH_STATE_COOKIE)?.value ?? "";
  cookieStore.delete({ name: OAUTH_STATE_COOKIE, path: "/tableau-de-bord/google" });
  const given = request.nextUrl.searchParams.get("state") ?? "";
  if (!expected || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) return back("erreur");

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return back("annule"); // l'utilisateur a refusé sur l'écran Google

  const tokens = await exchangeCode(code, request.nextUrl.origin);
  if (!tokens.refresh_token) return back("erreur");

  const db = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await db.from("google_connections").upsert({
    organization_id: organization.id,
    google_email: emailFromIdToken(tokens.id_token),
    refresh_token_enc: encryptToken(tokens.refresh_token),
    connected_by: user.id,
    created_at: new Date().toISOString(),
  });
  if (error) return back("erreur");

  // Reconnaissance automatique de la fiche de chaque boutique (le commerçant n'a rien à choisir), parmi les
  // fiches validées. Une boutique reliée à une fiche non validée (doublon sans avis) est aussi corrigée.
  const locations = await listLocations(organization.id);
  if (typeof locations !== "string" && locations.length) {
    const verified = new Set(locations.filter((l) => l.verified).map((l) => l.name));
    const { data: stores } = await db.from("stores").select("id, name, google_location_name").eq("organization_id", organization.id);
    const toLink = (stores ?? []).filter((s) => !s.google_location_name || !verified.has(s.google_location_name as string));
    for (const store of toLink) {
      const match = matchLocation(store.name as string, stores!.length, locations);
      if (match) await db.from("stores").update({ google_location_name: match.name }).eq("id", store.id);
    }
  }
  return back("ok");
}
