import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Créer un compte — Insidy NFC" };

export default function SignUpPage() {
  // Suspense : le formulaire lit l'adresse (?erreur=…).
  return (
    <Suspense>
      <AuthForm mode="signUp" />
    </Suspense>
  );
}
