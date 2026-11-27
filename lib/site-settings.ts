import { cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Paramètres du site modifiables depuis /admin/parametres (table site_settings, lisible publiquement).
// Mis en cache : le site public ne lit pas la base à chaque visite. Invalidé par updateTag("site-settings").
export type SiteSettings = { contactEmail: string | null; homepageBanner: string | null; betaMode: boolean };

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag("site-settings");

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await supabase.from("site_settings").select("key, value");
  const map = new Map((data ?? []).map((row) => [row.key as string, row.value as unknown]));
  const text = (key: string) => (typeof map.get(key) === "string" && (map.get(key) as string).trim() ? (map.get(key) as string) : null);

  return {
    // Repli sur la variable d'environnement tant que rien n'est réglé dans l'admin.
    contactEmail: text("contact_email") ?? process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null,
    homepageBanner: text("homepage_banner"),
    // Mode bêta : bandeau et bouton « Donner mon avis » dans l'espace commerçant.
    betaMode: map.get("beta_mode") === "on",
  };
}
