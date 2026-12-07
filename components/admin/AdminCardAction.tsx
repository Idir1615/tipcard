"use client";

import { useActionState } from "react";
import { adminDeleteCard, adminDeleteUser, adminDeleteUserAndOrganization, adminDetachCard, adminSetCardStatus, adminSetUserBlocked, type AdminFormState } from "@/app/admin/actions";

const ACTIONS = { adminDeleteCard, adminSetCardStatus, adminDetachCard, adminSetUserBlocked, adminDeleteUser, adminDeleteUserAndOrganization };

// Action admin sur une carte ou un compte, avec confirmation et résultat (enregistrée dans le journal par la base).
export function AdminCardAction({ action, fields, label, confirmLabel }: { action: keyof typeof ACTIONS; fields: Record<string, string>; label: string; confirmLabel: string }) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(ACTIONS[action], undefined);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted hover:text-error">{label}</summary>
      <form action={formAction} className="mt-1">
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <button type="submit" disabled={pending} className="rounded-full border border-error px-3 py-1 text-error hover:bg-error hover:text-background disabled:opacity-60">
          {pending ? "…" : confirmLabel}
        </button>
      </form>
      {state?.error && <p className="text-error">{state.error}</p>}
      {state?.success && <p className="text-success">✓ {state.success}</p>}
    </details>
  );
}
