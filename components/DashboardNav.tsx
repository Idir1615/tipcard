"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/tableau-de-bord", label: "Vue d'ensemble" },
  { href: "/tableau-de-bord/boutiques", label: "Mes boutiques" },
  { href: "/tableau-de-bord/cartes", label: "Mes cartes" },
  { href: "/tableau-de-bord/statistiques", label: "Statistiques" },
  { href: "/tableau-de-bord/parametres", label: "Paramètres" },
];

// Menu de l'espace commerçant : colonne à gauche sur ordinateur, onglets défilants sur téléphone.
export function DashboardNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/tableau-de-bord" ? pathname === href : pathname.startsWith(href));

  return (
    <nav aria-label="Espace commerçant" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-1 md:flex-col">
        {LINKS.map((link) => (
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
