import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ScanStats, PERIODS, type Period } from "@/components/ScanStats";
import { PageSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";
import { LevelCard } from "@/components/LevelCard";

export const metadata: Metadata = { title: "Statistiques — Insidy NFC" };

export default function StatsPage({ searchParams }: PageProps<"/tableau-de-bord/statistiques">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Stats searchParams={searchParams} />
    </Suspense>
  );
}

async function Stats({ searchParams }: { searchParams: PageProps<"/tableau-de-bord/statistiques">["searchParams"] }) {
  await connection();
  const { periode } = await searchParams;
  const period: Period = typeof periode === "string" && periode in PERIODS ? (periode as Period) : "30";
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-5xl">
          <em className="text-accent">Statistiques</em>
        </h1>
        <PrintButton />
      </div>
      <LevelCard />
      <ScanStats period={period} now={new Date()} />
      {/* Les avis Google ont leur propre page : un scan n'est jamais un avis. */}
      <Link
        href="/tableau-de-bord/avis"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-6 hover:bg-subtle"
      >
        <span>
          <span className="block text-2xl">
            Vos <em className="text-accent">avis Google</em>
          </span>
          <span className="mt-1 block text-sm text-muted">Note, objectifs du mois et réponses à vos avis.</span>
        </span>
        <span className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background">Voir mes avis →</span>
      </Link>
    </div>
  );
}
