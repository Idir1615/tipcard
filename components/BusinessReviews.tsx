import { GOOGLE_ERROR_MESSAGES, getAllReviewsCached, getLocationLogo } from "@/lib/google-business";
import { StoreLogo } from "@/components/StoreLogo";
import { isRecent, ratingDistribution, reviewGoals } from "@/lib/engagement";
import { ReviewsList } from "@/components/ReviewsList";
import { Stars } from "@/components/Stars";

// Tous les avis d'une fiche (API Google Business Profile) avec les objectifs du mois et le filtre « Sans réponse ».
// Rien n'est enregistré chez Insidy : lecture en direct chez Google à chaque affichage.
export async function BusinessReviews({
  organizationId,
  storeName,
  locationName,
  canReply,
}: {
  organizationId: string;
  storeName: string;
  locationName: string;
  canReply: boolean;
}) {
  const [page, logo] = await Promise.all([getAllReviewsCached(organizationId, locationName), getLocationLogo(organizationId, locationName)]);
  const now = new Date();
  const goals = typeof page === "string" ? null : reviewGoals(page.reviews, now);
  // Avis de moins de 7 jours (étiquette « Nouveau »), calculés ici pour que l'heure soit celle du serveur.
  const recent = typeof page === "string" ? [] : page.reviews.filter((r) => isRecent(r.createdAt, now)).map((r) => r.name);
  const atLeast = typeof page !== "string" && !page.complete ? "au moins " : "";

  return (
    <article className="rounded-2xl border border-border bg-background p-5 text-sm lg:col-span-2">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <StoreLogo src={logo} name={storeName} size={48} />
          <h3 className="truncate text-lg font-bold">{storeName}</h3>
        </div>
        {typeof page !== "string" && page.average !== null && (
          <p className="flex items-center gap-2">
            <span className="text-3xl font-bold tabular-nums">{page.average.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
            <Stars value={page.average} />
            <span className="text-muted">({page.total.toLocaleString("fr-FR")} avis Google)</span>
          </p>
        )}
      </header>

      {typeof page === "string" ? (
        <p className="mt-4 rounded-xl bg-subtle p-3 text-muted">{GOOGLE_ERROR_MESSAGES[page]}</p>
      ) : page.reviews.length === 0 ? (
        <p className="mt-4 text-muted">Pas encore d&apos;avis sur cette fiche.</p>
      ) : (
        <>
          <Distribution reviews={page.reviews} complete={page.complete} />
          {goals && <Goals goals={goals} atLeast={atLeast} />}
          <ReviewsList reviews={page.reviews} canReply={canReply} storeName={storeName} recent={recent} />
        </>
      )}

      <footer className="mt-5 border-t border-border pt-3 text-xs text-muted">Source : Google Business Profile. Vos réponses sont publiées sur Google.</footer>
    </article>
  );
}

// Répartition des notes, comme sur Google : une barre par nombre d'étoiles.
function Distribution({ reviews, complete }: { reviews: { rating: number | null }[]; complete: boolean }) {
  const rows = ratingDistribution(reviews);
  return (
    <section className="mt-5 border-t border-border pt-4" aria-label="Répartition des notes">
      <ul className="flex flex-col gap-1.5">
        {rows.map((row) => (
          <li key={row.stars} className="flex items-center gap-3 text-xs">
            <span className="w-8 shrink-0 tabular-nums">
              {row.stars} <span className="text-accent">★</span>
            </span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-subtle">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${row.percent}%` }} />
            </span>
            <span className="w-16 shrink-0 text-right tabular-nums text-muted">
              {row.count} · {row.percent} %
            </span>
          </li>
        ))}
      </ul>
      {!complete && <p className="mt-1 text-xs text-muted">Calculé sur les {reviews.length} avis les plus récents.</p>}
    </section>
  );
}

function Goals({ goals, atLeast }: { goals: ReturnType<typeof reviewGoals>; atLeast: string }) {
  const { last30, previous30, unanswered, responseRate } = goals;
  const trend = last30 > previous30 ? "up" : last30 < previous30 ? "down" : "same";
  return (
    <section className="mt-5 border-t border-border pt-4">
      <h4 className="font-bold">Vos objectifs</h4>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-subtle p-4">
          <p className="text-xs text-muted">Avis reçus · 30 derniers jours</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums">{last30}</span>
            {trend === "up" && <span className="text-xs font-medium text-success">↑ en hausse</span>}
            {trend === "down" && <span className="text-xs font-medium text-muted">↓ en baisse</span>}
          </p>
          <p className="mt-1 text-xs text-muted">
            contre {previous30} les 30 jours d&apos;avant. Objectif : faire mieux que le mois précédent.
          </p>
        </div>

        <div className="rounded-xl bg-subtle p-4">
          <p className="text-xs text-muted">Avis sans réponse</p>
          {unanswered === 0 ? (
            <p className="mt-1 text-lg font-bold text-success">✓ Objectif atteint : 100 % de réponses</p>
          ) : (
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {atLeast && <span className="text-sm font-normal text-muted">{atLeast}</span>}
              {unanswered}
            </p>
          )}
          {responseRate !== null && (
            <>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-border"
                role="progressbar"
                aria-valuenow={responseRate}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Taux de réponse aux avis"
              >
                <div className="h-full rounded-full bg-accent" style={{ width: `${responseRate}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">Taux de réponse : {responseRate} % · objectif 100 %</p>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">
        Répondre à chaque avis, même en une phrase, montre aux clients que vous êtes à l&apos;écoute et aide votre visibilité sur Google.
      </p>
    </section>
  );
}
