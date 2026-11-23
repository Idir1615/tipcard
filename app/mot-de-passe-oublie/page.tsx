import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/PasswordForms";

export const metadata: Metadata = { title: "Mot de passe oublié — Insidy NFC" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
