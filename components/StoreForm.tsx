"use client";

import { useActionState } from "react";
import { createStore, type FormState } from "@/app/tableau-de-bord/actions";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";

export function StoreForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createStore, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nom de la boutique
        <input name="name" required maxLength={120} placeholder="Ex. : Marinade Paris 11" className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Adresse (facultatif)
        <input name="address" maxLength={300} placeholder="Ex. : 12 rue de la Roquette, 75011 Paris" autoComplete="street-address" className={inputClass} />
        <span className="text-xs font-normal text-muted">Affiche la carte Google Maps de la boutique à côté de ses cartes.</span>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Lien Google « Écrire un avis »
        <input name="google_review_url" type="url" required placeholder="https://search.google.com/local/writereview?placeid=…" className={inputClass} />
        <span className="text-xs font-normal text-muted">Google Maps → fiche de la boutique → Avis → Écrire un avis → copier l&apos;adresse.</span>
      </label>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <button type="submit" disabled={pending} className="self-start rounded-full bg-accent px-5 py-2.5 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60">
        {pending ? "Patientez…" : "Ajouter la boutique"}
      </button>
    </form>
  );
}
