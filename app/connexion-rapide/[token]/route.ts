import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INVITATION_TOKEN_PATTERN, hashInvitationToken } from "@/lib/invitations";
import { serviceDb } from "@/lib/quick-login";

// Lien du QR « Me connecter sur mon téléphone » : jeton valable 5 min, utilisable une seule fois.
// 1) Le jeton est « consommé » en une seule requête (used_at), donc impossible à réutiliser.
// 2) Supabase crée un lien de connexion pour ce compte (aucun email envoyé), vérifié aussitôt
//    ici : la session est posée dans les cookies du téléphone.
export async function GET(request: NextRequest, ctx: RouteContext<"/connexion-rapide/[token]">) {
  const { token } = await ctx.params;
  const fail = () => Response.redirect(new URL("/connexion?erreur=qr", request.url), 303);
  if (!INVITATION_TOKEN_PATTERN.test(token)) return fail();

  const db = serviceDb();
  const { data: row } = await db
    .from("quick_login_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("token_hash", hashInvitationToken(token))
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("user_id")
    .maybeSingle();
  if (!row) return fail();

  const { data: userData } = await db.auth.admin.getUserById(row.user_id);
  const user = userData.user;
  const banned = user?.banned_until && Date.parse(user.banned_until) > Date.now();
  if (!user?.email || banned) return fail();

  const { data: link, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email: user.email });
  if (linkError || !link.properties?.hashed_token) return fail();

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (error) return fail();

  return Response.redirect(new URL("/tableau-de-bord/cartes", request.url), 303);
}
