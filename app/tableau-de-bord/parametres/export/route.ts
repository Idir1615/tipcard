import { getSession } from "@/lib/session";
import { download } from "@/lib/qr";

// RGPD : export de toutes les données de l'entreprise du commerçant connecté, au format JSON.
// La RLS garantit qu'il ne reçoit que SES données.
export async function GET() {
  const { supabase, user, organization } = await getSession();
  if (!user) return new Response("Non connecté", { status: 401 });

  const since = new Date(Date.now() - 400 * 86_400_000).toISOString(); // au-delà de 13 mois, les scans sont supprimés
  const [stores, cards, scans] = await Promise.all([
    supabase.from("stores").select("id, name, google_review_url, created_at"),
    supabase.from("cards").select("id, code, name, status, store_id, created_at, activated_at"),
    supabase.rpc("scan_stats", { p_since: since }),
  ]);

  const data = {
    exported_at: new Date().toISOString(),
    account: { email: user.email, created_at: user.created_at },
    organization,
    stores: stores.data ?? [],
    cards: cards.data ?? [],
    // Scans regroupés par jour, carte, source et appareil (aucune donnée personnelle des clients n'est enregistrée).
    daily_scans: scans.data ?? [],
  };
  return new Response(JSON.stringify(data, null, 2), { headers: download("application/json; charset=utf-8", "mes-donnees-insidy-nfc.json") });
}
