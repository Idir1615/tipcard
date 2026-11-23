import Link from "next/link";

// Page 404 : adresse qui n'existe pas sur le site.
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">
        <p className="font-display text-8xl text-accent">404</p>
        <h1 className="mt-4 text-4xl">
          Cette page <em className="text-accent">n&apos;existe pas</em>
        </h1>
        <p className="mt-4 text-muted">L&apos;adresse est peut-être mal tapée, ou la page a été déplacée.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-accent px-6 py-3 font-medium text-background transition-colors hover:bg-accent-dark">
            Retour à l&apos;accueil
          </Link>
          <Link href="/tableau-de-bord" className="rounded-full border border-border bg-card px-6 py-3 font-medium hover:bg-subtle">
            Espace commerçant
          </Link>
        </div>
      </div>
    </main>
  );
}
