"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, signUp, type AuthState } from "@/app/connexion/actions";
import { PasswordInput } from "@/components/PasswordInput";

type Mode = "signIn" | "signUp";

const TEXTS = {
  signIn: { title: "Connexion", accent: "à votre espace", button: "Se connecter", switchText: "Pas encore de compte ?", switchLink: "Créer un compte", switchHref: "/inscription" },
  signUp: { title: "Créer", accent: "votre compte", button: "Créer mon compte", switchText: "Déjà un compte ?", switchLink: "Se connecter", switchHref: "/connexion" },
};

export function AuthForm({ mode, signupCodeRequired = false }: { mode: Mode; signupCodeRequired?: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "signIn" ? signIn : signUp, undefined);
  const t = TEXTS[mode];
  // Retour d'un lien expiré (/auth/confirm).
  const params = useSearchParams();
  const returnError = params.get("erreur");
  // Page où revenir après connexion (ex. : une invitation) ; revérifiée côté serveur.
  const next = params.get("suite") ?? "";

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
            Ce lien a expiré ou a déjà été utilisé. Reconnectez-vous.
          </p>
        )}

        <form action={action} className="mt-8 flex flex-col gap-4">
          {next && <input type="hidden" name="next" value={next} />}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input name="email" type="email" required autoComplete="email" className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mot de passe
            <PasswordInput
              name="password"
              required
              minLength={mode === "signUp" ? 8 : undefined}
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal"
            />
          </label>

          {mode === "signUp" && signupCodeRequired && !next.startsWith("/invitation/") && (
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Code d&apos;accès bêta
              <input name="signup_code" required autoComplete="off" className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal" />
              <span className="text-xs font-normal text-muted">Insidy NFC est en bêta : le code vous est donné par l&apos;équipe Insidy.</span>
            </label>
          )}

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

          <button type="submit" disabled={pending} className="mt-2 rounded-full bg-accent px-5 py-3 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60">
            {pending ? "Patientez…" : t.button}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {t.switchText}{" "}
          <Link href={next ? `${t.switchHref}?suite=${encodeURIComponent(next)}` : t.switchHref} className="font-medium text-foreground underline">
            {t.switchLink}
          </Link>
        </p>
      </div>
    </main>
  );
}
