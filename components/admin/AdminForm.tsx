"use client";

import { useActionState } from "react";
import type { AdminFormState } from "@/app/admin/actions";

// Formulaire admin générique : champs passés en enfants, message de résultat affiché sous le bouton.
export function AdminForm({
  action,
  submitLabel,
  children,
  danger = false,
  className = "flex flex-wrap items-end gap-3",
}: {
  action: (state: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  submitLabel: string;
  children?: React.ReactNode;
  danger?: boolean;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(action, undefined);
  return (
    <div>
      <form action={formAction} className={className}>
        {children}
        <button
          type="submit"
          disabled={pending}
          className={`rounded-full px-4 py-2 text-sm font-medium disabled:opacity-60 ${
            danger ? "border border-error text-error hover:bg-error hover:text-background" : "bg-foreground text-background hover:opacity-90"
          }`}
        >
          {pending ? "Patientez…" : submitLabel}
        </button>
      </form>
      <p aria-live="polite" className="mt-1 text-xs">
        {state?.error && <span className="text-error">{state.error}</span>}
        {state?.success && <span className="text-success">✓ {state.success}</span>}
      </p>
    </div>
  );
}
