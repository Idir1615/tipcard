import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { getSession } from "@/lib/session";

// Accès à l'espace admin. À appeler EN PREMIER dans chaque page et action /admin.
// - Vérifie le rôle dans la base (is_platform_admin, avec la session de l'utilisateur).
// - Pas admin (ou pas connecté) : page 404, on ne révèle pas que /admin existe.
// - Renvoie `db`, un client avec la clé secrète pour LIRE toute la plateforme.
//   Les ÉCRITURES passent par les fonctions admin_* avec `supabase` (session) : rôle revérifié + journal.
export const requireAdmin = cache(async () => {
  const { supabase, user } = await getSession();
  if (!user) notFound();

  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (isAdmin !== true) notFound();

  const db = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { supabase, db, user };
});
