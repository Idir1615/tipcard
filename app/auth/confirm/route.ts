import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSafeNextPath } from "@/lib/invitations";

// Pages autorisées après le clic dans un email (liste fermée : pas de redirection vers un site extérieur).
const ALLOWED_NEXT = ["/tableau-de-bord", "/nouveau-mot-de-passe"];

// Retour d'un lien reçu par email (inscription, mot de passe oublié) : Supabase renvoie ici avec un code à échanger contre une session.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  const destination = next && (ALLOWED_NEXT.includes(next) || isSafeNextPath(next)) ? next : "/tableau-de-bord";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return Response.redirect(new URL(destination, request.url), 303);
  }

  return Response.redirect(new URL("/connexion?erreur=lien", request.url), 303);
}
