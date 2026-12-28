// Motivation du commerçant : niveau (calculé sur les SCANS, nos propres données) et objectifs d'avis
// (calculés en direct sur les avis Google, jamais enregistrés). Un scan n'est jamais présenté comme un avis.

export const LEVELS = [
  { level: 1, name: "Démarrage", min: 0 },
  { level: 2, name: "En route", min: 10 },
  { level: 3, name: "Habitué", min: 50 },
  { level: 4, name: "Populaire", min: 150 },
  { level: 5, name: "Incontournable", min: 500 },
  { level: 6, name: "Légende", min: 1000 },
] as const;

export type LevelInfo = {
  level: number;
  name: string;
  scans: number;
  next: { level: number; name: string; min: number } | null; // null : niveau maximum atteint
  remaining: number; // scans manquants avant le niveau suivant
  progress: number; // 0 à 1, avancement vers le niveau suivant
};

export function levelFor(scans: number): LevelInfo {
  const total = Math.max(0, Math.floor(scans));
  const index = LEVELS.findLastIndex((l) => total >= l.min);
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  return {
    level: current.level,
    name: current.name,
    scans: total,
    next: next && { level: next.level, name: next.name, min: next.min },
    remaining: next ? next.min - total : 0,
    progress: next ? (total - current.min) / (next.min - current.min) : 1,
  };
}

export type ReviewGoals = {
  last30: number; // avis reçus ces 30 derniers jours
  previous30: number; // avis reçus les 30 jours d'avant
  unanswered: number; // avis sans réponse du propriétaire
  responseRate: number | null; // % d'avis avec réponse (null s'il n'y a aucun avis)
};

const DAY = 24 * 60 * 60 * 1000;

export function reviewGoals(reviews: { createdAt: string; reply: unknown }[], now: Date): ReviewGoals {
  const t = now.getTime();
  let last30 = 0;
  let previous30 = 0;
  let unanswered = 0;
  for (const review of reviews) {
    const created = Date.parse(review.createdAt);
    if (!Number.isNaN(created)) {
      if (created > t - 30 * DAY && created <= t) last30++;
      else if (created > t - 60 * DAY && created <= t - 30 * DAY) previous30++;
    }
    if (!review.reply) unanswered++;
  }
  return {
    last30,
    previous30,
    unanswered,
    responseRate: reviews.length ? Math.round(((reviews.length - unanswered) / reviews.length) * 100) : null,
  };
}

// Répartition des notes (5★ → 1★), comme sur Google. Les avis sans note ne sont pas comptés.
export function ratingDistribution(reviews: { rating: number | null }[]): { stars: number; count: number; percent: number }[] {
  const rated = reviews.filter((r) => r.rating !== null && r.rating >= 1 && r.rating <= 5);
  return [5, 4, 3, 2, 1].map((stars) => {
    const count = rated.filter((r) => r.rating === stars).length;
    return { stars, count, percent: rated.length ? Math.round((count / rated.length) * 100) : 0 };
  });
}

// Avis récent (moins de 7 jours) : étiquette « Nouveau ».
export function isRecent(createdAt: string, now: Date, days = 7): boolean {
  const created = Date.parse(createdAt);
  return !Number.isNaN(created) && created <= now.getTime() && now.getTime() - created < days * 24 * 60 * 60 * 1000;
}
