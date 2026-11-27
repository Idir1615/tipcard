"use client";

import { useActionState, useState } from "react";
import { requestDomain, setCardDestination, type FormState } from "@/app/tableau-de-bord/actions";

const inputClass = "rounded-lg border border-border bg-subtle px-3 py-2 text-sm font-normal";

function Messages({ state }: { state: FormState }) {
  return (
    <p aria-live="polite" className="text-xs">
      {state?.error && <span className="text-error">{state.error}</span>}
      {state?.success && <span className="text-success">✓ {state.success}</span>}
    </p>
  );
}

export function RequestDomainForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestDomain, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm font-medium">
          Adresse du site
          <input name="domain" required maxLength={253} placeholder="Ex. : mbdesign.fr" className={inputClass} />
        </label>
        <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-foreground hover:bg-accent-dark disabled:opacity-60">
          {pending ? "Envoi…" : "Envoyer pour validation"}
        </button>
      </div>
      <Messages state={state} />
    </form>
  );
}

// Choix de la destination d'une carte : avis Google de la boutique, ou page d'un site validé.
export function CardDestinationForm({
  cardId,
  currentType,
  currentUrl,
  approvedDomains,
}: {
  cardId: string;
  currentType: "google_review" | "website";
  currentUrl: string | null;
  approvedDomains: string[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(setCardDestination, undefined);
  const [type, setType] = useState(currentType);

  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted hover:text-foreground">Changer la destination</summary>
      <form action={action} className="mt-2 flex flex-col gap-2">
        <input type="hidden" name="card_id" value={cardId} />
        <label className="flex items-center gap-2">
          <input type="radio" name="destination_type" value="google_review" checked={type === "google_review"} onChange={() => setType("google_review")} />
          Avis Google de la boutique
        </label>
        <label className={`flex items-center gap-2 ${approvedDomains.length ? "" : "text-muted"}`}>
          <input
            type="radio"
            name="destination_type"
            value="website"
            checked={type === "website"}
            disabled={approvedDomains.length === 0}
            onChange={() => setType("website")}
          />
          Une page de votre site
        </label>
        {approvedDomains.length === 0 && <p className="text-muted">Déclarez d&apos;abord votre site dans « Mes boutiques » : il doit être validé par Insidy.</p>}
        {type === "website" && (
          <>
            <input
              name="destination_url"
              type="url"
              required
              defaultValue={currentUrl ?? `https://${approvedDomains[0] ?? ""}/`}
              className={inputClass}
              aria-label="Adresse de la page"
            />
            <p className="text-muted">Sites validés : {approvedDomains.join(", ")}</p>
          </>
        )}
        <button type="submit" disabled={pending} className="self-start rounded-full bg-foreground px-4 py-1.5 font-medium text-background disabled:opacity-60">
          {pending ? "…" : "Enregistrer"}
        </button>
        <Messages state={state} />
      </form>
    </details>
  );
}
