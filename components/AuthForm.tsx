"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, signInWithGoogle, signUp, type AuthState } from "@/app/connexion/actions";

type Mode = "signIn" | "signUp";

const TEXTS = {
  signIn: { title: "Connexion", accent: "à votre espace", button: "Se connecter", switchText: "Pas encore de compte ?", switchLink: "Créer un compte", switchHref: "/inscription" },
  signUp: { title: "Créer", accent: "votre compte", button: "Créer mon compte", switchText: "Déjà un compte ?", switchLink: "Se connecter", switchHref: "/connexion" },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "signIn" ? signIn : signUp, undefined);
  const t = TEXTS[mode];
  // Retour d'un lien expiré ou d'une connexion Google interrompue (/auth/confirm).
  const returnError = useSearchParams().get("erreur");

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
          {t.title} <em className="text-accent">{t.accent}</em>
        </h1>

        {returnError && (
          <p className="mt-6 rounded-lg bg-subtle p-3 text-sm text-error">
            {returnError === "google"
              ? "La connexion avec Google n'a pas abouti. Réessayez ou utilisez votre email."
              : "Ce lien a expiré ou a déjà été utilisé. Reconnectez-vous."}
          </p>
        )}

        {/* Connexion avec Google : gratuite, sans mot de passe ni email de confirmation. */}
        <form action={signInWithGoogle} className="mt-8">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-full border border-border bg-card px-5 py-3 font-medium transition-colors hover:bg-subtle"
          >
            <svg aria-hidden width="18" height="18" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            Continuer avec Google
          </button>
        </form>

        <p className="my-5 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-border" />
          ou avec votre email
          <span className="h-px flex-1 bg-border" />
        </p>

        <form action={action} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mot de passe
            <input
              name="password"
              type="password"
              required
              minLength={mode === "signUp" ? 8 : undefined}
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal"
            />
          </label>

          {mode === "signIn" && (
            <Link href="/mot-de-passe-oublie" className="-mt-2 self-end text-xs text-muted underline hover:text-foreground">
              Mot de passe oublié ?
            </Link>
          )}

          {mode === "signUp" && (
            <p className="text-xs text-muted">
              En créant un compte, vous acceptez les{" "}
              <Link href="/conditions" className="underline">
                conditions générales
              </Link>{" "}
              et la{" "}
              <Link href="/confidentialite" className="underline">
                politique de confidentialité
              </Link>
              .
            </p>
          )}
          {state?.error && <p className="text-sm text-error">{state.error}</p>}
          {state?.message && <p className="text-sm text-success">{state.message}</p>}

          <button type="submit" disabled={pending} className="mt-2 rounded-full bg-accent px-5 py-3 font-medium text-background transition-colors hover:bg-accent-dark disabled:opacity-60">
            {pending ? "Patientez…" : t.button}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {t.switchText}{" "}
          <Link href={t.switchHref} className="font-medium text-foreground underline">
            {t.switchLink}
          </Link>
        </p>
      </div>
    </main>
  );
}
