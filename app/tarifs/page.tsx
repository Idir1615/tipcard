import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Tarifs",
  description: "Offre pilote gratuite d'un mois, puis tarif adapté au nombre de boutiques et de cartes.",
};

// PREMIÈRE VERSION : les prix définitifs sont à fixer avec Thibault. Aucun prix inventé :
// offre pilote gratuite (décidée) + « sur devis » en attendant.

const INCLUDED = [
  "Cartes NFC et QR codes à votre nom, une adresse unique par carte",
  "Redirection immédiate vers votre page d'avis Google ou votre site",
  "Tableau de bord : scans par carte, par boutique et par jour",
  "Équipe : responsables de boutique et collaborateurs",
  "Bilan mensuel par email et export PDF des statistiques",
  "Destination modifiable à tout moment, sans reprogrammer la carte",
];

export default async function PricingPage() {
  const { contactEmail } = await getSiteSettings();
  // Sans email de contact réglé (/admin/parametres) : on renvoie vers l'inscription.
  const contact = (subject: string) => (contactEmail ? `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}` : "/inscription");
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-3xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/demo" className="hidden hover:text-accent sm:inline">Démo</Link>
          <Link href="/connexion" className="rounded-full border border-foreground px-4 py-2 font-medium hover:bg-foreground hover:text-background">
            Espace commerçant
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pt-12 pb-24">
        <h1 className="text-center text-5xl sm:text-6xl">
          Des tarifs <em className="text-accent">simples</em>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-muted">Commencez gratuitement, et ne continuez que si les cartes vous apportent des résultats.</p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <section className="flex flex-col rounded-2xl border-2 border-accent bg-card p-8">
            <p className="text-sm font-medium tracking-wide text-muted uppercase">Pour commencer</p>
            <h2 className="mt-2 text-3xl">Offre pilote</h2>
            <p className="mt-4">
              <span className="text-5xl font-bold">0 €</span> <span className="text-muted">pendant 1 mois</span>
            </p>
            <p className="mt-4 text-sm text-muted">Quelques cartes pour tester dans votre boutique, sans engagement. Vous gardez vos statistiques si vous continuez.</p>
            <a
              href={contact("Offre pilote Insidy NFC")}
              className="mt-auto self-start rounded-full bg-accent px-6 py-3 font-medium text-foreground transition-colors hover:bg-accent-dark"
            >
              Demander mon pilote
            </a>
          </section>

          <section className="flex flex-col rounded-2xl border border-border bg-card p-8">
            <p className="text-sm font-medium tracking-wide text-muted uppercase">Ensuite</p>
            <h2 className="mt-2 text-3xl">Abonnement</h2>
            <p className="mt-4">
              <span className="text-5xl font-bold">Sur devis</span>
            </p>
            <p className="mt-4 text-sm text-muted">Selon le nombre de boutiques et de cartes. Les cartes physiques sont facturées à part.</p>
            <a href={contact("Devis Insidy NFC")} className="mt-auto self-start rounded-full border border-border px-6 py-3 font-medium hover:bg-subtle">
              Demander un devis
            </a>
          </section>
        </div>

        <section className="mt-12 rounded-2xl border border-border bg-card p-8">
          <h2 className="text-3xl">
            Toujours <em className="text-accent">inclus</em>
          </h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="text-accent">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            Un scan n&apos;est pas un avis : nous affichons les scans tels qu&apos;ils sont, et nous ne filtrons jamais les clients avant Google.{" "}
            <Link href="/demo" className="underline">
              Voir la démo
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
