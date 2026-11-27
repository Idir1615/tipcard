// Tests de sécurité sur la VRAIE base Supabase, avec la clé publique (= un visiteur non connecté).
// Ils ne modifient rien. Ignorés si .env.local est absent (ex. : machine sans accès à la base).
import { describe, expect, it } from "vitest";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Pas de .env.local : les tests de ce fichier sont ignorés.
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const headers = { apikey: key ?? "", "Content-Type": "application/json" };

const rest = (path: string, init?: RequestInit) => fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...headers, ...init?.headers } });
const rpc = (name: string, body: object) => rest(`rpc/${name}`, { method: "POST", body: JSON.stringify(body) });

describe.skipIf(!url || !key)("sécurité de la base (visiteur non connecté)", () => {
  it.each(["organizations", "organization_members", "stores", "cards", "scan_events", "platform_admins", "admin_audit_log", "organization_domains", "google_api_usage_monthly", "google_api_usage_daily", "invitations", "private_settings", "feedback"])("ne peut rien lire dans %s", async (table) => {
    const response = await rest(`${table}?select=*&limit=1`);
    expect(await response.json()).toEqual([]);
  });

  it("ne peut pas créer de boutique", async () => {
    const response = await rest("stores", { method: "POST", body: JSON.stringify({ name: "pirate", organization_id: "00000000-0000-0000-0000-000000000000" }) });
    expect(response.ok).toBe(false);
  });

  it("ne peut pas envoyer de retour sans être connecté (anti-spam)", async () => {
    const response = await rest("feedback", { method: "POST", body: JSON.stringify({ message: "spam spam spam" }) });
    expect(response.ok).toBe(false);
  });

  it("ne peut pas écrire de faux scans directement", async () => {
    const response = await rest("scan_events", { method: "POST", body: JSON.stringify({ source: "nfc" }) });
    expect(response.ok).toBe(false);
  });

  it.each([
    ["activate_card", { p_code: "QXopA58jdZ", p_store_id: "00000000-0000-0000-0000-000000000000", p_name: "x" }],
    ["create_organization", { p_name: "pirate" }],
    ["detach_card", { p_card_id: "00000000-0000-0000-0000-000000000000" }],
    ["scan_stats", { p_since: "2026-01-01T00:00:00Z" }],
    ["purge_old_scans", {}],
    ["delete_my_account_data", {}],
    ["assign_card", { p_card_id: "00000000-0000-0000-0000-000000000000", p_user_id: "00000000-0000-0000-0000-000000000000" }],
    ["set_member_role", { p_user_id: "00000000-0000-0000-0000-000000000000", p_role: "owner", p_store_id: null }],
    ["admin_set_private_setting", { p_key: "signup_code", p_value: "pirate" }],
    ["create_invitation", { p_email: "pirate@evil.com", p_role: "owner", p_token_hash: "0000000000000000000000000000000000000000000000000000000000000000" }],
    ["revoke_invitation", { p_invitation_id: "00000000-0000-0000-0000-000000000000" }],
    ["accept_invitation", { p_token_hash: "0000000000000000000000000000000000000000000000000000000000000000" }],
    ["list_team_members", {}],
    ["remove_team_member", { p_user_id: "00000000-0000-0000-0000-000000000000" }],
    ["consume_google_quota", { p_kind: "details" }],
    ["request_domain", { p_domain: "evil.com" }],
    ["set_card_destination", { p_card_id: "00000000-0000-0000-0000-000000000000", p_type: "website", p_url: "https://evil.com/" }],
    ["admin_review_domain", { p_domain_id: "00000000-0000-0000-0000-000000000000", p_status: "approved" }],
    ["admin_rename_organization", { p_org: "00000000-0000-0000-0000-000000000000", p_name: "pirate" }],
    ["admin_add_member", { p_org: "00000000-0000-0000-0000-000000000000", p_user: "00000000-0000-0000-0000-000000000000", p_role: "owner" }],
    ["admin_set_member_role", { p_org: "00000000-0000-0000-0000-000000000000", p_user: "00000000-0000-0000-0000-000000000000", p_role: "owner" }],
    ["admin_remove_member", { p_org: "00000000-0000-0000-0000-000000000000", p_user: "00000000-0000-0000-0000-000000000000" }],
    ["admin_create_cards", { p_codes: ["ZZZZZZZZZZ"], p_batch_label: "pirate" }],
    ["admin_set_card_status", { p_card_id: "00000000-0000-0000-0000-000000000000", p_status: "disabled" }],
    ["admin_detach_card", { p_card_id: "00000000-0000-0000-0000-000000000000" }],
    ["admin_set_setting", { p_key: "contact_email", p_value: "pirate@evil.com" }],
  ])("ne peut pas appeler %s", async (name, body) => {
    const response = await rpc(name, body);
    expect(response.ok).toBe(false);
  });

  it("aperçu d'invitation avec un faux jeton : aucune information", async () => {
    const response = await rpc("get_invitation_preview", { p_token_hash: "0000000000000000000000000000000000000000000000000000000000000000" });
    expect(await response.json()).toEqual([]);
  });

  it("record_scan sur un code inconnu renvoie null (rien n'est enregistré)", async () => {
    const response = await rpc("record_scan", { p_code: "ZZZZZZZZZZ", p_source: "nfc", p_device_type: "other" });
    expect(response.ok).toBe(true);
    expect(await response.json()).toBeNull();
  });
});
