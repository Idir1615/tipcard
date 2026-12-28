import type { PlaceDetails } from "@/lib/google-places";
import { DemoReviewReply } from "@/components/DemoReviewReply";

// Fiche Google d'un établissement, avec les attributions exigées par Google :
// auteur de chaque avis (nom, photo, lien) et mention « Google Maps ». Ces avis viennent de Google :
// ils n'ont aucun lien avec les scans des cartes.
function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span aria-label={`${value.toLocaleString("fr-FR")} sur 5`} className="text-accent">
      {"★".repeat(full)}
      <span className="text-border">{"★".repeat(5 - full)}</span>
    </span>
  );
}

// demo : page démo publique, données FICTIVES clairement signalées (jamais présentées comme de vrais avis Google).
export function GooglePlaceCard({ place, demo = false }: { place: PlaceDetails; demo?: boolean }) {
  return (
    <article className="rounded-2xl border border-border bg-background p-5 text-sm">
      <header>
        <h3 className="text-lg font-bold">{place.name}</h3>
        {place.address && <p className="text-muted">{place.address}</p>}
      </header>

      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
        {place.rating !== null ? (
          <p className="flex items-center gap-2">
            <span className="text-3xl font-bold tabular-nums">{place.rating.toLocaleString("fr-FR", { minimumFractionDigits: 1 })}</span>
            <Stars value={place.rating} />
            <span className="text-muted">({place.ratingCount.toLocaleString("fr-FR")} avis{demo ? "" : " Google"})</span>
          </p>
        ) : (
          <p className="text-muted">Pas encore d&apos;avis sur Google.</p>
        )}
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {place.website && (
          <div>
            <dt className="text-xs text-muted">Site</dt>
            <dd className="truncate">
              <a href={place.website} target="_blank" rel="noopener noreferrer" className="underline">
                {place.website.replace(/^https:\/\/(www\.)?/, "")}
              </a>
            </dd>
          </div>
        )}
        {place.phone && (
          <div>
            <dt className="text-xs text-muted">Téléphone</dt>
            <dd>{place.phone}</dd>
          </div>
        )}
        {place.openingHours.length > 0 && (
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted">Horaires</dt>
            <dd>
              <ul className="mt-1 grid gap-x-6 text-xs sm:grid-cols-2">
                {place.openingHours.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>

      {place.reviews.length > 0 && (
        <section className="mt-5 border-t border-border pt-4">
          <h4 className="font-bold">Avis récents</h4>
          <p className="text-xs text-muted">{demo ? "Avis fictifs d'exemple. Essayez « Répondre » : dans votre espace, vous répondez à vos avis Google sans quitter Insidy, avec des réponses types." : "Sélection de Google (5 avis au maximum, triés par pertinence)."}</p>
          <ul className="mt-3 flex flex-col gap-4">
            {place.reviews.map((review, i) => (
              <li key={`${review.author.name}-${i}`} className="flex gap-3">
                {review.author.photoUri ? (
                  // Photo de l'auteur servie par Google (attribution obligatoire).
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={review.author.photoUri} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lilas font-bold">
                    {review.author.name.charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                  <p>
                    {review.author.uri ? (
                      <a href={review.author.uri} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                        {review.author.name}
                      </a>
                    ) : (
                      <span className="font-medium">{review.author.name}</span>
                    )}{" "}
                    {review.rating !== null && <Stars value={review.rating} />} <span className="text-xs text-muted">{review.relativeTime}</span>
                  </p>
                  {review.text && <p className="mt-1 whitespace-pre-line text-muted">{review.text}</p>}
                  {demo && <DemoReviewReply authorName={review.author.name} />}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
        <span>{demo ? "Exemple fictif. Dans votre espace, ces informations viennent de Google Maps." : "Source : Google Maps"}</span>
        {place.googleMapsUri && (
          <a href={place.googleMapsUri} target="_blank" rel="noopener noreferrer" className="underline">
            Voir sur Google Maps ↗
          </a>
        )}
      </footer>
    </article>
  );
}
