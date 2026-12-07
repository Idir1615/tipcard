"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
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
  // Lot pour un client : cartes déjà rattachées à son entreprise (migration 0019). Vide = stock vierge.
  const orgId = readText(formData, "organization_id");
  if (orgId && !UUID_PATTERN.test(orgId)) return { error: "Entreprise invalide." };

  // Collision de code (extrêmement improbable) : la base refuse le doublon, on réessaie une fois.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { error } = await supabase.rpc("admin_create_cards", { p_codes: generateCardCodes(count), p_batch_label: label, ...(orgId && { p_organization_id: orgId }) });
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

// ============================================================
// Comptes utilisateurs : bloquer / débloquer / supprimer (API d'administration Supabase, clé secrète).
// Garde-fous : jamais soi-même ni un autre super admin ; jamais le dernier admin d'une entreprise.
// Chaque action est écrite dans le journal admin.
// ============================================================

const BAN_FOREVER = "876000h"; // ~100 ans : Supabase n'a pas de blocage « illimité »

async function checkUserTarget(userId: string) {
  const { db, user } = await requireAdmin();
  if (!UUID_PATTERN.test(userId)) return { error: "Action impossible." } as const;
  if (userId === user.id) return { error: "Vous ne pouvez pas agir sur votre propre compte." } as const;
  const { data: isTargetAdmin } = await db.from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (isTargetAdmin) return { error: "Impossible : ce compte est super admin." } as const;
  return { db, admin: user } as const;
}

async function logUserAction(db: Awaited<ReturnType<typeof requireAdmin>>["db"], adminId: string, action: string, userId: string, email: string | undefined) {
  await db.from("admin_audit_log").insert({ admin_id: adminId, action, target: userId, details: { email: email ?? null } });
}

export async function adminSetUserBlocked(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const userId = readText(formData, "user_id");
  const blocked = readText(formData, "blocked") === "true";
  const target = await checkUserTarget(userId);
  if ("error" in target) return { error: target.error };

  const { data, error } = await target.db.auth.admin.updateUserById(userId, { ban_duration: blocked ? BAN_FOREVER : "none" });
  if (error) return { error: "Modification impossible. Réessayez." };
  await logUserAction(target.db, target.admin.id, blocked ? "block_user" : "unblock_user", userId, data.user?.email);
  revalidatePath("/admin/utilisateurs");
  return { success: blocked ? "Compte bloqué : il ne peut plus se connecter." : "Compte débloqué." };
}

export async function adminDeleteUser(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const userId = readText(formData, "user_id");
  const target = await checkUserTarget(userId);
  if ("error" in target) return { error: target.error };
  const { db } = target;

  // Dernier admin d'une entreprise : on refuse, sinon l'entreprise n'a plus personne pour la gérer.
  const { data: member } = await db.from("organization_members").select("organization_id, role").eq("user_id", userId).maybeSingle();
  if (member?.role === "owner") {
    const { count } = await db
      .from("organization_members")
      .select("user_id", { count: "exact", head: true })
      .eq("organization_id", member.organization_id)
      .eq("role", "owner")
      .neq("user_id", userId);
    if (!count) return { error: "Impossible : c'est le dernier admin de son entreprise. Nommez d'abord un autre admin (page de l'entreprise)." };
  }

  const { data: found } = await db.auth.admin.getUserById(userId);
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) return { error: "Suppression impossible (compte lié à d'autres données). Bloquez-le plutôt." };
  await logUserAction(db, target.admin.id, "delete_user", userId, found.user?.email);
  revalidatePath("/admin", "layout");
  return { success: "Compte supprimé." };
}

// Supprimer une entreprise (admin Insidy). Pour éviter une erreur, il faut retaper son nom exact.
// - Les cartes physiques sont remises EN STOCK (vierges), réutilisables pour un autre client.
// - Boutiques, membres (rattachements), scans, sites, invitations : supprimés (cascade de la base).
// - Les COMPTES des membres restent (sans entreprise) : à bloquer ou supprimer à part si besoin.
export async function adminDeleteOrganization(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { db, user } = await requireAdmin();
  const orgId = readText(formData, "organization_id");
  const typedName = readText(formData, "confirm_name");
  if (!UUID_PATTERN.test(orgId)) return { error: "Action impossible." };

  const { data: org } = await db.from("organizations").select("id, name").eq("id", orgId).maybeSingle();
  if (!org) return { error: "Entreprise introuvable." };
  if (typedName !== org.name) return { error: "Le nom ne correspond pas. Retapez-le exactement pour confirmer." };

  if (!(await deleteOrganizationCore(db, user.id, org))) return { error: "Suppression impossible. Réessayez." };
  revalidatePath("/admin", "layout");
  redirect("/admin/entreprises");
}

// Cœur commun : cartes remises en stock, entreprise supprimée (cascade), journal. Renvoie false si échec.
async function deleteOrganizationCore(db: Awaited<ReturnType<typeof requireAdmin>>["db"], adminId: string, org: { id: string; name: string }) {
  // 1) Cartes remises en stock AVANT la suppression : la base interdit une carte active sans entreprise
  //    (sinon la suppression de l'entreprise échoue).
  const reset = { status: "pending", organization_id: null, store_id: null, name: null, activated_at: null, destination_type: "google_review", destination_url: null };
  let { data: cards, error: cardsError } = await db.from("cards").update({ ...reset, assigned_user_id: null }).eq("organization_id", org.id).select("id");
  // Base sans la migration 0017 (pas de colonne assigned_user_id) : même remise en stock sans cette colonne.
  if (cardsError) ({ data: cards, error: cardsError } = await db.from("cards").update(reset).eq("organization_id", org.id).select("id"));
  if (cardsError) {
    console.error("delete organization: remise en stock des cartes", cardsError.message);
    return false;
  }

  // 2) Entreprise supprimée (boutiques, membres, scans, sites, invitations : cascade).
  const { error } = await db.from("organizations").delete().eq("id", org.id);
  if (error) {
    console.error("delete organization:", error.message);
    return false;
  }

  await db.from("admin_audit_log").insert({ admin_id: adminId, action: "delete_organization", target: org.id, details: { name: org.name, cards_to_stock: cards?.length ?? 0 } });
  return true;
}

// Dernier admin d'une entreprise : supprimer le compte ET son entreprise en une fois.
// Refusé s'il reste d'autres membres (on ne supprime pas leur entreprise par ricochet).
export async function adminDeleteUserAndOrganization(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const userId = readText(formData, "user_id");
  const target = await checkUserTarget(userId);
  if ("error" in target) return { error: target.error };
  const { db } = target;

  const { data: member } = await db.from("organization_members").select("organization_id, role").eq("user_id", userId).maybeSingle();
  if (!member || member.role !== "owner") return { error: "Ce compte n'est admin d'aucune entreprise." };
  const { count: others } = await db
    .from("organization_members")
    .select("user_id", { count: "exact", head: true })
    .eq("organization_id", member.organization_id)
    .neq("user_id", userId);
  if (others) return { error: "D'autres membres sont dans cette entreprise : supprimez-la depuis sa page." };

  const { data: org } = await db.from("organizations").select("id, name").eq("id", member.organization_id).maybeSingle();
  if (!org || !(await deleteOrganizationCore(db, target.admin.id, org))) return { error: "Suppression de l'entreprise impossible. Réessayez." };

  const { data: found } = await db.auth.admin.getUserById(userId);
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) return { error: "Entreprise supprimée, mais le compte n'a pas pu l'être. Réessayez « Supprimer »." };
  await logUserAction(db, target.admin.id, "delete_user", userId, found.user?.email);
  revalidatePath("/admin", "layout");
  return { success: `Compte et entreprise « ${org.name} » supprimés.` };
}

// Supprimer une carte (admin Insidy) : la carte disparaît avec ses scans. Son lien ne mène plus nulle part
// (page « carte indisponible ») : à réserver aux cartes perdues, cassées, ou créées par erreur.
export async function adminDeleteCard(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { db, user } = await requireAdmin();
  const cardId = readText(formData, "card_id");
  if (!UUID_PATTERN.test(cardId)) return { error: "Action impossible." };

  const { data: card, error } = await db.from("cards").delete().eq("id", cardId).select("code, organization_id, name").maybeSingle();
  if (error || !card) return { error: "Suppression impossible. Réessayez." };
  await db.from("admin_audit_log").insert({ admin_id: user.id, action: "delete_card", target: cardId, details: { code: card.code, organization_id: card.organization_id, name: card.name } });
  revalidatePath("/admin", "layout");
  return { success: "Carte supprimée." };
}

// Changer le numéro d'une carte (1 à 9999), migration 0021. Vérifié et journalisé par la base.
export async function adminSetCardNumber(_state: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const cardId = readText(formData, "card_id");
  const number = Number(readText(formData, "number"));
  if (!UUID_PATTERN.test(cardId) || !Number.isInteger(number) || number < 1 || number > 9999) return { error: "Numéro entre 1 et 9999." };

  const { error } = await supabase.rpc("admin_set_card_number", { p_card_id: cardId, p_number: number });
  if (error) return { error: error.message.includes("function") ? "Lancez d'abord la migration 0021 dans Supabase." : "Modification impossible." };
  revalidatePath("/admin", "layout");
  return { success: `Numéro ${number}.` };
}
