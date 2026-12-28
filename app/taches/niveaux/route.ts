import { timingSafeEqual } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { isEmailEnabled, sendEmail } from "@/lib/email";
import { buildLevelEmail, levelCrossed, levelWindow } from "@/lib/level-email";

// Tâche planifiée (Vercel Cron, chaque matin, voir vercel.json) : email « nouveau niveau atteint » quand un palier
// de scans a été franchi hier. Même destinataires et même réglage que le bilan mensuel (Paramètres).
// La redirection des cartes n'est pas touchée : tout se passe ici, après coup.
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Non autorisé", { status: 401 });
  if (!isEmailEnabled()) return Response.json({ sent: 0, reason: "email disabled" });

  const db = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { previousStart, start } = levelWindow(new Date());
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://insidy-nfc.vercel.app";

  const [{ data: members }, { data: orgs }, { data: stores }] = await Promise.all([
    db.from("organization_members").select("organization_id, user_id, role, store_id").eq("monthly_report", true).in("role", ["owner", "manager"]),
    db.from("organizations").select("id, name"),
    db.from("stores").select("id, name"),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id as string, o.name as string]));
  const storeName = new Map((stores ?? []).map((s) => [s.id as string, s.name as string]));

  // Total de scans avant une date, pour une entreprise (admin) ou une boutique (responsable). Mis en cache par périmètre.
  const counts = new Map<string, Promise<number | null>>();
  const countBefore = (column: "organization_id" | "store_id", id: string, before: Date) => {
    const key = `${column}:${id}:${before.toISOString()}`;
    if (!counts.has(key)) {
      counts.set(
        key,
        Promise.resolve(
          db.from("scan_events").select("id", { count: "exact", head: true }).eq(column, id).lt("created_at", before.toISOString()),
        ).then(({ count, error }) => (error ? null : (count ?? 0))),
      );
    }
    return counts.get(key)!;
  };

  let sent = 0;
  for (const member of members ?? []) {
    if (member.role === "manager" && !member.store_id) continue;
    const [column, id] = member.role === "manager" ? (["store_id", member.store_id as string] as const) : (["organization_id", member.organization_id as string] as const);
    const [before, after] = await Promise.all([countBefore(column, id, previousStart), countBefore(column, id, start)]);
    if (before === null || after === null) continue; // base indisponible : on n'envoie rien plutôt qu'un faux niveau
    const info = levelCrossed(before, after);
    if (!info) continue;
    const { data: userData } = await db.auth.admin.getUserById(member.user_id);
    const email = userData.user?.email;
    if (!email) continue;
    const scopeName = member.role === "manager" ? (storeName.get(id) ?? "Votre boutique") : (orgName.get(id) ?? "Votre entreprise");
    if (await sendEmail(email, buildLevelEmail({ scopeName, info, siteUrl }))) sent++;
  }
  return Response.json({ sent });
}
