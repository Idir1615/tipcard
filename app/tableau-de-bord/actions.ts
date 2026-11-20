"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CARD_CODE_PATTERN, GOOGLE_REVIEW_URL_PATTERN, UUID_PATTERN, cleanGoogleUrl, readText } from "@/lib/validation";

export type FormState = { error?: string; success?: string } | undefined;

// Premier passage : le commerçant donne le nom de son entreprise.
export async function createOrganization(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { p_name: name });
  if (error) return { error: "Impossible de créer l'entreprise. Réessaie." };

  revalidatePath("/tableau-de-bord");
}

export async function createStore(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  const googleReviewUrl = cleanGoogleUrl(readText(formData, "google_review_url"));
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };
  if (!GOOGLE_REVIEW_URL_PATTERN.test(googleReviewUrl)) {
    return { error: "Le lien doit être une adresse Google en https:// (page « Écrire un avis »)." };
  }

  const supabase = await createClient();
  // L'organisation est lue via la RLS : impossible de créer une boutique chez quelqu'un d'autre.
  const { data: organization } = await supabase.from("organizations").select("id").maybeSingle();
  if (!organization) return { error: "Entreprise introuvable." };

  const { error } = await supabase
    .from("stores")
    .insert({ organization_id: organization.id, name, google_review_url: googleReviewUrl });
  if (error) return { error: "Impossible d'ajouter la boutique. Réessaie." };

  revalidatePath("/tableau-de-bord");
  return { success: "Boutique ajoutée." };
}

export async function activateCard(_state: FormState, formData: FormData): Promise<FormState> {
  const code = readText(formData, "code");
  const storeId = readText(formData, "store_id");
  const name = readText(formData, "name");
  if (!CARD_CODE_PATTERN.test(code)) return { error: "Le code fait 10 caractères (lettres et chiffres)." };
  if (!UUID_PATTERN.test(storeId)) return { error: "Choisis une boutique." };
  if (name.length < 1 || name.length > 60) return { error: "Donne un nom à la carte (ex. : Comptoir)." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("activate_card", { p_code: code, p_store_id: storeId, p_name: name });
  // Même message que la carte existe ou non : on ne révèle pas les codes valides.
  if (error) return { error: "Code inconnu ou carte déjà activée." };

  revalidatePath("/tableau-de-bord");
  return { success: `Carte « ${name} » activée.` };
}

export async function setCardStatus(formData: FormData) {
  const cardId = readText(formData, "card_id");
  const status = readText(formData, "status");
  if (!UUID_PATTERN.test(cardId) || (status !== "active" && status !== "disabled")) return;

  const supabase = await createClient();
  await supabase.from("cards").update({ status }).eq("id", cardId);
  revalidatePath("/tableau-de-bord");
}
