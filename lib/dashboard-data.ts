import { getSession } from "@/lib/session";
import { computeStats, querySince, type ScanRow } from "@/lib/stats";
import type { CardData } from "@/components/CardTile";

export type Store = { id: string; name: string; google_review_url: string | null };

// Boutiques, cartes et statistiques des 30 derniers jours (avec la période précédente pour l'évolution).
// La RLS limite tout à l'entreprise de l'utilisateur connecté.
export async function getDashboardData(now: Date) {
  const { supabase } = await getSession();
  const [{ data: stores }, { data: cards }, { data: rows }] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url").order("created_at"),
    supabase.from("cards").select("id, code, name, status, store_id, created_at, activated_at").order("created_at"),
    supabase.rpc("scan_stats", { p_since: querySince("30", now) }),
  ]);

  const stats30 = computeStats((rows ?? []) as ScanRow[], "30", now);
  return {
    stores: (stores ?? []) as Store[],
    cards: (cards ?? []) as CardData[],
    stats30,
    scans30ByCard: new Map(stats30.byCard.map((c) => [c.id, c.scans])),
  };
}
