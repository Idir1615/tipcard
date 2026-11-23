import type { NextRequest } from "next/server";
import { fetchSuggestions, isGooglePlacesEnabled } from "@/lib/google-places";
import { MESSAGES, SESSION_TOKEN_PATTERN, authorizeGoogleCall, json } from "@/lib/google-route";

// Suggestions Google pendant que le commerçant tape le nom ou l'adresse de son établissement.
export async function GET(request: NextRequest) {
  if (!isGooglePlacesEnabled()) return json({ error: MESSAGES.disabled }, 503);

  const input = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const session = request.nextUrl.searchParams.get("session") ?? "";
  if (input.length < 3 || input.length > 100 || !SESSION_TOKEN_PATTERN.test(session)) return json({ suggestions: [] });

  const refused = await authorizeGoogleCall("autocomplete");
  if (refused) return refused;

  const result = await fetchSuggestions(input, session);
  return result.ok ? json({ suggestions: result.data }) : json({ error: MESSAGES[result.error] }, 502);
}
