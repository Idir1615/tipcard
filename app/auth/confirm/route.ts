import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Lien reçu par email après l'inscription : Supabase renvoie ici avec un code à échanger contre une session.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return Response.redirect(new URL("/tableau-de-bord", request.url), 303);
  }

  return Response.redirect(new URL("/connexion?erreur=lien", request.url), 303);
}
