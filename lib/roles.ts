// Rôles dans une entreprise (migration 0017) et ce que chacun peut faire.
// L'affichage s'adapte au rôle ; la base (RLS) applique les mêmes règles de son côté.

export type Role = "owner" | "manager" | "collaborator";

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Admin de l'organisation",
  manager: "Responsable de magasin",
  collaborator: "Collaborateur",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner: "Toutes les boutiques, toutes les cartes, toute l'équipe.",
  manager: "Sa boutique : ses cartes, ses collaborateurs et leurs statistiques.",
  collaborator: "Sa ou ses cartes et leurs statistiques, en lecture seule.",
};

export function isRole(value: unknown): value is Role {
  return value === "owner" || value === "manager" || value === "collaborator";
}

export const can = {
  manageStores: (role: Role | null) => role === "owner", // créer / supprimer des boutiques, sites de l'entreprise
  editStore: (role: Role | null) => role === "owner" || role === "manager",
  manageCards: (role: Role | null) => role === "owner" || role === "manager",
  manageTeam: (role: Role | null) => role === "owner" || role === "manager",
  manageOrganization: (role: Role | null) => role === "owner",
};

// Rôles qu'un membre peut attribuer en invitant.
export function invitableRoles(role: Role | null): Role[] {
  if (role === "owner") return ["owner", "manager", "collaborator"];
  if (role === "manager") return ["collaborator"];
  return [];
}
