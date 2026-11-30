import { parisDay, type ScanRow } from "@/lib/stats";
import type { PlaceDetails } from "@/lib/google-places";

// Données FICTIVES de la page démo (aucune lecture en base). Générateur déterministe :
// mêmes chiffres à chaque affichage pour un même jour.

export const DEMO_STORES = [
  { id: "demo-store-1", name: "Boulangerie du Marché — Centre" },
  { id: "demo-store-2", name: "Boulangerie du Marché — Gare" },
];
export const DEMO_TEAM = [
  { user_id: "demo-user-1", email: "lea@exemple.fr" },
  { user_id: "demo-user-2", email: "karim@exemple.fr" },
];
export const DEMO_CARDS = [
  { id: "demo-card-1", name: "Comptoir", store_id: "demo-store-1", assigned_user_id: null, weight: 5 },
  { id: "demo-card-2", name: "Carte de Léa", store_id: "demo-store-1", assigned_user_id: "demo-user-1", weight: 3 },
  { id: "demo-card-3", name: "Vitrine (QR)", store_id: "demo-store-1", assigned_user_id: null, weight: 2 },
  { id: "demo-card-4", name: "Comptoir Gare", store_id: "demo-store-2", assigned_user_id: null, weight: 4 },
  { id: "demo-card-5", name: "Carte de Karim", store_id: "demo-store-2", assigned_user_id: "demo-user-2", weight: 2 },
];

// Petit générateur pseudo-aléatoire reproductible (mulberry32).
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoScanRows(now: Date, days = 730): ScanRow[] {
  const next = random(42);
  const rows: ScanRow[] = [];
  for (let back = days - 1; back >= 0; back--) {
    const date = new Date(now.getTime() - back * 86_400_000);
    const day = parisDay(date);
    const weekday = date.getUTCDay();
    const growth = 0.5 + (0.5 * (days - back)) / days; // activité en hausse sur la période
    const weekend = weekday === 0 || weekday === 6 ? 1.6 : 1;
    for (const card of DEMO_CARDS) {
      const scans = Math.round(next() * card.weight * growth * weekend);
      if (!scans) continue;
      const roll = next();
      rows.push({
        day,
        card_id: card.id,
        store_id: card.store_id,
        source: card.name.includes("QR") || roll < 0.15 ? "qr" : "nfc",
        device_type: roll < 0.55 ? "ios" : roll < 0.93 ? "android" : roll < 0.97 ? "desktop" : null,
        redirected: next() > 0.02,
        destination_type: card.id === "demo-card-3" ? "website" : "google_review",
        scans,
      });
    }
  }
  return rows;
}

// Fiche d'établissement FICTIVE (affichée avec la mention « Exemple fictif », jamais comme de vrais avis Google).
const review = (name: string, rating: number, relativeTime: string, text: string) => ({
  rating,
  text,
  relativeTime,
  publishTime: null,
  author: { name, uri: null, photoUri: null },
});
export const DEMO_PLACE: PlaceDetails = {
  placeId: "demo-place",
  name: "Boulangerie du Marché — Centre",
  address: "12 place du Marché, 69000 Lyon (adresse fictive)",
  rating: 4.7,
  ratingCount: 238,
  reviews: [
    review("Camille D.", 5, "il y a 2 jours", "Le meilleur pain du quartier, et l'équipe est adorable. J'ai scanné la carte au comptoir pour laisser mon avis, c'était immédiat."),
    review("Thomas R.", 5, "il y a 1 semaine", "Croissants excellents, accueil souriant. Je reviens tous les week-ends."),
    review("Nadia B.", 4, "il y a 2 semaines", "Très bonnes viennoiseries. Un peu d'attente le dimanche matin, mais ça vaut le coup."),
    review("Julien M.", 5, "il y a 3 semaines", "Tarte aux fraises incroyable. Merci à Léa pour ses conseils !"),
    review("Sophie L.", 4, "il y a 1 mois", "Bon rapport qualité-prix, pain de campagne au top."),
  ],
  website: null,
  phone: null,
  openingHours: ["lundi: 07:00 – 19:30", "mardi: 07:00 – 19:30", "mercredi: 07:00 – 19:30", "jeudi: 07:00 – 19:30", "vendredi: 07:00 – 19:30", "samedi: 07:00 – 19:00", "dimanche: 07:00 – 13:00"],
  googleMapsUri: null,
};
