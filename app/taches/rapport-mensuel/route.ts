import { timingSafeEqual } from "node:crypto";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { isEmailEnabled, sendEmail } from "@/lib/email";
import { buildReportEmail, reportMonths, summarize, type ReportScan } from "@/lib/monthly-report";

// Tâche planifiée (Vercel Cron, le 1er du mois, voir vercel.json) : bilan du mois écoulé par email.
// Protégée par CRON_SECRET (Vercel l'envoie dans l'en-tête Authorization). Sans secret : refusée.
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
  const months = reportMonths(new Date());
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://insidy-nfc.vercel.app";

  const [{ data: members }, { data: orgs }, { data: stores }, { data: cards }] = await Promise.all([
    db.from("organization_members").select("organization_id, user_id, role, store_id").eq("monthly_report", true).in("role", ["owner", "manager"]),
    db.from("organizations").select("id, name"),
    db.from("stores").select("id, name"),
    db.from("cards").select("id, name, status, organization_id, store_id"),
  ]);
  const orgName = new Map((orgs ?? []).map((o) => [o.id as string, o.name as string]));
  const storeName = new Map((stores ?? []).map((s) => [s.id as string, s.name as string]));
  const cardNames = new Map((cards ?? []).map((c) => [c.id as string, (c.name as string | null) ?? "Sans nom"]));

  // Scans des 2 derniers mois, lus par pages de 1 000 (limite de l'API).
  const scansByOrg = new Map<string, ReportScan[]>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("scan_events")
      .select("organization_id, card_id, store_id, source, redirected, created_at")
      .gte("created_at", months.previousStart.toISOString())
      .lt("created_at", months.end.toISOString())
      .order("id")
      .range(from, from + 999);
    if (error || !data?.length) break;
    data.forEach((s) => {
      const list = scansByOrg.get(s.organization_id) ?? [];
      list.push(s as ReportScan);
      scansByOrg.set(s.organization_id, list);
    });
    if (data.length < 1000) break;
  }

  let sent = 0;
  for (const member of members ?? []) {
    if (member.role === "manager" && !member.store_id) continue; // responsable sans boutique : rien à résumer
    const { data: userData } = await db.auth.admin.getUserById(member.user_id);
    const email = userData.user?.email;
    if (!email) continue;
    const orgScans = scansByOrg.get(member.organization_id) ?? [];
    const scans = member.role === "manager" ? orgScans.filter((s) => s.store_id === member.store_id) : orgScans;
    const activeCards = (cards ?? [])
      .filter((c) => c.status === "active" && c.organization_id === member.organization_id && (member.role !== "manager" || c.store_id === member.store_id))
      .map((c) => ({ id: c.id as string, name: (c.name as string | null) ?? "Sans nom" }));
    const data = summarize(scans, months, cardNames, activeCards);
    if (data.total === 0 && data.previousTotal === 0 && activeCards.length === 0) continue; // pas d'email vide
    const scopeName = member.role === "manager" ? (storeName.get(member.store_id!) ?? "Votre boutique") : (orgName.get(member.organization_id) ?? "Votre entreprise");
    if (await sendEmail(email, buildReportEmail({ scopeName, monthLabel: months.label, data, siteUrl }))) sent++;
  }
  return Response.json({ sent });
}
