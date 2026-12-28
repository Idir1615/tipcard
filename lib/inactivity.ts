// Alerte « cartes inactives » (Vue d'ensemble) : prévenir quand les cartes ne sont plus scannées
// (carte cachée, perdue, plus présentée par l'équipe). Cas réel du pilote : aucun scan pendant 11 jours sans que personne ne le voie.

export const SILENT_ORGANIZATION_DAYS = 7; // aucun scan nulle part depuis 7 jours
export const SILENT_CARD_DAYS = 14; // une carte précise sans scan depuis 14 jours

const DAY = 24 * 60 * 60 * 1000;

// Jour « AAAA-MM-JJ » à Paris (même format que les jours des statistiques).
export function parisDay(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
}

const daysBetween = (fromDay: string, toDay: string) => Math.round((Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) / DAY);

export type InactivityAlert = {
  daysSinceLastScan: number | null; // null : aucun scan connu dans la période lue
  organizationSilent: boolean;
  silentCards: { id: string; name: string; days: number | null }[]; // days null : aucun scan dans la période lue
};

// cards : cartes actives (date d'activation) ; lastDayByCard : dernier jour de scan connu par carte (période lue : 60 jours).
export function inactivityAlert(
  cards: { id: string; name: string | null; activated_at: string | null }[],
  lastDayByCard: Map<string, string>,
  now: Date,
): InactivityAlert {
  const today = parisDay(now);
  const ageInDays = (iso: string | null) => (iso ? daysBetween(parisDay(new Date(iso)), today) : 0);
  const lastDays = [...lastDayByCard.values()].sort();
  const lastDay = lastDays.at(-1) ?? null;
  const daysSinceLastScan = lastDay ? daysBetween(lastDay, today) : null;
  // Cartes actives depuis assez longtemps pour qu'un silence soit anormal (une carte toute neuve n'est pas signalée).
  const settled = cards.filter((c) => ageInDays(c.activated_at) >= SILENT_ORGANIZATION_DAYS);

  const organizationSilent = settled.length > 0 && (daysSinceLastScan === null || daysSinceLastScan >= SILENT_ORGANIZATION_DAYS);
  const silentCards = cards
    .filter((c) => ageInDays(c.activated_at) >= SILENT_CARD_DAYS)
    .map((c) => {
      const last = lastDayByCard.get(c.id);
      return { id: c.id, name: c.name ?? "Sans nom", days: last ? daysBetween(last, today) : null };
    })
    .filter((c) => c.days === null || c.days >= SILENT_CARD_DAYS)
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity));
  return { daysSinceLastScan, organizationSilent, silentCards };
}
