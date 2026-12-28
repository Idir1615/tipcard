"use client";

import { useActionState } from "react";
import { changePassword, deleteAccount, renameOrganization, setMonthlyReport, type FormState } from "@/app/tableau-de-bord/actions";
import { PasswordInput } from "@/components/PasswordInput";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";
const buttonClass = "self-start rounded-full bg-accent px-5 py-2.5 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60";

function Messages({ state }: { state: FormState }) {
  return (
    <p aria-live="polite" className="text-sm">
      {state?.error && <span className="text-error">{state.error}</span>}
      {state?.success && <span className="text-success">✓ {state.success}</span>}
    </p>
  );
}

export function OrganizationNameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(renameOrganization, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nom de l&apos;entreprise
        <input name="name" required maxLength={120} defaultValue={name} className={inputClass} />
      </label>
      <Messages state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Patientez…" : "Enregistrer"}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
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
        {pending ? "Patientez…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Pour confirmer, tapez SUPPRIMER
        <input name="confirmation" required autoComplete="off" className={inputClass} />
      </label>
      <Messages state={state} />
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full border border-error px-5 py-2.5 font-medium text-error hover:bg-error hover:text-background disabled:opacity-60"
      >
        {pending ? "Suppression…" : "Supprimer définitivement mon compte"}
      </button>
    </form>
  );
}

export function MonthlyReportForm({ enabled }: { enabled: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setMonthlyReport, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm">
        Statut : <strong>{enabled ? "activé" : "désactivé"}</strong>
      </p>
      <input type="hidden" name="enabled" value={enabled ? "false" : "true"} />
      <Messages state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Patientez…" : enabled ? "Désactiver ces emails" : "Activer ces emails"}
      </button>
    </form>
  );
}
