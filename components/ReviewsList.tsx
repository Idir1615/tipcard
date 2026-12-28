"use client";

import { useState } from "react";
import type { BusinessReview } from "@/lib/google-business";
import { ReviewReply } from "@/components/ReviewReply";
import { Stars } from "@/components/Stars";

const PAGE = 20;
const formatDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

// Liste des avis Google avec filtre « Sans réponse » (pour répondre vite) et affichage progressif.
// recent : avis de moins de 7 jours (calculé par le serveur), étiquette « Nouveau ».
export function ReviewsList({ reviews, canReply, storeName, recent = [] }: { reviews: BusinessReview[]; canReply: boolean; storeName: string; recent?: string[] }) {
  const isNew = new Set(recent);
  const [filter, setFilter] = useState<"all" | "unanswered">("all");
  const [shown, setShown] = useState(PAGE);
  const unanswered = reviews.filter((r) => !r.reply);
  const list = filter === "all" ? reviews : unanswered;

  const tab = (value: typeof filter, label: string) => (
    <button
      type="button"
      onClick={() => {
        setFilter(value);
        setShown(PAGE);
      }}
      aria-pressed={filter === value}
      className={`rounded-full px-3 py-1 ${filter === value ? "bg-card font-medium shadow-sm" : "text-muted hover:text-foreground"}`}
    >
      {label}
    </button>
  );

  return (
    <section className="mt-5 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-bold">Vos avis</h4>
        <div className="flex gap-1 rounded-full bg-subtle p-1 text-xs" role="group" aria-label="Filtrer les avis">
          {tab("all", `Tous (${reviews.length})`)}
          {tab("unanswered", `Sans réponse (${unanswered.length})`)}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">Du plus récent au plus ancien.</p>

      {list.length === 0 ? (
        <p className="mt-4 rounded-xl bg-subtle p-3 text-success">✓ Tous vos avis ont une réponse. Bravo !</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {list.slice(0, shown).map((review) => (
            <li
              key={review.name}
              className={`flex gap-3 rounded-xl p-3 ${review.reply ? "" : "border border-accent/40 bg-card"}`}
            >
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
                  {isNew.has(review.name) && (
                    <span className="ml-2 inline-block rounded-full bg-lilas px-2 py-0.5 align-middle text-[10px] font-medium tracking-wide uppercase">Nouveau</span>
                  )}
                  {!review.reply && (
                    <span className="ml-2 inline-block rounded-full bg-accent px-2 py-0.5 align-middle text-[10px] font-medium tracking-wide text-background uppercase">À répondre</span>
                  )}
                </p>
                {review.text && <p className="mt-1 whitespace-pre-line text-muted">{review.text}</p>}
                <ReviewReply
                  reviewName={review.name}
                  authorName={review.author}
                  reply={review.reply?.text ?? null}
                  canReply={canReply}
                  rating={review.rating}
                  storeName={storeName}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {list.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mt-4 rounded-full border border-border px-4 py-2 text-xs font-medium hover:bg-subtle"
        >
          Afficher {Math.min(PAGE, list.length - shown)} avis de plus ({list.length - shown} restants)
        </button>
      )}
    </section>
  );
}
