import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ScanStatsView, PERIODS, type Period } from "@/components/ScanStats";
import { PageSkeleton } from "@/components/Skeleton";
import { DEMO_CARDS, DEMO_PLACE, DEMO_STORES, DEMO_TEAM, demoScanRows } from "@/lib/demo-data";
import { GooglePlaceCard } from "@/components/GooglePlaceCard";

export const metadata: Metadata = {
  title: "Démo — Insidy NFC",
  description: "Découvrez le tableau de bord Insidy NFC avec des données d'exemple.",
};

// Page démo publique : le tableau de bord avec des données FICTIVES, pour les prospects.
export default function DemoPage({ searchParams }: PageProps<"/demo">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="font-display text-3xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/tarifs" className="hover:text-accent">Tarifs</Link>
          <Link href="/inscription" className="rounded-full bg-accent px-5 py-2.5 font-medium text-foreground hover:bg-accent-dark">
            Créer mon espace
          </Link>
        </nav>
      </header>
      <p role="note" className="rounded-xl border border-dashed border-border bg-subtle p-4 text-sm">
        <strong>Démonstration</strong> : chiffres fictifs d&apos;une boulangerie avec 2 boutiques et 5 cartes. Voici ce que vous verrez
        dans votre espace, avec vos vrais scans.
      </p>
      <Suspense fallback={<PageSkeleton />}>
        <Demo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Demo({ searchParams }: { searchParams: PageProps<"/demo">["searchParams"] }) {
  await connection();
  const { periode } = await searchParams;
  const period: Period = typeof periode === "string" && periode in PERIODS ? (periode as Period) : "30";
  const now = new Date();
  return (
    <>
      <ScanStatsView period={period} now={now} rows={demoScanRows(now)} cards={DEMO_CARDS} stores={DEMO_STORES} team={DEMO_TEAM} basePath="/demo" />
      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-3xl">
          Vos <em className="text-accent">avis Google</em>
        </h2>
        <p className="mt-2 mb-4 text-sm text-muted">
          Dans votre espace, une page « Avis Google » réunit tous les avis de votre fiche : note, répartition des étoiles, objectifs du mois,
          avis à répondre et réponses types. Ci-dessous : un exemple fictif.
        </p>
        <GooglePlaceCard place={DEMO_PLACE} demo />
      </section>
    </>
  );
}
