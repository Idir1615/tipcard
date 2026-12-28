import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ScanStats, PERIODS, type Period } from "@/components/ScanStats";
import { PageSkeleton } from "@/components/Skeleton";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";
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
      <GoogleReviewsSection />
    </div>
  );
}
