import Link from "next/link";

// Mise en page commune des pages légales.
// BROUILLON : les zones [À COMPLÉTER] doivent être remplies et le texte validé (Thibault / juriste) avant toute vente.
export function LegalPage({ title, accent, updated, children }: { title: string; accent: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-2xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <Link href="/" className="text-sm text-muted underline hover:text-foreground">
          ← Retour à l&apos;accueil
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-6 pb-24">
        <p role="note" className="mb-8 rounded-xl border border-accent bg-card p-4 text-sm">
          <strong>Document en cours de validation.</strong> Les passages marqués [À COMPLÉTER] seront renseignés avant l&apos;ouverture commerciale du
          service.
        </p>
        <h1 className="text-5xl">
          {title} <em className="text-accent">{accent}</em>
        </h1>
        <p className="mt-2 text-sm text-muted">Dernière mise à jour : {updated}</p>
        <div className="legal mt-10 flex flex-col gap-4 leading-relaxed [&_h2]:mt-8 [&_h2]:text-3xl [&_li]:ml-5 [&_li]:list-disc [&_mark]:rounded [&_mark]:bg-lilas [&_mark]:px-1">
          {children}
        </div>
      </main>
    </div>
  );
}

export function Todo({ children }: { children: React.ReactNode }) {
  return <mark>[À COMPLÉTER : {children}]</mark>;
}
