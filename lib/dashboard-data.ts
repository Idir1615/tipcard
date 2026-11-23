import { getSession } from "@/lib/session";
import { computeStats, querySince, type ScanRow } from "@/lib/stats";
import type { CardData } from "@/components/CardTile";

export type Store = { id: string; name: string; google_review_url: string | null; google_place_id: string | null; address: string | null };
export type Domain = { id: string; domain: string; status: "pending" | "approved" | "rejected"; requested_at: string };

// Boutiques, cartes et statistiques des 30 derniers jours (avec la période précédente pour l'évolution).
// La RLS limite tout à l'entreprise de l'utilisateur connecté.
export async function getDashboardData(now: Date) {
  const { supabase } = await getSession();
  const [{ data: stores }, { data: cards }, { data: rows }, { data: domains }] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url, google_place_id, address").order("created_at"),
    supabase.from("cards").select("id, code, name, status, store_id, created_at, activated_at, destination_type, destination_url").order("created_at"),
    supabase.rpc("scan_stats", { p_since: querySince("30", now) }),
    supabase.from("organization_domains").select("id, domain, status, requested_at").order("requested_at"),
  ]);

  const stats30 = computeStats((rows ?? []) as ScanRow[], "30", now);
  return {
    stores: (stores ?? []) as Store[],
    cards: (cards ?? []) as CardData[],
    domains: (domains ?? []) as Domain[],
    stats30,
    scans30ByCard: new Map(stats30.byCard.map((c) => [c.id, c.scans])),
  };
}
