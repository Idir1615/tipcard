import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Connexion — Insidy NFC" };

export default function SignInPage() {
  return <AuthForm mode="signIn" />;
}
