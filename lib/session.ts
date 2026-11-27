import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/roles";

// Utilisateur connecté et son entreprise, lus UNE fois par requête (partagés entre la mise en page et la page).
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, organization: null, membership: null };

  // La RLS ne renvoie que l'entreprise dont l'utilisateur est membre.
  const [{ data: organization }, firstTry] = await Promise.all([
    supabase.from("organizations").select("id, name").maybeSingle(),
    supabase.from("organization_members").select("role, store_id").eq("user_id", user.id).maybeSingle(),
  ]);
  // Repli tant que la migration 0017 (colonne store_id) n'est pas exécutée : rôle seul, sans boutique.
  let membership = firstTry.data;
  if (firstTry.error) {
    const { data } = await supabase.from("organization_members").select("role").eq("user_id", user.id).maybeSingle();
    membership = data ? { ...data, store_id: null } : null;
  }
  return {
    supabase,
    user,
    organization: organization as { id: string; name: string } | null,
    // Rôle dans l'entreprise (admin, responsable, collaborateur) et boutique pour les deux derniers.
    membership: membership as { role: Role; store_id: string | null } | null,
  };
});
