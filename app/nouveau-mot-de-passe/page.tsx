import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "Nouveau mot de passe — Insidy NFC", robots: { index: false } };

// Atteinte via le lien « mot de passe oublié » (session temporaire). Sans session, l'action renvoie « lien expiré ».
export default function NewPasswordPage() {
  return <NewPasswordForm />;
}
