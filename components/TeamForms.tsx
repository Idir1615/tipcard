"use client";

import { useActionState, useState } from "react";
import { createInvitation, removeTeamMember, revokeInvitation, setMemberRole, type FormState } from "@/app/tableau-de-bord/actions";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { ROLE_LABELS, type Role } from "@/lib/roles";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2 text-sm font-normal";
type Store = { id: string; name: string };

export function InviteForm({ roles, stores }: { roles: Role[]; stores: Store[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createInvitation, undefined);
  const [role, setRole] = useState<Role>(roles.includes("collaborator") ? "collaborator" : roles[0]);

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm font-medium">
          Email
          <input name="email" type="email" required maxLength={254} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Rôle
          <select name="role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={inputClass}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
        {role !== "owner" && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            Boutique
            <select name="store_id" required className={inputClass}>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-foreground hover:bg-accent-dark disabled:opacity-60">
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

// Changer le rôle et la boutique d'un membre (admin de l'organisation).
export function MemberRoleForm({ userId, role, storeId, stores }: { userId: string; role: Role; storeId: string | null; stores: Store[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setMemberRole, undefined);
  const [selectedRole, setSelectedRole] = useState<Role>(role);
  return (
    <details className="text-xs">
      <summary className="cursor-pointer rounded-full border border-border px-3 py-1 hover:bg-subtle">Modifier le rôle</summary>
      <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
        <input type="hidden" name="user_id" value={userId} />
        <select name="role" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value as Role)} aria-label="Rôle" className={inputClass}>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        {selectedRole !== "owner" && (
          <select name="store_id" defaultValue={storeId ?? ""} required aria-label="Boutique" className={inputClass}>
            <option value="" disabled>
              Choisir la boutique
            </option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
        <button type="submit" disabled={pending} className="rounded-full bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-60">
          {pending ? "…" : "Enregistrer"}
        </button>
      </form>
      {state?.error && <p className="mt-1 text-error">{state.error}</p>}
      {state?.success && <p className="mt-1 text-success">✓ {state.success}</p>}
    </details>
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
