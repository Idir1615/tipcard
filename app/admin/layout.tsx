import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "@/app/connexion/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Administration — Insidy NFC", robots: { index: false, follow: false } };

// Espace d'administration de la plateforme : présentation distincte de l'espace commerçant (fond sombre).
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen">
      <header className="bg-foreground text-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <Link href="/admin" className="font-display text-2xl">
            Insidy <em className="text-accent">Admin</em>
          </Link>
          <form action={signOut}>
            <button type="submit" className="rounded-full border border-background/30 px-4 py-1.5 text-sm hover:bg-background/10">
              Se déconnecter
            </button>
          </form>
        </div>
      </header>
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl p-4 md:p-6">
            <PageSkeleton />
          </div>
        }
      >
        <Shell>{children}</Shell>
      </Suspense>
    </div>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 md:flex-row md:gap-10 md:p-6">
      <aside className="md:w-52 md:shrink-0">
        <p className="mb-3 hidden truncate px-4 text-xs text-muted md:block">{user.email}</p>
        <AdminNav />
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
