import "server-only";
import { getSession } from "@/lib/session";

export const SESSION_TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MESSAGES = {
  disabled: "La recherche Google n'est pas encore activée. Ajoutez votre boutique à la main.",
  quota: "La recherche Google est momentanément indisponible (limite gratuite atteinte). Réessayez demain ou ajoutez votre boutique à la main.",
  unavailable: "La recherche Google ne répond pas. Réessayez dans un instant ou ajoutez votre boutique à la main.",
  not_found: "Établissement introuvable sur Google.",
} as const;

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

// Connexion obligatoire + réservation d'un appel dans le quota GRATUIT, AVANT tout appel à Google.
export async function authorizeGoogleCall(kind: "autocomplete" | "details"): Promise<Response | null> {
  const { supabase, user, organization } = await getSession();
  if (!user || !organization) return json({ error: "Non connecté." }, 401);

  const { data: allowed } = await supabase.rpc("consume_google_quota", { p_kind: kind });
  if (allowed !== true) return json({ error: MESSAGES.quota }, 429);
  return null;
}
