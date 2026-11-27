"use client";

import { useActionState } from "react";
import { acceptInvitation, type InvitationState } from "@/app/invitation/actions";

export function AcceptInvitationForm({ token, organizationName }: { token: string; organizationName: string }) {
  const [state, action, pending] = useActionState<InvitationState, FormData>(acceptInvitation, undefined);
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      {state?.error && <p className="text-sm text-error">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-3 font-medium text-background hover:bg-accent-dark disabled:opacity-60">
        {pending ? "Patientez…" : `Rejoindre ${organizationName}`}
      </button>
    </form>
  );
}
