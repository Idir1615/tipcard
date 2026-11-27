"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hashInvitationToken, isSafeNextPath } from "@/lib/invitations";
import { isSignupCodeRequired, isValidSignupCode } from "@/lib/private-settings";

export type AuthState = { error?: string; message?: string } | undefined;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function signIn(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!EMAIL_PATTERN.test(email) || !password) return { error: "Email ou mot de passe manquant." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Message volontairement vague : ne pas révéler si l'email existe.
    return { error: error.code === "email_not_confirmed" ? "Confirme d'abord ton email (lien reçu par mail)." : "Email ou mot de passe incorrect." };
  }
  // Retour à la page d'origine (ex. : une invitation), uniquement vers une page autorisée.
  const next = formData.get("next");
  redirect(isSafeNextPath(next) ? next : "/tableau-de-bord");
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!EMAIL_PATTERN.test(email)) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  // Pilote : inscription réservée aux testeurs (code), sauf si la personne arrive avec une invitation valable.
  if ((await isSignupCodeRequired()) && !(await hasValidInvitation(formData.get("next")))) {
    if (!(await isValidSignupCode(String(formData.get("signup_code") ?? "")))) {
      return { error: "Code d'accès incorrect. Le service est en bêta : demandez votre code à l'équipe Insidy." };
    }
  }

  const origin = (await headers()).get("origin") ?? "";
  // Après le clic dans l'email de confirmation : retour à l'invitation si l'inscription vient d'une invitation.
  const next = formData.get("next");
  const confirmUrl = isSafeNextPath(next) ? `${origin}/auth/confirm?next=${encodeURIComponent(next)}` : `${origin}/auth/confirm`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: confirmUrl },
  });
  if (error) return { error: "Inscription impossible. Vérifie l'adresse ou réessaie plus tard." };

  // Confirmation par email activée : pas encore de session.
  // Adresse déjà inscrite : Supabase renvoie un compte sans identité et n'envoie aucun email.
  // Choix produit (validé par Idir le 27/11) : le dire clairement, au prix de révéler qu'une adresse est inscrite.
  if (data.user && data.user.identities?.length === 0) {
    return { error: "Un compte existe déjà avec cette adresse email. Connectez-vous, ou utilisez « Mot de passe oublié » si vous ne vous en souvenez plus." };
  }
  if (!data.session) {
    return { message: "C'est presque fini : cliquez sur le lien reçu par email pour activer votre compte. Rien reçu d'ici quelques minutes ? Regardez dans les spams." };
  }
  redirect(isSafeNextPath(next) ? next : "/tableau-de-bord");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}

// Mot de passe oublié : envoie un lien par email. Même réponse que l'email existe ou non.
export async function requestPasswordReset(_state: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return { error: "Adresse email invalide." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/confirm?next=/nouveau-mot-de-passe` });

  return { message: "Si un compte existe avec cette adresse, un lien vient d'être envoyé. Pense à regarder dans les spams." };
}

// Nouveau mot de passe, après le clic dans l'email (l'utilisateur a une session temporaire).
export async function updatePassword(_state: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };
  if (password !== confirmation) return { error: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Lien expiré. Refais une demande de mot de passe oublié." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Impossible de changer le mot de passe. Choisis-en un autre ou réessaie." };

  redirect("/tableau-de-bord");
}

// Vrai si la page de retour est une invitation encore valable (elle dispense du code d'accès bêta).
async function hasValidInvitation(next: FormDataEntryValue | null): Promise<boolean> {
  if (!isSafeNextPath(next) || !next.startsWith("/invitation/")) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invitation_preview", { p_token_hash: hashInvitationToken(next.slice("/invitation/".length)) });
  return Boolean((data as { valid: boolean }[] | null)?.[0]?.valid);
}
