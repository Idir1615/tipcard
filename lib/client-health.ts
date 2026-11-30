// Suivi des clients (espace admin Insidy) : qui relancer ? Fonction pure, testée.

export type ClientHealth = "active" | "new" | "follow_up";

export const HEALTH_LABELS: Record<ClientHealth, { label: string; hint: string; className: string }> = {
  active: { label: "Actif", hint: "Des scans ces 30 derniers jours", className: "bg-lilas" },
  new: { label: "Nouveau", hint: "Inscrit il y a moins de 14 jours", className: "bg-subtle" },
  follow_up: { label: "À relancer", hint: "Aucune carte active ou aucun scan depuis 30 jours", className: "bg-accent text-foreground" },
};

const DAY_MS = 86_400_000;

export function clientHealth(input: { createdAt: string; activeCards: number; scans30: number }, now: Date): ClientHealth {
  if (input.activeCards > 0 && input.scans30 > 0) return "active";
  if (now.getTime() - Date.parse(input.createdAt) < 14 * DAY_MS) return "new";
  return "follow_up";
}
