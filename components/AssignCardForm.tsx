"use client";

import Link from "next/link";
import { useActionState } from "react";
import { assignCard, type FormState } from "@/app/tableau-de-bord/actions";

// Attribuer la carte à un collaborateur de sa boutique (il verra alors cette carte et ses statistiques).
export function AssignCardForm({
  cardId,
  currentUserId,
  collaborators,
}: {
  cardId: string;
  currentUserId: string | null;
  collaborators: { user_id: string; email: string }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(assignCard, undefined);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted hover:text-foreground">Attribuer à un collaborateur</summary>
      {collaborators.length === 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-muted">Aucun collaborateur dans cette boutique.</p>
          <Link href="/tableau-de-bord/parametres#equipe" className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-subtle">
            Inviter un collaborateur →
          </Link>
        </div>
      ) : (
        <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
          <input type="hidden" name="card_id" value={cardId} />
          <select name="user_id" defaultValue={currentUserId ?? ""} aria-label="Collaborateur" className="rounded-lg border border-border bg-subtle px-2 py-1.5 text-sm">
            <option value="">Carte de la boutique (personne)</option>
            {collaborators.map((c) => (
              <option key={c.user_id} value={c.user_id}>
                {c.email}
              </option>
            ))}
          </select>
          <button type="submit" disabled={pending} className="rounded-full bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-60">
            {pending ? "…" : "Enregistrer"}
          </button>
        </form>
      )}
      {state?.error && <p className="mt-1 text-error">{state.error}</p>}
      {state?.success && <p className="mt-1 text-success">✓ {state.success}</p>}
    </details>
  );
}
