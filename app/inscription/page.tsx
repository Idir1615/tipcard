import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Créer un compte — Insidy NFC" };

export default function SignUpPage() {
  return <AuthForm mode="signUp" />;
}
