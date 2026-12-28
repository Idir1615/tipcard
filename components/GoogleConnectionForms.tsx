"use client";

import { useActionState } from "react";
import { disconnectGoogle, linkStoreLocation, type FormState } from "@/app/tableau-de-bord/actions";
import type { BusinessLocation } from "@/lib/google-business";

export function DisconnectGoogleButton() {
  const [state, action, pending] = useActionState<FormState, FormData>(() => disconnectGoogle(), undefined);
  return (
    <form action={action} className="flex items-center gap-2">
      <button type="submit" disabled={pending} className="rounded-full border border-border px-4 py-1.5 text-xs hover:bg-card disabled:opacity-60">
        {pending ? "…" : "Déconnecter"}
      </button>
      {state?.error && <span className="text-xs text-error">{state.error}</span>}
    </form>
  );
}

// Choix de la fiche Google d'une boutique (parmi celles du compte connecté).
export function StoreLocationForm({ storeId, current, locations }: { storeId: string; current: string; locations: BusinessLocation[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(linkStoreLocation, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="store_id" value={storeId} />
      <select name="location_name" defaultValue={current} className="max-w-72 rounded-lg border border-border bg-subtle px-3 py-2 text-base sm:text-sm">
        <option value="">Aucune fiche</option>
        {locations.map((l) => (
          <option key={l.name} value={l.name}>
            {l.title}
            {l.address ? ` — ${l.address}` : ""}
            {l.verified ? "" : " (fiche non validée)"}
          </option>
        ))}
      </select>
      <button type="submit" disabled={pending} className="rounded-full bg-foreground px-4 py-2 text-xs font-medium text-background hover:opacity-90 disabled:opacity-60">
        {pending ? "…" : "Enregistrer"}
      </button>
      {state?.error && <span className="w-full text-xs text-error">{state.error}</span>}
      {state?.success && <span className="w-full text-xs text-success">✓ {state.success}</span>}
    </form>
  );
}
