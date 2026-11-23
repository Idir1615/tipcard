import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Utilisateur connecté et son entreprise, lus UNE fois par requête (partagés entre la mise en page et la page).
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, organization: null };

  // La RLS ne renvoie que l'entreprise dont l'utilisateur est membre.
  const { data: organization } = await supabase.from("organizations").select("id, name").maybeSingle();
  return { supabase, user, organization: organization as { id: string; name: string } | null };
});
