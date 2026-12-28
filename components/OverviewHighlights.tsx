import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { isGoogleBusinessEnabled } from "@/lib/google-oauth";
import { getAllReviewsCached, getLocationLogo } from "@/lib/google-business";
import { levelFor, reviewGoals } from "@/lib/engagement";
import { StoreLogo } from "@/components/StoreLogo";
import { Stars } from "@/components/Stars";

// Vue d'ensemble : le niveau (scans) et les avis Google (en direct) en un coup d'œil, côte à côte mais séparés.
export function OverviewHighlights() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Suspense fallback={<HighlightSkeleton />}>
        <LevelHighlight />
      </Suspense>
      <Suspense fallback={<HighlightSkeleton />}>
        <ReviewsHighlight />
      </Suspense>
    </div>
  );
}

function HighlightSkeleton() {
  return <div aria-hidden className="h-44 animate-pulse rounded-2xl border border-border bg-card" />;
}

async function LevelHighlight() {
  const supabase = await createClient();
  const { count, error } = await supabase.from("scan_events").select("id", { count: "exact", head: true });
  if (error) return null;
  const info = levelFor(count ?? 0);
  return (
    <Link href="/tableau-de-bord/statistiques" className="flex flex-col rounded-2xl border border-border bg-card p-6 hover:bg-subtle">
      <span className="text-sm text-muted">Votre niveau</span>
      <span className="mt-1 text-2xl">
        Niveau {info.level} · <em className="text-accent">{info.name}</em>
      </span>
      <span className="mt-4 block h-2.5 overflow-hidden rounded-full bg-subtle" aria-hidden>
        <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round(info.progress * 100)}%` }} />
      </span>
      <span className="mt-2 text-sm">
        {info.next ? (
          <>
            Plus que <strong className="tabular-nums">{info.remaining.toLocaleString("fr-FR")}</strong> scans avant « {info.next.name} ».
          </>
        ) : (
          "Niveau maximum atteint. Bravo !"
        )}
      </span>
      <span className="mt-auto pt-4 text-xs text-muted">{info.scans.toLocaleString("fr-FR")} scans au total · Voir mon niveau →</span>
    </Link>
  );
}

async function ReviewsHighlight() {
  if (!isGoogleBusinessEnabled()) return null;
  const { supabase, organization, membership } = await getSession();
  if (!organization) return null;
  const [{ data: connection }, { data: stores }] = await Promise.all([
    supabase.rpc("google_connection_status").maybeSingle(),
    supabase.from("stores").select("id, name, google_location_name").not("google_location_name", "is", null).order("name"),
  ]);
  const connected = Boolean((connection as { connected?: boolean } | null)?.connected);

  if (!connected || !stores?.length) {
    return (
      <Link
        href={membership?.role === "owner" ? "/tableau-de-bord/parametres#google" : "/tableau-de-bord/avis"}
        className="flex flex-col justify-center rounded-2xl border border-dashed border-border bg-card p-6 hover:bg-subtle"
      >
        <span className="text-2xl">
          Vos <em className="text-accent">avis Google</em>
        </span>
        <span className="mt-2 text-sm text-muted">
          {membership?.role === "owner"
            ? "Connectez votre compte Google pour voir tous vos avis ici et y répondre. →"
            : "Voir vos avis Google →"}
        </span>
      </Link>
    );
  }

  // Jusqu'à 3 boutiques reliées à leur fiche (une seule pour la plupart des commerçants).
  const rows = await Promise.all(
    stores.slice(0, 3).map(async (store) => {
      const location = store.google_location_name as string;
      const [page, logo] = await Promise.all([getAllReviewsCached(organization.id, location), getLocationLogo(organization.id, location)]);
      return { name: store.name as string, logo, page };
    }),
  );
  const toAnswer = rows.reduce((n, r) => n + (typeof r.page === "string" ? 0 : reviewGoals(r.page.reviews, new Date()).unanswered), 0);

  return (
    <Link href="/tableau-de-bord/avis" className="flex flex-col rounded-2xl border border-border bg-card p-6 hover:bg-subtle">
      <span className="text-sm text-muted">Vos avis Google</span>
      <ul className="mt-2 flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-3">
            <StoreLogo src={row.logo} name={row.name} size={36} />
            <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
            {typeof row.page !== "string" && row.page.average !== null ? (
              <span className="flex shrink-0 items-center gap-1.5 text-sm">
                <span className="text-xl font-bold tabular-nums">
                  {row.page.average.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                </span>
                <Stars value={row.page.average} />
                <span className="text-muted">({row.page.total})</span>
              </span>
            ) : (
              <span className="text-xs text-muted">indisponible</span>
            )}
          </li>
        ))}
      </ul>
      <span className="mt-auto pt-4">
        {toAnswer > 0 ? (
          <span className="inline-block rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-background">
            {toAnswer} avis à répondre →
          </span>
        ) : (
          <span className="text-sm text-success">✓ Tous vos avis ont une réponse</span>
        )}
      </span>
    </Link>
  );
}
