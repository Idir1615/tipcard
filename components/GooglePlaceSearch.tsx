"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createStoreFromPlace, linkStoreToPlace, type FormState } from "@/app/tableau-de-bord/actions";
import type { PlaceDetails, PlaceSuggestion } from "@/lib/google-places";
import { GooglePlaceCard } from "@/components/GooglePlaceCard";

const inputClass = "w-full rounded-lg border border-border bg-subtle px-3 py-2.5 text-sm";

// Recherche d'un établissement Google, puis association à une nouvelle boutique
// (ou, avec storeId, à une boutique existante ajoutée à la main).
// Économie (gratuité) : 3 caractères minimum, 400 ms d'attente entre les frappes, un jeton de session par recherche
// (les suggestions deviennent gratuites quand la recherche se termine par la fiche).
export function GooglePlaceSearch({ storeId }: { storeId?: string } = {}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [place, setPlace] = useState<PlaceDetails | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const session = useRef<string>("");
  const [state, action, pending] = useActionState<FormState, FormData>(storeId ? linkStoreToPlace : createStoreFromPlace, undefined);

  // Nouvelle recherche = nouveau jeton de session (un jeton ne sert qu'une fois).
  const newSession = () => {
    session.current = crypto.randomUUID();
  };
  useEffect(newSession, []);

  useEffect(() => {
    if (place || query.trim().length < 3) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/tableau-de-bord/boutiques/google/suggestions?${new URLSearchParams({ q: query.trim(), session: session.current })}`);
        const body = await response.json();
        setSuggestions(body.suggestions ?? []);
        setMessage(body.error ?? null);
      } catch {
        setMessage("Connexion impossible. Vérifiez votre connexion internet.");
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [query, place]);

  async function select(suggestion: PlaceSuggestion) {
    setLoading(true);
    setSuggestions([]);
    try {
      const response = await fetch(`/tableau-de-bord/boutiques/google/fiche?${new URLSearchParams({ placeId: suggestion.placeId, session: session.current })}`);
      const body = await response.json();
      if (body.place) {
        setPlace(body.place);
        setMessage(null);
      } else {
        setMessage(body.error ?? "Fiche indisponible.");
      }
    } catch {
      setMessage("Connexion impossible. Vérifiez votre connexion internet.");
    } finally {
      setLoading(false);
      newSession(); // la session s'est terminée avec la fiche
    }
  }

  function reset() {
    setPlace(null);
    setQuery("");
    setMessage(null);
    newSession();
  }

  // Suggestions affichées seulement si la saisie est assez longue (pas d'appel en dessous de 3 caractères).
  const visibleSuggestions = query.trim().length >= 3 ? suggestions : [];

  if (place) {
    return (
      <div className="flex flex-col gap-4">
        <GooglePlaceCard place={place} />
        {state?.success ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <p className="text-success">✓ {state.success}</p>
            {!storeId && (
              <button type="button" onClick={reset} className="underline">
                Ajouter une autre boutique
              </button>
            )}
          </div>
        ) : (
          <form action={action} className="flex flex-col gap-3">
            <input type="hidden" name="place_id" value={place.placeId} />
            {storeId ? (
              <input type="hidden" name="store_id" value={storeId} />
            ) : (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Nom de la boutique dans Insidy (vous pouvez le modifier)
                <input name="name" required maxLength={120} defaultValue={place.name} className={inputClass} />
              </label>
            )}
            {state?.error && <p className="text-sm text-error">{state.error}</p>}
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={pending} className="rounded-full bg-accent px-5 py-2.5 font-medium text-foreground hover:bg-accent-dark disabled:opacity-60">
                {pending ? "Patientez…" : storeId ? "Relier ma boutique à cet établissement" : "Associer cet établissement"}
              </button>
              <button type="button" onClick={reset} className="rounded-full border border-border px-5 py-2.5 hover:bg-subtle">
                Ce n&apos;est pas le bon
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Nom ou adresse de votre établissement
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ex. : MBS Design Paris"
          autoComplete="off"
          maxLength={100}
          className={inputClass}
        />
      </label>
      {loading && <p className="text-xs text-muted">Recherche…</p>}
      {message && <p className="text-sm text-error">{message}</p>}
      {visibleSuggestions.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card" role="listbox" aria-label="Établissements trouvés">
          {visibleSuggestions.map((s) => (
            <li key={s.placeId}>
              <button type="button" onClick={() => select(s)} className="w-full px-4 py-3 text-left hover:bg-subtle">
                <span className="block font-medium">{s.name}</span>
                <span className="block text-xs text-muted">{s.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">Résultats fournis par Google.</p>
    </div>
  );
}
