"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { generateCardCodes } from "@/lib/card-codes";
import { findUserByEmail } from "@/lib/admin-users";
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

const ADMIN_ERRORS: Record<string, string> = {
  "already member": "Cet utilisateur appartient déjà à une entreprise.",
  "last owner": "L'entreprise doit garder au moins un propriétaire.",
  "member not found": "Ce membre n'existe plus.",
  "organization not found": "Entreprise introuvable.",
};
const adminError = (message: string, fallback: string) => ({ error: Object.entries(ADMIN_ERRORS).find(([k]) => message.includes(k))?.[1] ?? fallback });

export async function adminRenameOrganization(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const orgId = readText(formData, "organization_id");
  const name = readText(formData, "name");
  if (!UUID_PATTERN.test(orgId) || name.length < 1 || name.length > 120) return { error: "Nom entre 1 et 120 caractères." };

  const { error } = await supabase.rpc("admin_rename_organization", { p_org: orgId, p_name: name });
  if (error) return adminError(error.message, "Modification impossible.");
  revalidatePath("/admin", "layout");
  return { success: "Entreprise renommée." };
}

export async function adminAddMember(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase, db } = await requireAdmin();
  const orgId = readText(formData, "organization_id");
  const email = readText(formData, "email");
  const role = readText(formData, "role");
  if (!UUID_PATTERN.test(orgId) || !["owner", "manager", "collaborator"].includes(role)) return { error: "Action impossible." };

  const user = await findUserByEmail(db, email);
  if (!user) return { error: "Aucun compte avec cet email. La personne doit d'abord s'inscrire sur /inscription." };

  const { error } = await supabase.rpc("admin_add_member", { p_org: orgId, p_user: user.id, p_role: role });
  if (error) return adminError(error.message, "Ajout impossible.");
  revalidatePath("/admin", "layout");
  return { success: `${user.email} ajouté(e). Son admin d'organisation peut lui attribuer une boutique (Paramètres → Équipe).` };
}

export async function adminSetMemberRole(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const orgId = readText(formData, "organization_id");
  const userId = readText(formData, "user_id");
  const role = readText(formData, "role");
  if (!UUID_PATTERN.test(orgId) || !UUID_PATTERN.test(userId) || (role !== "owner" && role !== "manager")) return { error: "Action impossible." };

  const { error } = await supabase.rpc("admin_set_member_role", { p_org: orgId, p_user: userId, p_role: role });
  if (error) return adminError(error.message, "Modification impossible.");
  revalidatePath("/admin", "layout");
  return { success: "Rôle modifié." };
}

export async function adminRemoveMember(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const orgId = readText(formData, "organization_id");
  const userId = readText(formData, "user_id");
  if (!UUID_PATTERN.test(orgId) || !UUID_PATTERN.test(userId)) return { error: "Action impossible." };

  const { error } = await supabase.rpc("admin_remove_member", { p_org: orgId, p_user: userId });
  if (error) return adminError(error.message, "Retrait impossible.");
  revalidatePath("/admin", "layout");
  return { success: "Membre retiré de l'entreprise." };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function adminSaveSettings(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const contactEmail = readText(formData, "contact_email").toLowerCase();
  const banner = readText(formData, "homepage_banner");
  if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) return { error: "Email de contact invalide." };
  if (banner.length > 200) return { error: "Le bandeau fait 200 caractères maximum." };

  for (const [key, value] of [["contact_email", contactEmail], ["homepage_banner", banner]] as const) {
    const { error } = await supabase.rpc("admin_set_setting", { p_key: key, p_value: value });
    if (error) return { error: "Enregistrement impossible." };
  }
  // Pilote : mode bêta (public) et code d'accès à l'inscription (privé, jamais lisible depuis le navigateur).
  const betaMode = formData.get("beta_mode") === "on" ? "on" : "";
  const { error: betaError } = await supabase.rpc("admin_set_setting", { p_key: "beta_mode", p_value: betaMode });
  if (betaError) return { error: "Enregistrement impossible." };
  const signupCode = readText(formData, "signup_code");
  const removeCode = formData.get("remove_signup_code") === "on";
  if (signupCode && (signupCode.length < 6 || signupCode.length > 64)) return { error: "Le code d'accès fait entre 6 et 64 caractères." };
  if (signupCode || removeCode) {
    const { error: codeError } = await supabase.rpc("admin_set_private_setting", { p_key: "signup_code", p_value: removeCode ? "" : signupCode });
    if (codeError) return { error: "Enregistrement du code impossible (migration 0016 exécutée ?)." };
  }
  // Le site public relit les paramètres immédiatement.
  updateTag("site-settings");
  revalidatePath("/admin", "layout");
  return { success: "Paramètres enregistrés. Ils sont visibles sur le site." };
}

export async function adminReviewDomain(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const domainId = readText(formData, "domain_id");
  const status = readText(formData, "status");
  if (!UUID_PATTERN.test(domainId) || (status !== "approved" && status !== "rejected")) return { error: "Action impossible." };

  const { error } = await supabase.rpc("admin_review_domain", { p_domain_id: domainId, p_status: status });
  if (error) return { error: "Action impossible." };
  revalidatePath("/admin", "layout");
  revalidatePath("/tableau-de-bord", "layout");
  return { success: status === "approved" ? "Domaine validé." : "Domaine refusé : les cartes qui y pointaient n'y redirigent plus." };
}
