import "server-only";
import { cacheLife } from "next/cache";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { listReviews } from "@/lib/google-business";

// Résultats du client pilote CM Café sur la page d'accueil, mis à jour automatiquement (publiés avec l'accord du gérant).
// - Avis et note : lus en direct chez Google (API Business Profile, gratuite), gardés en cache quelques heures.
// - Scans : comptés dans la base.
// Si Google ou la base ne répondent pas : derniers chiffres relevés à la main (FALLBACK). Rien n'est inventé.

const PILOT = {
  organizationId: "7b60cbed-f197-4b0d-b53f-476855ae70a1", // CM CAFE (identifiant, pas un secret)
  cardsPlacedOn: "2026-12-07", // pose des cartes
  reviewsBefore: 84, // avis sur la fiche avant les cartes (relevé le 07/12)
  firstDays: { days: 3, reviews: 26 }, // relevé du 10/12 : 84 → 110
};
const FALLBACK = { reviews: 123, rating: 4.6, scans: 60, toGoogle: 60, asOf: "2026-12-28" };

export type PilotResults = {
  reviewsBefore: number;
  reviews: number;
  newReviews: number;
  rating: number;
  scans: number;
  googleShare: number; // % des scans redirigés vers la page d'avis Google
  firstDays: { days: number; reviews: number };
  period: string; // « en 3 semaines »
  from: string; // « 7 décembre 2026 »
  to: string; // « 28 décembre 2026 »
};

const DAY = 24 * 60 * 60 * 1000;
const frDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

// « en 5 jours », « en 3 semaines », « en 2 mois ».
export function periodLabel(start: Date, end: Date): string {
  const days = Math.max(1, Math.floor((end.getTime() - start.getTime()) / DAY));
  if (days < 14) return `en ${days} jour${days > 1 ? "s" : ""}`;
  if (days < 60) return `en ${Math.floor(days / 7)} semaines`;
  return `en ${Math.floor(days / 30)} mois`;
}

export function buildPilotResults(live: { reviews: number; rating: number; scans: number; toGoogle: number }, asOf: Date): PilotResults {
  const start = new Date(`${PILOT.cardsPlacedOn}T12:00:00Z`);
  return {
    reviewsBefore: PILOT.reviewsBefore,
    reviews: live.reviews,
    newReviews: Math.max(0, live.reviews - PILOT.reviewsBefore),
    rating: live.rating,
    scans: live.scans,
    googleShare: live.scans ? Math.round((live.toGoogle / live.scans) * 100) : 0,
    firstDays: PILOT.firstDays,
    period: periodLabel(start, asOf),
    from: frDate(start),
    to: frDate(asOf),
  };
}

export async function getPilotResults(): Promise<PilotResults> {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  const fallback = buildPilotResults(FALLBACK, new Date(`${FALLBACK.asOf}T12:00:00Z`));
  try {
    const db = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const scans = () => db.from("scan_events").select("id", { count: "exact", head: true }).eq("organization_id", PILOT.organizationId);
    const [{ count, error }, toGoogle, { data: store }] = await Promise.all([
      scans(),
      // Redirections vers l'avis Google (anciens scans sans type : avis Google, comme dans les statistiques).
      scans().eq("redirected", true).or("destination_type.eq.google_review,destination_type.is.null"),
      db.from("stores").select("google_location_name").eq("organization_id", PILOT.organizationId).not("google_location_name", "is", null).limit(1).maybeSingle(),
    ]);
    const location = store?.google_location_name as string | undefined;
    const page = location ? await listReviews(PILOT.organizationId, location) : "unavailable";
    if (error || count === null || toGoogle.error || toGoogle.count === null || typeof page === "string" || page.average === null || page.total < PILOT.reviewsBefore) return fallback;
    return buildPilotResults({ reviews: page.total, rating: page.average, scans: count, toGoogle: toGoogle.count }, now);
  } catch {
    return fallback;
  }
}
