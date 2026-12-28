"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { generateInvitationToken, hashInvitationToken } from "@/lib/invitations";
import { isRole } from "@/lib/roles";
import {
  CARD_CODE_PATTERN,
  PLACE_ID_PATTERN,
  buildGoogleReviewUrl,
  UUID_PATTERN,
  cleanGoogleUrl,
  isBlockedDomain,
  isGoogleReviewUrl,
  normalizeDomain,
  normalizeWebsiteUrl,
  readText,
} from "@/lib/validation";
import { SHORT_CODE_PATTERN, normalizeShortCode } from "@/lib/short-code";
import { QUICK_LOGIN_MINUTES, serviceDb } from "@/lib/quick-login";
import { decryptToken, revokeToken } from "@/lib/google-oauth";
import { GOOGLE_ERROR_MESSAGES, LOCATION_NAME_PATTERN, REVIEW_NAME_PATTERN, deleteReply, listLocations, replyToReview, reviewsCacheTag } from "@/lib/google-business";
import QRCode from "qrcode";

const GOOGLE_URL_ERROR =
  "Ce lien n'est pas un lien d'avis Google. Utilisez le lien « Écrire un avis » de votre fiche (search.google.com/local/writereview…, g.page/r/…/review ou maps.app.goo.gl/…).";

export type FormState = { error?: string; success?: string; link?: string } | undefined;

// Premier passage : le commerçant donne le nom de son entreprise.
export async function createOrganization(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { p_name: name });
  if (error) return { error: "Impossible de créer l'entreprise. Réessaie." };

  revalidatePath("/tableau-de-bord", "layout");
}

// Adresse facultative saisie par le commerçant (sert à la carte Google Maps). Vide = null.
function readAddress(formData: FormData): string | null | false {
  const address = readText(formData, "address");
  if (!address) return null;
  return address.length <= 300 ? address : false;
}

export async function createStore(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  const address = readAddress(formData);
  if (address === false) return { error: "L'adresse fait 300 caractères maximum." };
  const googleReviewUrl = cleanGoogleUrl(readText(formData, "google_review_url"));
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };
  if (!isGoogleReviewUrl(googleReviewUrl)) {
    return { error: GOOGLE_URL_ERROR };
  }

  const supabase = await createClient();
  // L'organisation est lue via la RLS : impossible de créer une boutique chez quelqu'un d'autre.
  const { data: organization } = await supabase.from("organizations").select("id").maybeSingle();
  if (!organization) return { error: "Entreprise introuvable." };

  const { error } = await supabase
    .from("stores")
    .insert({ organization_id: organization.id, name, address, google_review_url: googleReviewUrl });
  if (error) return { error: "Impossible d'ajouter la boutique. Réessaie." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Boutique ajoutée." };
}

export async function activateCard(_state: FormState, formData: FormData): Promise<FormState> {
  const code = readText(formData, "code");
  const storeId = readText(formData, "store_id");
  const name = readText(formData, "name");
  // Code long (lien de la puce) ou code court imprimé sur la carte (« K7M-4PX »).
  if (!CARD_CODE_PATTERN.test(code) && !SHORT_CODE_PATTERN.test(normalizeShortCode(code))) {
    return { error: "Code invalide : tapez les 6 caractères imprimés sur la carte (ex. K7M-4PX)." };
  }
  if (!UUID_PATTERN.test(storeId)) return { error: "Choisis une boutique." };
  if (name.length < 1 || name.length > 60) return { error: "Donne un nom à la carte (ex. : Comptoir)." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("activate_card", { p_code: code, p_store_id: storeId, p_name: name });
  if (error?.message.includes("too many attempts")) return { error: "Trop d'essais ratés. Réessayez dans une heure." };
  // Même message que la carte existe ou non : on ne révèle pas les codes valides.
  if (error || !data) return { error: "Code inconnu ou carte déjà reliée." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: `Carte « ${name} » reliée à votre boutique.` };
}

export async function setCardStatus(_state: FormState, formData: FormData): Promise<FormState> {
  const cardId = readText(formData, "card_id");
  const status = readText(formData, "status");
  if (!UUID_PATTERN.test(cardId) || (status !== "active" && status !== "disabled")) return { error: "Action impossible." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("cards").update({ status }).eq("id", cardId).select("id");
  if (error || !data?.length) return { error: "La carte n'a pas pu être modifiée. Vérifiez votre connexion et réessayez." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: status === "active" ? "Carte réactivée." : "Carte désactivée." };
}

export async function updateStore(_state: FormState, formData: FormData): Promise<FormState> {
  const storeId = readText(formData, "store_id");
  const name = readText(formData, "name");
  const address = readAddress(formData);
  if (address === false) return { error: "L'adresse fait 300 caractères maximum." };
  const googleReviewUrl = cleanGoogleUrl(readText(formData, "google_review_url"));
  if (!UUID_PATTERN.test(storeId)) return { error: "Boutique introuvable." };
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };
  if (!isGoogleReviewUrl(googleReviewUrl)) {
    return { error: GOOGLE_URL_ERROR };
  }

  const supabase = await createClient();
  // La RLS limite la mise à jour aux boutiques de l'organisation de l'utilisateur.
  const { data, error } = await supabase
    .from("stores")
    .update({ name, address, google_review_url: googleReviewUrl })
    .eq("id", storeId)
    .select("id");
  if (error || !data?.length) return { error: "Impossible de modifier la boutique. Réessaie." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Boutique modifiée. Les cartes redirigent déjà vers le nouveau lien." };
}

export async function renameCard(_state: FormState, formData: FormData): Promise<FormState> {
  const cardId = readText(formData, "card_id");
  const name = readText(formData, "name");
  if (!UUID_PATTERN.test(cardId)) return { error: "Carte introuvable." };
  if (name.length < 1 || name.length > 60) return { error: "Le nom doit faire entre 1 et 60 caractères." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("cards").update({ name }).eq("id", cardId).select("id");
  if (error || !data?.length) return { error: "Impossible de renommer la carte. Réessaie." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Carte renommée." };
}

// Retire une carte de l'entreprise : elle redevient « en attente » et pourra être réactivée avec son code.
export async function detachCard(_state: FormState, formData: FormData): Promise<FormState> {
  const cardId = readText(formData, "card_id");
  if (!UUID_PATTERN.test(cardId)) return { error: "Action impossible." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("detach_card", { p_card_id: cardId });
  if (error) return { error: "La carte n'a pas pu être retirée. Vérifiez votre connexion et réessayez." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Carte retirée." };
}

export async function renameOrganization(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };

  const supabase = await createClient();
  const { data: organization } = await supabase.from("organizations").select("id").maybeSingle();
  if (!organization) return { error: "Entreprise introuvable." };

  const { data, error } = await supabase.from("organizations").update({ name }).eq("id", organization.id).select("id");
  if (error || !data?.length) return { error: "Impossible de modifier le nom. Réessaie." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Nom de l'entreprise modifié." };
}

export async function changePassword(_state: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };
  if (password !== confirmation) return { error: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Impossible de changer le mot de passe. Choisis-en un autre ou réessaie." };
  return { success: "Mot de passe modifié." };
}

// RGPD : suppression définitive du compte (après confirmation écrite « SUPPRIMER »).
export async function deleteAccount(_state: FormState, formData: FormData): Promise<FormState> {
  if (readText(formData, "confirmation") !== "SUPPRIMER") return { error: "Tapez SUPPRIMER en majuscules pour confirmer." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };

  // 1. Données de l'entreprise (fonction SQL : cartes remises en stock, entreprise supprimée).
  const { error } = await supabase.rpc("delete_my_account_data");
  if (error) {
    return {
      error: error.message.includes("last owner")
        ? "D'autres membres utilisent cette entreprise : désignez d'abord un autre propriétaire."
        : "Suppression impossible. Réessayez ou contactez-nous.",
    };
  }

  // 2. Compte de connexion : nécessite la clé secrète (serveur uniquement).
  const admin = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: authError } = await admin.auth.admin.deleteUser(user.id);
  if (authError) return { error: "Vos données ont été supprimées, mais pas le compte de connexion. Contactez-nous." };

  await supabase.auth.signOut();
  redirect("/?compte=supprime");
}

// Déclare le site de l'entreprise (validé ensuite par un admin Insidy avant toute redirection).
export async function requestDomain(_state: FormState, formData: FormData): Promise<FormState> {
  const domain = normalizeDomain(readText(formData, "domain"));
  if (!domain) return { error: "Adresse de site invalide (ex. : mbdesign.fr)." };
  if (isBlockedDomain(domain)) return { error: "Ce type d'adresse n'est pas accepté (raccourcisseur de liens, redirecteur ou hébergement partagé)." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("request_domain", { p_domain: domain });
  if (error) return { error: error.message.includes("too many") ? "10 sites maximum par entreprise." : "Demande impossible. Réessayez." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: `${domain} envoyé pour validation. Vous pourrez l'utiliser sur vos cartes dès qu'il sera validé.` };
}

// Choisit la destination d'une carte : avis Google de la boutique, ou page d'un site validé.
export async function setCardDestination(_state: FormState, formData: FormData): Promise<FormState> {
  const cardId = readText(formData, "card_id");
  const type = readText(formData, "destination_type");
  if (!UUID_PATTERN.test(cardId) || (type !== "google_review" && type !== "website")) return { error: "Action impossible." };

  let url: string | null = null;
  if (type === "website") {
    url = normalizeWebsiteUrl(readText(formData, "destination_url"));
    if (!url) return { error: "Adresse invalide : elle doit commencer par https:// (ex. : https://mbdesign.fr/menu)." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_card_destination", { p_card_id: cardId, p_type: type, p_url: url });
  if (error) {
    return {
      error: error.message.includes("not approved")
        ? "Ce site n'est pas (encore) validé pour votre entreprise. Déclarez-le dans « Mes boutiques »."
        : "La destination n'a pas pu être modifiée.",
    };
  }
  revalidatePath("/tableau-de-bord", "layout");
  return { success: type === "website" ? "La carte envoie maintenant vers votre site." : "La carte envoie maintenant vers l'avis Google." };
}

// Crée une boutique reliée à un établissement Google (Place ID). Le lien d'avis est fabriqué ici, côté serveur.
// Le nom est celui CONFIRMÉ (ou corrigé) par le commerçant : aucune donnée Google n'est copiée en base.
export async function createStoreFromPlace(_state: FormState, formData: FormData): Promise<FormState> {
  const name = readText(formData, "name");
  const placeId = readText(formData, "place_id");
  if (name.length < 1 || name.length > 120) return { error: "Le nom doit faire entre 1 et 120 caractères." };
  if (!PLACE_ID_PATTERN.test(placeId)) return { error: "Établissement Google invalide. Recommencez la recherche." };

  const supabase = await createClient();
  const { data: organization } = await supabase.from("organizations").select("id").maybeSingle();
  if (!organization) return { error: "Entreprise introuvable." };

  const { error } = await supabase
    .from("stores")
    .insert({ organization_id: organization.id, name, google_place_id: placeId, google_review_url: buildGoogleReviewUrl(placeId) });
  if (error) {
    return { error: error.code === "23505" ? "Cet établissement est déjà relié à l'une de vos boutiques." : "Impossible d'ajouter la boutique. Réessayez." };
  }

  revalidatePath("/tableau-de-bord", "layout");
  return { success: `Boutique « ${name} » ajoutée et reliée à Google. Vos cartes peuvent maintenant y être reliées.` };
}

// Relier une boutique EXISTANTE (ajoutée à la main) à sa fiche Google : Place ID + lien d'avis officiel généré.
// La base vérifie le droit (admin de l'organisation ou responsable de cette boutique, RLS).
export async function linkStoreToPlace(_state: FormState, formData: FormData): Promise<FormState> {
  const storeId = readText(formData, "store_id");
  const placeId = readText(formData, "place_id");
  if (!UUID_PATTERN.test(storeId)) return { error: "Boutique introuvable." };
  if (!PLACE_ID_PATTERN.test(placeId)) return { error: "Établissement Google invalide. Recommencez la recherche." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stores")
    .update({ google_place_id: placeId, google_review_url: buildGoogleReviewUrl(placeId) })
    .eq("id", storeId)
    .select("id");
  if (error) {
    return { error: error.code === "23505" ? "Cet établissement est déjà relié à une autre de vos boutiques." : "Impossible de relier la boutique. Réessayez." };
  }
  if (!data?.length) return { error: "Vous n'avez pas les droits sur cette boutique." };

  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Boutique reliée à Google. Ses avis sont visibles dans « Avis Google »." };
}

// ============================================================
// Équipe : invitations (propriétaire uniquement, vérifié par la base)
// ============================================================

const TEAM_ERRORS: Record<string, string> = {
  "not owner": "Vous n'avez pas les droits pour cette action.",
  "invalid store": "Boutique invalide pour ce rôle.",
  "already member": "Cette personne fait déjà partie de votre équipe.",
  "too many invitations": "20 invitations en attente maximum : annulez-en avant d'en créer d'autres.",
  "last owner": "L'entreprise doit garder au moins un propriétaire.",
  "member not found": "Ce membre n'existe plus.",
  "invitation not found": "Cette invitation n'existe plus.",
};
const teamError = (message: string, fallback: string) => ({ error: Object.entries(TEAM_ERRORS).find(([k]) => message.includes(k))?.[1] ?? fallback });

export async function createInvitation(_state: FormState, formData: FormData): Promise<FormState> {
  const email = readText(formData, "email").toLowerCase();
  const role = readText(formData, "role");
  const storeId = readText(formData, "store_id");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: "Adresse email invalide." };
  if (!isRole(role)) return { error: "Rôle invalide." };
  if (role !== "owner" && !UUID_PATTERN.test(storeId)) return { error: "Choisissez la boutique de ce membre." };

  const token = generateInvitationToken();
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_invitation", {
    p_email: email,
    p_role: role,
    p_store_id: role === "owner" ? null : storeId,
    p_token_hash: hashInvitationToken(token),
  });
  if (error) return teamError(error.message, "Invitation impossible. Réessayez.");

  const origin = (await headers()).get("origin") ?? "";
  revalidatePath("/tableau-de-bord", "layout");
  return {
    success: `Invitation créée pour ${email}. Envoyez-lui ce lien (valable 7 jours, à usage unique) :`,
    link: `${origin}/invitation/${token}`,
  };
}

export async function revokeInvitation(_state: FormState, formData: FormData): Promise<FormState> {
  const id = readText(formData, "invitation_id");
  if (!UUID_PATTERN.test(id)) return { error: "Action impossible." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_invitation", { p_invitation_id: id });
  if (error) return teamError(error.message, "Annulation impossible.");
  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Invitation annulée." };
}

export async function removeTeamMember(_state: FormState, formData: FormData): Promise<FormState> {
  const userId = readText(formData, "user_id");
  if (!UUID_PATTERN.test(userId)) return { error: "Action impossible." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_team_member", { p_user_id: userId });
  if (error) return teamError(error.message, "Retrait impossible.");
  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Membre retiré de l'équipe." };
}

// Pilote : retour d'un testeur (lu par l'équipe Insidy dans l'admin).
export async function sendFeedback(_state: FormState, formData: FormData): Promise<FormState> {
  const message = readText(formData, "message");
  const page = readText(formData, "page").slice(0, 200);
  if (message.length < 3 || message.length > 2000) return { error: "Votre message doit faire entre 3 et 2 000 caractères." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Session expirée. Reconnectez-vous." };
  const { data: organization } = await supabase.from("organizations").select("id").maybeSingle();

  const { error } = await supabase.from("feedback").insert({ user_id: user.id, organization_id: organization?.id ?? null, message, page: page || null });
  if (error) return { error: "Envoi impossible. Réessayez." };
  return { success: "Merci ! Votre retour a bien été envoyé à l'équipe Insidy." };
}

// Rôles par magasin (migration 0017)

export async function assignCard(_state: FormState, formData: FormData): Promise<FormState> {
  const cardId = readText(formData, "card_id");
  const userId = readText(formData, "user_id");
  if (!UUID_PATTERN.test(cardId) || (userId && !UUID_PATTERN.test(userId))) return { error: "Action impossible." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("assign_card", { p_card_id: cardId, p_user_id: userId || null });
  if (error) return { error: error.message.includes("not in store") ? "Ce collaborateur n'appartient pas à la boutique de la carte." : "Attribution impossible." };
  revalidatePath("/tableau-de-bord", "layout");
  return { success: userId ? "Carte attribuée." : "La carte n'est plus attribuée." };
}

export async function setMemberRole(_state: FormState, formData: FormData): Promise<FormState> {
  const userId = readText(formData, "user_id");
  const role = readText(formData, "role");
  const storeId = readText(formData, "store_id");
  if (!UUID_PATTERN.test(userId) || !isRole(role)) return { error: "Action impossible." };
  if (role !== "owner" && !UUID_PATTERN.test(storeId)) return { error: "Choisissez la boutique de ce membre." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_member_role", { p_user_id: userId, p_role: role, p_store_id: role === "owner" ? null : storeId });
  if (error) return teamError(error.message, "Modification impossible.");
  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Rôle mis à jour." };
}

// Rapport mensuel par email : activer / désactiver pour soi (migration 0018).
export async function setMonthlyReport(_state: FormState, formData: FormData): Promise<FormState> {
  const enabled = readText(formData, "enabled") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_monthly_report", { p_enabled: enabled });
  if (error) return { error: "Réglage impossible pour le moment." };
  revalidatePath("/tableau-de-bord/parametres");
  return { success: enabled ? "Emails de suivi activés." : "Emails de suivi désactivés." };
}

// Connexion rapide sur téléphone (migration 0020) : crée un lien à usage unique, valable 5 minutes,
// et renvoie son QR code. Le lien n'est jamais stocké, seulement son empreinte.
export type QuickLoginState = { qr?: string; expiresAt?: number; error?: string } | undefined;

export async function createQuickLogin(): Promise<QuickLoginState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Reconnectez-vous." };

  const db = serviceDb();
  // Un seul QR actif à la fois : les anciens liens de ce compte sont supprimés.
  await db.from("quick_login_tokens").delete().eq("user_id", user.id);
  const token = generateInvitationToken();
  const expiresAt = Date.now() + QUICK_LOGIN_MINUTES * 60_000;
  const { error } = await db
    .from("quick_login_tokens")
    .insert({ token_hash: hashInvitationToken(token), user_id: user.id, expires_at: new Date(expiresAt).toISOString() });
  if (error) return { error: "QR indisponible pour le moment. Connectez-vous sur le téléphone avec votre email et mot de passe." };

  // Adresse du site telle qu'ouverte sur l'ordinateur (en local : l'adresse réseau de l'ordinateur).
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const isLocal = !!host && (host.startsWith("localhost") || /^\d+\.\d+\.\d+\.\d+(:\d+)?$/.test(host));
  const proto = h.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  const origin = host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "https://insidy-nfc.vercel.app");
  const qr = await QRCode.toDataURL(`${origin}/connexion-rapide/${token}`, { margin: 1, width: 320, color: { dark: "#1a1814", light: "#ffffff" } });
  return { qr, expiresAt };
}

// ============================================================
// Google Business Profile (migration 0022) : connexion, fiche de chaque boutique, réponses aux avis.
// ============================================================

export async function disconnectGoogle(): Promise<FormState> {
  const { organization, membership } = await getSession();
  if (!organization || membership?.role !== "owner") return { error: "Réservé à l'admin de l'entreprise." };
  const db = serviceDb();
  const { data } = await db.from("google_connections").select("refresh_token_enc").eq("organization_id", organization.id).maybeSingle();
  if (data) {
    try {
      await revokeToken(decryptToken(data.refresh_token_enc as string)); // l'accès est aussi retiré chez Google
    } catch {
      // jeton illisible : on supprime quand même la connexion
    }
  }
  await db.from("google_connections").delete().eq("organization_id", organization.id);
  await db.from("stores").update({ google_location_name: null }).eq("organization_id", organization.id);
  revalidatePath("/tableau-de-bord", "layout");
  return { success: "Compte Google déconnecté." };
}

// Relier une boutique à sa fiche : la fiche doit faire partie de celles du compte Google connecté.
export async function linkStoreLocation(_state: FormState, formData: FormData): Promise<FormState> {
  const storeId = readText(formData, "store_id");
  const locationName = readText(formData, "location_name");
  const { supabase, organization, membership } = await getSession();
  if (!organization || membership?.role !== "owner") return { error: "Réservé à l'admin de l'entreprise." };
  if (!UUID_PATTERN.test(storeId) || (locationName && !LOCATION_NAME_PATTERN.test(locationName))) return { error: "Choix invalide." };

  if (locationName) {
    const locations = await listLocations(organization.id);
    if (typeof locations === "string") return { error: GOOGLE_ERROR_MESSAGES[locations] };
    if (!locations.some((l) => l.name === locationName)) return { error: "Cette fiche n'appartient pas au compte Google connecté." };
  }
  const { data, error } = await supabase.from("stores").update({ google_location_name: locationName || null }).eq("id", storeId).select("id");
  if (error || !data?.length) return { error: "Enregistrement impossible." };
  revalidatePath("/tableau-de-bord", "layout");
  return { success: locationName ? "Fiche Google reliée." : "Fiche Google retirée." };
}

// Répondre à un avis (ou modifier / supprimer sa réponse) : admin, ou responsable de la boutique de cette fiche.
export async function replyGoogleReview(_state: FormState, formData: FormData): Promise<FormState> {
  const reviewName = readText(formData, "review_name");
  const text = readText(formData, "reply").trim();
  const remove = readText(formData, "delete") === "true";
  if (!REVIEW_NAME_PATTERN.test(reviewName)) return { error: "Avis introuvable." };
  if (!remove && (text.length < 1 || Buffer.byteLength(text) > 4096)) return { error: "La réponse doit faire entre 1 et 4 000 caractères environ." };

  const { supabase, organization, membership } = await getSession();
  if (!organization || !membership) return { error: "Reconnectez-vous." };
  // La fiche de l'avis doit être celle d'une boutique que l'utilisateur gère (la RLS limite déjà aux boutiques visibles).
  const location = reviewName.split("/reviews/")[0];
  const { data: store } = await supabase.from("stores").select("id").eq("google_location_name", location).maybeSingle();
  if (!store || !(membership.role === "owner" || (membership.role === "manager" && membership.store_id === store.id))) {
    return { error: "Vous ne pouvez pas répondre aux avis de cette boutique." };
  }

  const result = remove ? await deleteReply(organization.id, reviewName) : await replyToReview(organization.id, reviewName, text);
  if (result !== true) return { error: GOOGLE_ERROR_MESSAGES[result] };
  updateTag(reviewsCacheTag(location)); // la réponse apparaît tout de suite (cache des avis vidé)
  revalidatePath("/tableau-de-bord/avis");
  return { success: remove ? "Réponse supprimée sur Google." : "Réponse publiée sur Google." };
}
