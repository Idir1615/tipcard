"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

// Rafraîchit les chiffres du tableau de bord dès qu'un nouveau scan est enregistré (1 à 2 s).
// Supabase Realtime + RLS : seuls les scans de l'entreprise du commerçant connecté sont reçus.
// Secours : si le temps réel est coupé, rafraîchissement toutes les 30 s tant que la page est visible.
export function LiveRefresh() {
  const router = useRouter();
  const [live, setLive] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

    // Regroupe les scans rapprochés en un seul rafraîchissement.
    const refresh = () => {
      if (pending.current) return;
      pending.current = setTimeout(() => {
        pending.current = null;
        router.refresh();
      }, 800);
    };

    let channel: ReturnType<typeof supabase.channel> | null = null;
    // Le client Supabase du navigateur est partagé : si le composant est démonté avant la fin de getSession
    // (double montage de React en développement, changement de page), on n'abonne rien. Nom de canal unique :
    // jamais de réutilisation d'un canal déjà abonné (erreur « cannot add callbacks after subscribe() »).
    let cancelled = false;
    // La session (cookie) doit être transmise à Realtime pour que la RLS s'applique.
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`scan-events-${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "scan_events" }, refresh)
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
    });

    const fallback = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 30_000);

    return () => {
      cancelled = true;
      clearInterval(fallback);
      if (pending.current) clearTimeout(pending.current);
      if (channel) supabase.removeChannel(channel);
    };
  }, [router]);

  return (
    <span className="flex items-center gap-1.5 text-xs text-muted" title={live ? "Les chiffres se mettent à jour à chaque scan" : "Mise à jour toutes les 30 secondes"}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-success" : "bg-border"}`} />
      {live ? "En direct" : "Actualisation auto"}
    </span>
  );
}
