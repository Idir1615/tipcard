import Image from "next/image";
import Link from "next/link";

// Page d'accueil provisoire.
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <Image src="/brand/insidy-pro-logo.png" alt="Insidy" width={140} height={100} className="h-auto w-[140px]" priority />
      <h1 className="mt-10 max-w-xl text-5xl leading-tight sm:text-6xl">
        Plus d&apos;avis Google, <em className="text-accent">en un geste</em>.
      </h1>
      <p className="mt-5 max-w-md text-lg text-muted">
        Des cartes NFC et QR codes qui envoient vos clients directement sur votre page d&apos;avis.
      </p>
      <Link href="/connexion" className="mt-10 rounded-full bg-accent px-6 py-3 font-medium text-background transition-colors hover:bg-accent-dark">
        Espace commerçant
      </Link>
    </main>
  );
}
