import "server-only";
import { createClient as createServiceClient } from "@supabase/supabase-js";

// Connexion rapide par QR (migration 0020). Jeton : 32 octets aléatoires (même format que les invitations).
export const QUICK_LOGIN_MINUTES = 5;

export function serviceDb() {
  return createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
