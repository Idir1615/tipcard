import { getSession } from "@/lib/session";
import { isGoogleBusinessEnabled } from "@/lib/google-oauth";
import { GOOGLE_ERROR_MESSAGES, listLocations } from "@/lib/google-business";
import { DisconnectGoogleButton, StoreLocationForm } from "@/components/GoogleConnectionForms";

const RESULT_MESSAGES: Record<string, { text: string; ok: boolean }> = {
  ok: { text: "Compte Google connecté. Vos fiches ont été reconnues automatiquement quand c'était possible : vérifiez ci-dessous.", ok: true },
  annule: { text: "Connexion annulée sur l'écran Google.", ok: false },
  erreur: { text: "La connexion à Google n'a pas abouti. Réessayez.", ok: false },
};

// Paramètres → « Compte Google » (admin de l'entreprise) : connecter le compte qui gère les fiches,
// puis relier chaque boutique à sa fiche pour voir et répondre à tous ses avis dans la page « Avis Google ».
export async function GoogleConnectionSection({ result }: { result?: string }) {
  const { supabase, membership } = await getSession();
  if (membership?.role !== "owner") return null;

  const message = result ? RESULT_MESSAGES[result] : undefined;
  const enabled = isGoogleBusinessEnabled();
  const { data: status, error: statusError } = enabled ? await supabase.rpc("google_connection_status").maybeSingle() : { data: null, error: null };
  const connection = status as { connected: boolean; google_email: string | null } | null;

  return (
    <section id="google" className="scroll-mt-6 rounded-2xl border border-border bg-card p-6 md:max-w-3xl">
      <h2 className="text-2xl">Compte Google</h2>
      <p className="mt-1 text-sm text-muted">
        Connectez le compte Google qui gère votre fiche : vous verrez tous vos avis dans « Avis Google », du plus récent au plus ancien, et vous pourrez y répondre sans
        quitter Insidy NFC.
      </p>
      {message && <p className={`mt-3 text-sm ${message.ok ? "text-success" : "text-error"}`}>{message.text}</p>}

      {!enabled || statusError ? (
        <p className="mt-4 rounded-xl bg-subtle p-3 text-sm text-muted">Bientôt disponible.</p>
      ) : !connection?.connected ? (
        <a href="/tableau-de-bord/google/connexion" className="mt-4 inline-block rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90">
          Connecter mon compte Google
        </a>
      ) : (
        <ConnectedPanel email={connection.google_email} />
      )}
    </section>
  );
}

async function ConnectedPanel({ email }: { email: string | null }) {
  const { supabase, organization } = await getSession();
  const [{ data: stores }, locations] = await Promise.all([
    supabase.from("stores").select("id, name, google_location_name").order("name"),
    listLocations(organization!.id),
  ]);

  return (
    <div className="mt-4 flex flex-col gap-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-subtle p-3">
        <p>
          ✓ Connecté{email ? <> avec <strong>{email}</strong></> : ""}
        </p>
        <DisconnectGoogleButton />
      </div>
      {typeof locations === "string" ? (
        <p className="text-muted">{GOOGLE_ERROR_MESSAGES[locations]}</p>
      ) : locations.length === 0 ? (
        <p className="text-muted">Ce compte Google ne gère aucune fiche d&apos;établissement. Connectez le compte propriétaire ou gestionnaire de votre fiche.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {(stores ?? []).map((store) => (
            <li key={store.id as string} className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-medium">{store.name as string}</span>
              <StoreLocationForm storeId={store.id as string} current={(store.google_location_name as string | null) ?? ""} locations={locations} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
