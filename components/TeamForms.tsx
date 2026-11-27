"use client";

import { useActionState } from "react";
import { createInvitation, removeTeamMember, revokeInvitation, type FormState } from "@/app/tableau-de-bord/actions";
import { CopyLinkButton } from "@/components/CopyLinkButton";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2 text-sm font-normal";

export function InviteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createInvitation, undefined);
  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm font-medium">
          Email du collègue
          <input name="email" type="email" required maxLength={254} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Rôle
          <select name="role" defaultValue="manager" className={inputClass}>
            <option value="manager">Gestionnaire</option>
            <option value="owner">Propriétaire</option>
          </select>
        </label>
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-background hover:bg-accent-dark disabled:opacity-60">
          {pending ? "Création…" : "Créer l'invitation"}
        </button>
      </form>
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      {state?.success && (
        <div className="rounded-lg bg-subtle p-3 text-sm">
          <p className="text-success">✓ {state.success}</p>
          {state.link && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all text-xs">{state.link}</code>
              <CopyLinkButton url={state.link} label="Copier le lien" />
            </div>
          )}
          <p className="mt-2 text-xs text-muted">Ce lien ne sera plus affiché : copiez-le maintenant (par SMS, WhatsApp ou email).</p>
        </div>
      )}
    </div>
  );
}

function SmallAction({ action, fields, label }: { action: typeof revokeInvitation; fields: Record<string, string>; label: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, undefined);
  return (
    <form action={formAction} className="flex items-center gap-2 text-xs">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" disabled={pending} className="rounded-full border border-border px-3 py-1 hover:border-error hover:text-error disabled:opacity-60">
        {pending ? "…" : label}
      </button>
      {state?.error && <span className="text-error">{state.error}</span>}
    </form>
  );
}

export function RevokeInvitationButton({ invitationId }: { invitationId: string }) {
  return <SmallAction action={revokeInvitation} fields={{ invitation_id: invitationId }} label="Annuler" />;
}

export function RemoveMemberButton({ userId }: { userId: string }) {
  return <SmallAction action={removeTeamMember} fields={{ user_id: userId }} label="Retirer" />;
}
