"use client";

import { useActionState, useEffect, useState } from "react";
import { createQuickLogin, type QuickLoginState } from "@/app/tableau-de-bord/actions";

// « Me connecter sur mon téléphone » : affiche un QR qui connecte directement le téléphone (5 min, une fois).
// Le QR n'apparaît qu'après un clic : jamais affiché en permanence à l'écran.
export function QuickLoginQr() {
  const [state, action, pending] = useActionState<QuickLoginState, FormData>(createQuickLogin, undefined);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!state?.expiresAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [state?.expiresAt]);

  const remaining = state?.expiresAt ? Math.max(0, Math.round((state.expiresAt - now) / 1000)) : 0;
  const showQr = state?.qr && remaining > 0;

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {showQr ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} alt="QR code de connexion sur votre téléphone" width={160} height={160} className="rounded-lg border border-border" />
          <p className="max-w-48 text-xs text-muted">
            Visez-le avec l&apos;appareil photo du téléphone : vous serez connecté directement. Valable{" "}
            <strong className="text-foreground tabular-nums">
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </strong>
            , une seule fois. Ne le montrez à personne.
          </p>
        </>
      ) : (
        <form action={action} className="flex flex-col items-center gap-2">
          <button type="submit" disabled={pending} className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-60">
            {pending ? "Patientez…" : state?.qr ? "Nouveau QR de connexion" : "Me connecter sur mon téléphone"}
          </button>
          <p className="max-w-48 text-xs text-muted">{state?.qr ? "Le QR a expiré." : "Affiche un QR code qui vous connecte sur le téléphone, sans mot de passe."}</p>
        </form>
      )}
      {state?.error && <p className="max-w-48 text-xs text-error">{state.error}</p>}
    </div>
  );
}
