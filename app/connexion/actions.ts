"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
  redirect("/tableau-de-bord");
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!EMAIL_PATTERN.test(email)) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) return { error: "Inscription impossible. Vérifie l'adresse ou réessaie plus tard." };

  // Confirmation par email activée : pas encore de session.
  if (!data.session) return { message: "Compte créé ! Clique sur le lien reçu par email pour l'activer." };
  redirect("/tableau-de-bord");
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

// Connexion / inscription avec Google (Supabase Auth, gratuit). Google confirme l'email : pas d'email à envoyer.
// Retour sur /auth/confirm, qui échange le code contre une session (même circuit que l'email).
export async function signInWithGoogle(): Promise<void> {
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/confirm`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/connexion?erreur=google");
  redirect(data.url);
}
