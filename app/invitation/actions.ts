"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { INVITATION_TOKEN_PATTERN, hashInvitationToken } from "@/lib/invitations";

export type InvitationState = { error?: string } | undefined;

const ERRORS: Record<string, string> = {
  "invalid invitation": "Cette invitation n'est plus valable (expirée, annulée ou déjà utilisée). Demandez-en une nouvelle.",
  "wrong email": "Cette invitation a été envoyée à une autre adresse email. Connectez-vous avec l'adresse invitée.",
  "already in organization": "Votre compte appartient déjà à une entreprise : un compte ne peut rejoindre qu'une seule entreprise.",
};

export async function acceptInvitation(_state: InvitationState, formData: FormData): Promise<InvitationState> {
  const token = String(formData.get("token") ?? "");
  if (!INVITATION_TOKEN_PATTERN.test(token)) return { error: ERRORS["invalid invitation"] };

  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { p_token_hash: hashInvitationToken(token) });
  if (error) return { error: Object.entries(ERRORS).find(([k]) => error.message.includes(k))?.[1] ?? "Impossible de rejoindre l'entreprise. Réessayez." };
  redirect("/tableau-de-bord");
}
