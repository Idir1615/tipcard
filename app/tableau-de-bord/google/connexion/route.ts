import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { OAUTH_STATE_COOKIE, buildAuthUrl, isGoogleBusinessEnabled } from "@/lib/google-oauth";

// « Connecter mon compte Google » : réservé à l'admin de l'entreprise.
// Un « state » aléatoire est gardé dans un cookie sécurisé et revérifié au retour (protection CSRF).
export async function GET(request: NextRequest) {
  const settings = new URL("/tableau-de-bord/parametres#google", request.url);
  const { membership } = await getSession();
  if (membership?.role !== "owner" || !isGoogleBusinessEnabled()) return Response.redirect(settings, 303);

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/tableau-de-bord/google",
    maxAge: 600,
  });
  return Response.redirect(buildAuthUrl(request.nextUrl.origin, state), 303);
}
