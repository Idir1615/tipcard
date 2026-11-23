import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Connexion — Insidy NFC" };

export default function SignInPage() {
  // Suspense : le formulaire lit l'adresse (?erreur=…).
  return (
    <Suspense>
      <AuthForm mode="signIn" />
    </Suspense>
  );
}
