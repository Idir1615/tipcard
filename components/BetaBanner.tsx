"use client";

import { useActionState } from "react";
import { usePathname } from "next/navigation";
import { sendFeedback, type FormState } from "@/app/tableau-de-bord/actions";

// Bandeau du pilote gratuit : version bêta + bouton « Donner mon avis ».
export function BetaBanner() {
  const pathname = usePathname();
  const [state, action, pending] = useActionState<FormState, FormData>(sendFeedback, undefined);

  return (
    <div className="border-b border-border bg-lilas">
      <details className="mx-auto max-w-6xl px-4 py-2 text-sm md:px-6">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Version bêta</strong> — merci de tester Insidy NFC ! Vos retours nous aident à l&apos;améliorer.
          </span>
          <span className="rounded-full bg-foreground px-4 py-1 text-xs font-medium text-background">Donner mon avis</span>
        </summary>
        {state?.success ? (
          <p className="py-3 text-success">✓ {state.success}</p>
        ) : (
          <form action={action} className="flex flex-col gap-2 py-3">
            <input type="hidden" name="page" value={pathname} />
            <label className="flex flex-col gap-1 font-medium">
              Qu&apos;est-ce qui vous plaît, vous bloque ou vous manque ?
              <textarea name="message" required minLength={3} maxLength={2000} rows={3} className="rounded-lg border border-border bg-card px-3 py-2 font-normal" />
            </label>
            {state?.error && <p className="text-error">{state.error}</p>}
            <button type="submit" disabled={pending} className="self-start rounded-full bg-foreground px-4 py-1.5 font-medium text-background disabled:opacity-60">
              {pending ? "Envoi…" : "Envoyer"}
            </button>
          </form>
        )}
      </details>
    </div>
  );
}
