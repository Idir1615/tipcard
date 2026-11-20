// Page d'accueil provisoire. Le tableau de bord commerçant viendra ensuite.
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold text-zinc-900">Insidy NFC</h1>
        <p className="mt-3 text-zinc-600">
          Des cartes NFC et QR codes pour récolter plus d&apos;avis Google. Un geste, et vos clients arrivent
          directement sur votre page d&apos;avis.
        </p>
        <p className="mt-6 text-sm text-zinc-400">Espace commerçant bientôt disponible.</p>
      </div>
    </main>
  );
}
