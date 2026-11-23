// Classes partagées des pages admin (fichier serveur : utilisable partout, contrairement aux exports d'un composant client).
export const adminInput = "rounded-lg border border-border bg-subtle px-3 py-2 text-sm font-normal";
export const adminLabel = "flex flex-col gap-1 text-sm font-medium";
export const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" }) : "—";
export const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" }) : "—";
