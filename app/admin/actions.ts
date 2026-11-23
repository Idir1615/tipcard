"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { generateCardCodes } from "@/lib/card-codes";
import { UUID_PATTERN, readText } from "@/lib/validation";

export type AdminFormState = { error?: string; success?: string; batch?: string } | undefined;

// Crée un lot de cartes vierges. Le rôle admin est vérifié ici ET dans la fonction SQL (qui écrit le journal).
export async function createCardBatch(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const count = Number(readText(formData, "count"));
  const label = readText(formData, "batch_label");
  if (!Number.isInteger(count) || count < 1 || count > 500) return { error: "Nombre de cartes entre 1 et 500." };
  if (label.length < 1 || label.length > 60) return { error: "Donnez un nom au lot (ex. : Commande Marinade novembre)." };

  // Collision de code (extrêmement improbable) : la base refuse le doublon, on réessaie une fois.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await supabase.rpc("admin_create_cards", { p_codes: generateCardCodes(count), p_batch_label: label });
    if (!error) {
      revalidatePath("/admin", "layout");
      return { success: `${count} carte${count > 1 ? "s" : ""} créée${count > 1 ? "s" : ""} dans le lot « ${label} ».`, batch: label };
    }
    if (error.code !== "23505") break;
  }
  return { error: "Création impossible. Réessayez." };
}

export async function adminSetCardStatus(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const cardId = readText(formData, "card_id");
  const status = readText(formData, "status");
  if (!UUID_PATTERN.test(cardId) || (status !== "active" && status !== "disabled")) return { error: "Action impossible." };

  const { error } = await supabase.rpc("admin_set_card_status", { p_card_id: cardId, p_status: status });
  if (error) return { error: "La carte n'a pas pu être modifiée." };
  revalidatePath("/admin", "layout");
  return { success: status === "active" ? "Carte réactivée." : "Carte désactivée." };
}

export async function adminDetachCard(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const cardId = readText(formData, "card_id");
  if (!UUID_PATTERN.test(cardId)) return { error: "Action impossible." };

  const { error } = await supabase.rpc("admin_detach_card", { p_card_id: cardId });
  if (error) return { error: "La carte n'a pas pu être retirée." };
  revalidatePath("/admin", "layout");
  return { success: "Carte retirée de son entreprise." };
}
