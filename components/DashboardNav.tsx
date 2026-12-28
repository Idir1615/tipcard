"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Role } from "@/lib/roles";

// Menu selon le rôle : le collaborateur ne voit que ses cartes et ses statistiques.
function linksFor(role: Role | null) {
  return [
    { href: "/tableau-de-bord", label: "Vue d'ensemble" },
    ...(role === "collaborator" ? [] : [{ href: "/tableau-de-bord/boutiques", label: role === "manager" ? "Ma boutique" : "Mes boutiques" }]),
    { href: "/tableau-de-bord/cartes", label: role === "collaborator" ? "Ma carte" : "Mes cartes" },
    { href: "/tableau-de-bord/statistiques", label: role === "collaborator" ? "Mes statistiques" : "Statistiques" },
    { href: "/tableau-de-bord/avis", label: "Avis Google" },
    { href: "/tableau-de-bord/parametres", label: "Paramètres" },
  ];
}

// Menu de l'espace commerçant : colonne à gauche sur ordinateur, onglets défilants sur téléphone.
export function DashboardNav({ role }: { role: Role | null }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/tableau-de-bord" ? pathname === href : pathname.startsWith(href));

  return (
    <nav aria-label="Espace commerçant" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-1 md:flex-col">
        {linksFor(role).map((link) => (
          <li key={link.href} className="shrink-0">
            <Link
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`block rounded-full px-4 py-2 text-sm whitespace-nowrap md:rounded-lg ${
                isActive(link.href) ? "bg-foreground font-medium text-background" : "text-muted hover:bg-subtle hover:text-foreground"
              }`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
