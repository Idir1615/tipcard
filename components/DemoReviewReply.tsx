"use client";

import { useState } from "react";

// Page démo uniquement : montre à quoi ressemblera « Répondre à un avis » depuis le site.
// Rien n'est envoyé (ni à Google, ni à notre base) : la réponse reste dans le navigateur.
// En vrai, il faudra l'API Google Business Profile (connexion du compte Google du commerçant).
export function DemoReviewReply({ authorName }: { authorName: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState<string | null>(null);

  if (reply) {
    return (
      <div className="mt-2 rounded-xl border-l-2 border-accent bg-subtle px-3 py-2">
        <p className="text-xs font-medium">
          Réponse du propriétaire <span className="font-normal text-muted">· à l&apos;instant</span>
        </p>
        <p className="mt-1 whitespace-pre-line">{reply}</p>
        <button type="button" onClick={() => { setDraft(reply); setReply(null); setOpen(true); }} className="mt-1 text-xs text-muted underline hover:text-foreground">
          Modifier
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2 text-xs font-medium underline hover:text-accent">
        Répondre
      </button>
    );
  }

  return (
    <form
      className="mt-2 flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) setReply(draft.trim());
      }}
    >
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={1000}
        rows={3}
        autoFocus
        placeholder={`Votre réponse à ${authorName}…`}
        className="rounded-lg border border-border bg-card px-3 py-2 text-base font-normal sm:text-sm"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={!draft.trim()} className="rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background hover:opacity-90 disabled:opacity-60">
          Publier la réponse
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-border px-4 py-1.5 text-xs hover:bg-subtle">
          Annuler
        </button>
        <span className="text-xs text-muted">Démo : rien n&apos;est envoyé.</span>
      </div>
    </form>
  );
}
