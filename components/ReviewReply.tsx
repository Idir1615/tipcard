"use client";

import { useActionState, useState } from "react";
import { replyGoogleReview, type FormState } from "@/app/tableau-de-bord/actions";

// Répondre à un avis Google (réponse PUBLIÉE sur Google, visible par tous). Même visuel que la démo.
export function ReviewReply({ reviewName, authorName, reply, canReply }: { reviewName: string; authorName: string; reply: string | null; canReply: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(replyGoogleReview, undefined);
  const [open, setOpen] = useState(false);

  // Réponse publiée : on referme le formulaire (ajustement pendant le rendu, sans effet).
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.success) setOpen(false);
  }

  if (reply && !open) {
    return (
      <div className="mt-2 rounded-xl border-l-2 border-accent bg-subtle px-3 py-2">
        <p className="text-xs font-medium">Réponse du propriétaire</p>
        <p className="mt-1 whitespace-pre-line">{reply}</p>
        {canReply && (
          <div className="mt-1 flex gap-3 text-xs">
            <button type="button" onClick={() => setOpen(true)} className="text-muted underline hover:text-foreground">
              Modifier
            </button>
            <form action={action}>
              <input type="hidden" name="review_name" value={reviewName} />
              <input type="hidden" name="delete" value="true" />
              <button type="submit" disabled={pending} className="text-muted underline hover:text-error">
                Supprimer
              </button>
            </form>
          </div>
        )}
        {state?.error && <p className="mt-1 text-xs text-error">{state.error}</p>}
      </div>
    );
  }

  if (!canReply) return null;
  if (!open) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className="mt-2 text-xs font-medium underline hover:text-accent">
          Répondre
        </button>
        {state?.success && <p className="mt-1 text-xs text-success">✓ {state.success}</p>}
      </>
    );
  }

  return (
    <form action={action} className="mt-2 flex flex-col gap-2">
      <input type="hidden" name="review_name" value={reviewName} />
      <textarea
        name="reply"
        defaultValue={reply ?? ""}
        maxLength={4000}
        rows={3}
        required
        autoFocus
        placeholder={`Votre réponse à ${authorName}…`}
        className="rounded-lg border border-border bg-card px-3 py-2 text-base font-normal sm:text-sm"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className="rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background hover:opacity-90 disabled:opacity-60">
          {pending ? "Publication…" : "Publier sur Google"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-border px-4 py-1.5 text-xs hover:bg-subtle">
          Annuler
        </button>
        <span className="text-xs text-muted">Visible publiquement sur Google.</span>
      </div>
      {state?.error && <p className="text-xs text-error">{state.error}</p>}
    </form>
  );
}
