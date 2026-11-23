import type { NextRequest } from "next/server";
import { fetchPlaceDetails, isGooglePlacesEnabled } from "@/lib/google-places";
import { MESSAGES, SESSION_TOKEN_PATTERN, authorizeGoogleCall, json } from "@/lib/google-route";
import { PLACE_ID_PATTERN } from "@/lib/validation";

// Fiche Google d'un établissement : nom, adresse, note, avis (5 max), site, téléphone, horaires.
// Rien n'est stocké (règles Google) : la fiche est rechargée à chaque consultation, dans la limite du quota gratuit.
export async function GET(request: NextRequest) {
  if (!isGooglePlacesEnabled()) return json({ error: MESSAGES.disabled }, 503);

  const placeId = request.nextUrl.searchParams.get("placeId") ?? "";
  const session = request.nextUrl.searchParams.get("session");
  if (!PLACE_ID_PATTERN.test(placeId) || (session !== null && !SESSION_TOKEN_PATTERN.test(session))) {
    return json({ error: MESSAGES.not_found }, 400);
  }

  const refused = await authorizeGoogleCall("details");
  if (refused) return refused;

  const result = await fetchPlaceDetails(placeId, session ?? undefined);
  if (!result.ok) return json({ error: MESSAGES[result.error] }, result.error === "not_found" ? 404 : 502);
  return json({ place: result.data });
}
