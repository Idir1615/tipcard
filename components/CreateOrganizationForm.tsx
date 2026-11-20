"use client";

import { useActionState } from "react";
import { createOrganization, type OrganizationState } from "@/app/tableau-de-bord/actions";

export function CreateOrganizationForm() {
  const [state, action, pending] = useActionState<OrganizationState, FormData>(createOrganization, undefined);

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nom de votre entreprise
        <input name="name" required maxLength={120} placeholder="Ex. : Boulangerie Martin" className="rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal" />
      </label>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-3 font-medium text-background transition-colors hover:bg-accent-dark disabled:opacity-60">
        {pending ? "Patientez…" : "Continuer"}
      </button>
    </form>
  );
}
