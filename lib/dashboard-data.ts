import { getSession } from "@/lib/session";
import { computeStats, querySince, type ScanRow } from "@/lib/stats";
import type { CardData } from "@/components/CardTile";
import type { Role } from "@/lib/roles";

const CARD_FIELDS = "id, code, name, status, store_id, created_at, activated_at, destination_type, destination_url";

export type Store = { id: string; name: string; google_review_url: string | null; google_place_id: string | null; address: string | null };
export type TeamMember = { user_id: string; email: string; role: Role; store_id?: string | null; joined_at: string };
export type Domain = { id: string; domain: string; status: "pending" | "approved" | "rejected"; requested_at: string };

// Boutiques, cartes et statistiques des 30 derniers jours (avec la période précédente pour l'évolution).
// La RLS limite tout à l'entreprise de l'utilisateur connecté.
export async function getDashboardData(now: Date) {
  const { supabase } = await getSession();
  const [{ data: stores }, { data: cards }, { data: rows }, { data: domains }] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url, google_place_id, address").order("created_at"),
    supabase.from("cards").select(`${CARD_FIELDS}, assigned_user_id, short_code, number`).order("created_at").order("id"),
    supabase.rpc("scan_stats", { p_since: querySince("30", now) }),
    supabase.from("organization_domains").select("id, domain, status, requested_at").order("requested_at"),
  ]);

  // Replis tant que les migrations 0019 (short_code) et 0017 (assigned_user_id) ne sont pas exécutées.
  let cardRows: unknown[] | null = cards;
  if (!cardRows) cardRows = (await supabase.from("cards").select(`${CARD_FIELDS}, assigned_user_id, short_code`).order("created_at").order("id")).data;
  if (!cardRows) cardRows = (await supabase.from("cards").select(`${CARD_FIELDS}, assigned_user_id`).order("created_at").order("id")).data;
  if (!cardRows) cardRows = (await supabase.from("cards").select(CARD_FIELDS).order("created_at").order("id")).data;

  // Équipe visible selon le rôle (admin : tous ; responsable : sa boutique ; collaborateur : lui-même).
  const { data: team } = await supabase.rpc("list_team_members");

  const stats30 = computeStats((rows ?? []) as ScanRow[], "30", now);
  // Dernier jour de scan de chaque carte (sur les 60 jours lus) : alerte « cartes inactives ».
  const lastScanDayByCard = new Map<string, string>();
  ((rows ?? []) as ScanRow[]).forEach((r) => {
    const day = String(r.day);
    if ((lastScanDayByCard.get(r.card_id) ?? "") < day) lastScanDayByCard.set(r.card_id, day);
  });
  return {
    stores: (stores ?? []) as Store[],
    cards: (cardRows ?? []) as CardData[],
    team: (team ?? []) as TeamMember[],
    domains: (domains ?? []) as Domain[],
    stats30,
    scans30ByCard: new Map(stats30.byCard.map((c) => [c.id, c.scans])),
    lastScanDayByCard,
  };
}
