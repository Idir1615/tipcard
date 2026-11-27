import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { isSignupCodeRequired } from "@/lib/private-settings";

export const metadata: Metadata = { title: "Créer un compte — Insidy NFC" };

export default async function SignUpPage() {
  // Pilote : code d'accès demandé si l'admin en a défini un (réglage en cache).
  const signupCodeRequired = await isSignupCodeRequired();
  // Suspense : le formulaire lit l'adresse (?erreur=…).
  return (
    <Suspense>
      <AuthForm mode="signUp" signupCodeRequired={signupCodeRequired} />
    </Suspense>
  );
}
