"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, updatePassword, type AuthState } from "@/app/connexion/actions";
import { PasswordInput } from "@/components/PasswordInput";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";
const buttonClass = "mt-2 rounded-full bg-accent px-5 py-3 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60";

function Card({ title, accent, children }: { title: string; accent: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      {/* Retour au site : les pages de connexion ne doivent jamais être une impasse. */}
      <div className="flex w-full max-w-sm items-center justify-between">
        <Link href="/" className="font-display text-2xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <Link href="/" className="text-sm text-muted underline hover:text-foreground">
          ← Retour à l&apos;accueil
        </Link>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8">
        <h1 className="text-4xl">
          {title} <em className="text-accent">{accent}</em>
        </h1>
        {children}
      </div>
    </main>
  );
}

function Messages({ state }: { state: AuthState }) {
  return (
    <>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      {state?.message && <p className="text-sm text-success">{state.message}</p>}
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, undefined);
  return (
    <Card title="Mot de passe" accent="oublié">
      <p className="mt-3 text-sm text-muted">Indiquez votre email : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
      <form action={action} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <Messages state={state} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Patientez…" : "Recevoir le lien"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/connexion" className="text-muted underline hover:text-foreground">Retour à la connexion</Link>
      </p>
    </Card>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, undefined);
  return (
    <Card title="Nouveau" accent="mot de passe">
      <form action={action} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Nouveau mot de passe
          <PasswordInput name="password" required minLength={8} autoComplete="new-password" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Confirmation
          <PasswordInput name="confirmation" required minLength={8} autoComplete="new-password" className={inputClass} />
        </label>
        <Messages state={state} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Patientez…" : "Enregistrer"}
        </button>
      </form>
    </Card>
  );
}
