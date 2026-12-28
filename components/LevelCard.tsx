import { createClient } from "@/lib/supabase/server";
import { LEVELS, levelFor } from "@/lib/engagement";

// Niveau de l'établissement, calculé sur le nombre total de SCANS (nos données, pas des avis).
// La RLS limite le comptage à ce que l'utilisateur peut voir (sa boutique, ses cartes).
export async function LevelCard() {
  const supabase = await createClient();
  const { count, error } = await supabase.from("scan_events").select("id", { count: "exact", head: true });
  if (error) return null;
  return <LevelView info={levelFor(count ?? 0)} />;
}

export function LevelView({ info }: { info: ReturnType<typeof levelFor> }) {
  const percent = Math.round(info.progress * 100);
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Votre niveau</p>
          <h2 className="mt-1 text-3xl">
            Niveau {info.level} · <em className="text-accent">{info.name}</em>
          </h2>
        </div>
        <p className="text-sm text-muted">
          <span className="text-2xl font-bold tabular-nums text-foreground">{info.scans.toLocaleString("fr-FR")}</span> scans au total
        </p>
      </div>

      <div
        className="mt-4 h-3 overflow-hidden rounded-full bg-subtle"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progression vers le niveau suivant"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm">
        {info.next ? (
          <>
            Plus que <strong className="tabular-nums">{info.remaining.toLocaleString("fr-FR")}</strong> scan{info.remaining > 1 ? "s" : ""} avant le
            niveau {info.next.level} « {info.next.name} ».
          </>
        ) : (
          <>Niveau maximum atteint. Bravo à toute l&apos;équipe !</>
        )}
      </p>

      <ol className="mt-4 grid grid-cols-3 gap-2 text-xs sm:grid-cols-6" aria-label="Paliers">
        {LEVELS.map((l) => {
          const reached = info.level >= l.level;
          return (
            <li
              key={l.level}
              aria-current={info.level === l.level ? "step" : undefined}
              className={`rounded-xl border px-2 py-2 text-center ${
                info.level === l.level ? "border-accent bg-background font-medium" : reached ? "border-border bg-subtle" : "border-border text-muted"
              }`}
            >
              <span className="block font-bold">{reached ? "✓ " : ""}Niv. {l.level}</span>
              <span className="block">{l.name}</span>
              <span className="block text-muted">{l.min.toLocaleString("fr-FR")} scans</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">
        Calculé sur les scans de vos cartes (13 derniers mois). Un scan n&apos;est pas un avis : vos avis Google sont plus bas.
      </p>
    </section>
  );
}
