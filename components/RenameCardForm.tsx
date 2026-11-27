"use client";

import { useActionState } from "react";
import { renameCard, type FormState } from "@/app/tableau-de-bord/actions";

export function RenameCardForm({ card }: { card: { id: string; name: string | null } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(renameCard, undefined);

  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted hover:text-foreground">Renommer</summary>
      <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
        <input type="hidden" name="card_id" value={card.id} />
        <input
          name="name"
          required
          maxLength={60}
          defaultValue={card.name ?? ""}
          aria-label="Nouveau nom de la carte"
          className="rounded-lg border border-border bg-subtle px-2 py-1.5 text-sm"
        />
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-3 py-1.5 font-medium text-foreground hover:bg-accent-dark disabled:opacity-60">
          {pending ? "…" : "OK"}
        </button>
        {state?.error && <span className="w-full text-error">{state.error}</span>}
        {state?.success && <span className="w-full text-success">✓ {state.success}</span>}
      </form>
    </details>
  );
}
