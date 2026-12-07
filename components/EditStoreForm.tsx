"use client";

import { useActionState } from "react";
import { updateStore, type FormState } from "@/app/tableau-de-bord/actions";
import { GoogleLinkHelp } from "@/components/GoogleLinkHelp";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";

export function EditStoreForm({ store }: { store: { id: string; name: string; google_review_url: string | null; address?: string | null } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateStore, undefined);

  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted hover:text-foreground">Modifier la boutique</summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="store_id" value={store.id} />
        <label className="flex flex-col gap-1.5 font-medium">
          Nom
          <input name="name" required maxLength={120} defaultValue={store.name} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          Adresse (pour la carte Google Maps)
          <input name="address" maxLength={300} defaultValue={store.address ?? ""} autoComplete="street-address" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          Lien Google « Écrire un avis »
          <input name="google_review_url" type="url" required defaultValue={store.google_review_url ?? ""} className={inputClass} />
        </label>
        <GoogleLinkHelp />
        {state?.error && <p className="text-error">{state.error}</p>}
        {state?.success && <p className="text-success">{state.success}</p>}
        <button type="submit" disabled={pending} className="self-start rounded-full bg-accent px-4 py-2 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60">
          {pending ? "Patientez…" : "Enregistrer"}
        </button>
      </form>
    </details>
  );
}
