"use client";

import { useActionState } from "react";
import { createCardBatch, type AdminFormState } from "@/app/admin/actions";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";

export function CreateBatchForm({ organizations }: { organizations: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(createCardBatch, undefined);

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-56 flex-1 flex-col gap-1.5 text-sm font-medium">
        Nom du lot
        <input name="batch_label" required maxLength={60} placeholder="Ex. : Commande Marinade novembre" className={inputClass} />
      </label>
      <label className="flex min-w-56 flex-col gap-1.5 text-sm font-medium">
        Pour quel client ?
        <select name="organization_id" defaultValue="" className={inputClass}>
          <option value="">Stock (cartes vierges, sans client)</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex w-32 flex-col gap-1.5 text-sm font-medium">
        Nombre
        <input name="count" type="number" required min={1} max={500} defaultValue={10} className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2.5 font-medium text-foreground hover:bg-accent-dark disabled:opacity-60">
        {pending ? "Création…" : "Créer les cartes"}
      </button>
      <p aria-live="polite" className="w-full text-sm">
        {state?.error && <span className="text-error">{state.error}</span>}
        {state?.success && (
          <span className="text-success">
            ✓ {state.success}{" "}
            {state.batch && (
              <a href={`/admin/cartes/export?lot=${encodeURIComponent(state.batch)}`} className="font-medium underline">
                Télécharger la liste (CSV)
              </a>
            )}
          </span>
        )}
      </p>
    </form>
  );
}
