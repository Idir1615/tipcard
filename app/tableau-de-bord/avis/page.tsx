import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { PageSkeleton } from "@/components/Skeleton";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";

export const metadata: Metadata = { title: "Avis Google — Insidy NFC" };

// Page dédiée aux avis Google (séparée des scans : un scan n'est jamais un avis).
export default function ReviewsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Reviews />
    </Suspense>
  );
}

async function Reviews() {
  await connection();
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Vos <em className="text-accent">avis Google</em>
      </h1>
      <GoogleReviewsSection />
    </div>
  );
}
