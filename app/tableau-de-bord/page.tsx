import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSession } from "@/lib/session";
import { getDashboardData } from "@/lib/dashboard-data";
import { formatEvolution } from "@/lib/stats";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Vue d'ensemble — Insidy NFC" };

export default function OverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await connection();
  const now = new Date();
  const [{ organization }, { stores, cards, stats30, scans30ByCard }] = await Promise.all([getSession(), getDashboardData(now)]);
  const activeCards = cards.filter((c) => c.status === "active").length;
  const topCards = cards
    .filter((c) => c.status !== "pending")
    .map((c) => ({ ...c, scans: scans30ByCard.get(c.id) ?? 0 }))
    .sort((a, b) => b.scans - a.scans)
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Bonjour, <em className="text-accent">{organization?.name}</em>
      </h1>

      {stores.length === 0 ? (
        <Step
          title="Ajoutez votre première boutique"
          text="Indiquez son nom et son lien Google « Écrire un avis » (destination par défaut de vos cartes). Vous pourrez ensuite y activer vos cartes, et les faire pointer vers votre site si vous le souhaitez."
          href="/tableau-de-bord/boutiques"
          action="Ajouter une boutique"
        />
      ) : cards.length === 0 ? (
        <Step
          title="Activez votre première carte"
          text="Saisissez le code inscrit au dos de la carte et choisissez la boutique."
          href="/tableau-de-bord/cartes"
          action="Activer une carte"
        />
      ) : null}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label="Scans aujourd'hui" value={stats30.today} />
        <Tile label="Scans sur 30 jours" value={stats30.total} hint={formatEvolution(stats30.evolution)} />
        <Tile label="Cartes actives" value={`${activeCards} / ${cards.length}`} />
        <Tile label="Boutiques" value={stores.length} />
      </div>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-3xl">
            Cartes les plus <em className="text-accent">utilisées</em>
          </h2>
          <Link href="/tableau-de-bord/statistiques" className="text-sm text-muted underline hover:text-foreground">
            Toutes les statistiques
          </Link>
        </div>
        {topCards.length === 0 || topCards[0].scans === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
            Aucun scan sur les 30 derniers jours. Les premiers chiffres apparaîtront dès qu&apos;un client approchera son téléphone d&apos;une carte.
          </p>
        ) : (
          <ol className="mt-6 divide-y divide-border">
            {topCards.map((card, i) => (
              <li key={card.id} className="flex items-center justify-between gap-4 py-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lilas text-sm font-bold">{i + 1}</span>
                  <span className="truncate font-medium">{card.name ?? "Sans nom"}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted">{card.scans} scans</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <p className="text-xs text-muted">Un scan correspond à l&apos;ouverture du lien d&apos;une carte. Ce n&apos;est pas un avis.</p>
    </div>
  );
}

function Step({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-lilas p-6">
      <div className="max-w-lg">
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-1 text-sm">{text}</p>
      </div>
      <Link href={href} className="rounded-full bg-foreground px-5 py-2.5 font-medium text-background hover:opacity-90">
        {action}
      </Link>
    </section>
  );
}

function Tile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
