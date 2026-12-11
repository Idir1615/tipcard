import { GOOGLE_ERROR_MESSAGES, listReviews } from "@/lib/google-business";
import { ReviewReply } from "@/components/ReviewReply";

// Tous les avis d'une fiche (API Google Business Profile), du plus récent au plus ancien, avec réponses.
// Même présentation que la fiche de la démo. Rien n'est enregistré chez Insidy : lecture en direct chez Google.
function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span aria-label={`${value.toLocaleString("fr-FR")} sur 5`} className="text-accent">
      {"★".repeat(full)}
      <span className="text-border">{"★".repeat(5 - full)}</span>
    </span>
  );
}

const formatDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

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
  const page = await listReviews(organizationId, locationName);

  return (
    <article className="rounded-2xl border border-border bg-background p-5 text-sm lg:col-span-2">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-lg font-bold">{storeName}</h3>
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
        <section className="mt-5 border-t border-border pt-4">
          <h4 className="font-bold">Derniers avis</h4>
          <p className="text-xs text-muted">Du plus récent au plus ancien ({page.reviews.length} affichés).</p>
          <ul className="mt-3 flex flex-col gap-4">
            {page.reviews.map((review) => (
              <li key={review.name} className="flex gap-3">
                {review.photo ? (
                  // Photo de l'auteur servie par Google.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={review.photo} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lilas font-bold">
                    {review.author.charAt(0)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p>
                    <span className="font-medium">{review.author}</span> {review.rating !== null && <Stars value={review.rating} />}{" "}
                    <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                  </p>
                  {review.text && <p className="mt-1 whitespace-pre-line text-muted">{review.text}</p>}
                  <ReviewReply reviewName={review.name} authorName={review.author} reply={review.reply?.text ?? null} canReply={canReply} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-5 border-t border-border pt-3 text-xs text-muted">Source : Google Business Profile. Vos réponses sont publiées sur Google.</footer>
    </article>
  );
}
