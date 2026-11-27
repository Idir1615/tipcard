import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Réglages PRIVÉS (table private_settings, lisible uniquement avec la clé secrète, côté serveur).
// Mis en cache côté serveur, invalidé par updateTag("site-settings") quand l'admin les modifie.
async function getPrivateSetting(key: string): Promise<string | null> {
  "use cache";
  cacheTag("site-settings");
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await db.from("private_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as string | undefined) ?? null;
}

// Inscription réservée aux testeurs (pilote) si un code est défini dans l'admin.
export async function isSignupCodeRequired(): Promise<boolean> {
  return Boolean(await getPrivateSetting("signup_code"));
}

// Comparaison à temps constant (ne laisse pas deviner le code caractère par caractère).
export async function isValidSignupCode(input: string): Promise<boolean> {
  const code = await getPrivateSetting("signup_code");
  if (!code) return true;
  const a = Buffer.from(input.trim());
  const b = Buffer.from(code);
  return a.length === b.length && timingSafeEqual(a, b);
}
