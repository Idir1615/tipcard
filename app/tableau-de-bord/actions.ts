"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type OrganizationState = { error?: string } | undefined;

// Premier passage : le commerçant donne le nom de son entreprise.
export async function createOrganization(_state: OrganizationState, formData: FormData): Promise<OrganizationState> {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { p_name: name });
  if (error) return { error: "Impossible de créer l'entreprise. Réessaie." };

  revalidatePath("/tableau-de-bord");
}
