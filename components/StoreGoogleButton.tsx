"use client";

import { useState } from "react";
import type { PlaceDetails } from "@/lib/google-places";
import { GooglePlaceCard } from "@/components/GooglePlaceCard";

// Fiche Google d'une boutique déjà reliée, chargée SEULEMENT au clic (chaque consultation compte dans le quota gratuit).
export function StoreGoogleButton({ placeId }: { placeId: string }) {
  const [place, setPlace] = useState<PlaceDetails | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`/tableau-de-bord/boutiques/google/fiche?${new URLSearchParams({ placeId })}`);
      const body = await response.json();
      if (body.place) setPlace(body.place);
      else setMessage(body.error ?? "Fiche indisponible.");
    } catch {
      setMessage("Connexion impossible. Vérifiez votre connexion internet.");
    } finally {
      setLoading(false);
    }
  }

  if (place) {
    return (
      <div className="mt-4">
        <GooglePlaceCard place={place} />
        <button type="button" onClick={() => setPlace(null)} className="mt-2 text-xs text-muted underline">
          Masquer la fiche Google
        </button>
      </div>
    );
  }
  return (
    <div className="mt-4">
      <button type="button" onClick={load} disabled={loading} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-subtle disabled:opacity-60">
        {loading ? "Chargement…" : "Voir la fiche Google (note et avis)"}
      </button>
      {message && <p className="mt-1 text-xs text-error">{message}</p>}
    </div>
  );
}
