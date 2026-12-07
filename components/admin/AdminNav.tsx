"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Vue globale" },
  { href: "/admin/entreprises", label: "Entreprises" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
  { href: "/admin/cartes", label: "Cartes et lots" },
  { href: "/admin/domaines", label: "Sites à valider" },
  { href: "/admin/retours", label: "Retours des testeurs" },
  { href: "/admin/parametres", label: "Paramètres du site" },
  { href: "/admin/journal", label: "Journal" },
];

// Menu de l'espace admin. badges : nombre de choses à traiter par page (bulle orange), calculé côté serveur.
export function AdminNav({ badges = {} }: { badges?: Record<string, number> }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <nav aria-label="Administration" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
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
              <span className="flex items-center justify-between gap-2">
                {link.label}
                {(badges[link.href] ?? 0) > 0 && (
                  <span
                    aria-label={`${badges[link.href]} à traiter`}
                    className="min-w-5 rounded-full bg-accent px-1.5 text-center text-xs leading-5 font-bold text-foreground tabular-nums"
                  >
                    {badges[link.href]! > 99 ? "99+" : badges[link.href]}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
