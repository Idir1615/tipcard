"use client";

import { useActionState } from "react";
import { activateCard, type FormState } from "@/app/tableau-de-bord/actions";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2.5 font-normal";

export function ActivateCardForm({ stores, initialCode = "" }: { stores: { id: string; name: string }[]; initialCode?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(activateCard, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Code de la carte
        <input name="code" defaultValue={initialCode} required minLength={10} maxLength={10} placeholder="10 caractères, au dos de la carte" autoComplete="off" className={`${inputClass} font-mono`} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Boutique
        <select name="store_id" required className={inputClass}>
          {stores.map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nom de la carte
        <input name="name" required autoFocus={Boolean(initialCode)} maxLength={60} placeholder="Ex. : Comptoir, Terrasse, Table 1" className={inputClass} />
      </label>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      {state?.success && <p className="text-sm text-success">{state.success}</p>}
      <button type="submit" disabled={pending} className="self-start rounded-full bg-accent px-5 py-2.5 font-medium text-foreground transition-colors hover:bg-accent-dark disabled:opacity-60">
        {pending ? "Patientez…" : "Activer la carte"}
      </button>
    </form>
  );
}
