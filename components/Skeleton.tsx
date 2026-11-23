// Squelettes de chargement : la page garde sa forme pendant que les données arrivent.
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-2xl bg-subtle ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Chargement" className="flex flex-col gap-6">
      <SkeletonBlock className="h-12 w-2/3" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonBlock key={i} className="h-24" />
        ))}
      </div>
      <SkeletonBlock className="h-64" />
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
