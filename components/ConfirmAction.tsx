"use client";

import { useActionState } from "react";
import { detachCard, setCardStatus, type FormState } from "@/app/tableau-de-bord/actions";

const ACTIONS = { setCardStatus, detachCard };

// Action sensible avec étape de confirmation, et message de résultat (succès ou erreur réseau).
export function ConfirmAction({
  action,
  fields,
  summary,
  explanation,
  confirmLabel,
  danger = false,
}: {
  action: keyof typeof ACTIONS;
  fields: Record<string, string>;
  summary: string;
  explanation: string;
  confirmLabel: string;
  danger?: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(ACTIONS[action], undefined);

  return (
    <details className="text-xs">
      <summary className={`cursor-pointer text-muted ${danger ? "hover:text-error" : "hover:text-foreground"}`}>{summary}</summary>
      <form action={formAction} className="mt-2 flex flex-wrap items-center gap-2">
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <span className="text-muted">{explanation}</span>
        <button
          type="submit"
          disabled={pending}
          className={`rounded-full border px-3 py-1 disabled:opacity-60 ${
            danger ? "border-error text-error hover:bg-error hover:text-background" : "border-border hover:bg-subtle"
          }`}
        >
          {pending ? "Patientez…" : confirmLabel}
        </button>
      </form>
      <p aria-live="polite" className="mt-1">
        {state?.error && <span className="text-error">{state.error}</span>}
        {state?.success && <span className="text-success">✓ {state.success}</span>}
      </p>
    </details>
  );
}
