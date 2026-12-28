import Link from "next/link";
import { getSiteSettings } from "@/lib/site-settings";
import { getPilotResults } from "@/lib/pilot-results";

// Page d'accueil commerciale. PREMIÈRE VERSION : textes et prix à valider avec Thibault.
// Règle : aucun faux chiffre, aucun faux témoignage ; on ne promet que ce qui existe (le reste est marqué « bientôt »).


const STEPS = [
  { title: "Le client approche son téléphone", text: "De la carte NFC posée sur le comptoir, ou il scanne le QR code. Aucune application à installer." },
  { title: "Il arrive directement où vous voulez", text: "Votre page d'avis Google, votre menu, vos réservations ou votre catalogue s'ouvre en une fraction de seconde. Pas d'étape en plus." },
  { title: "Vous suivez les résultats", text: "Scans par carte, par boutique, par jour : vous voyez quelles cartes fonctionnent le mieux." },
];

const BENEFITS = [
  { title: "Une carte, un emplacement", text: "Nommez chaque carte (Comptoir, Terrasse, Table 1) et comparez leurs performances." },
  { title: "Modifiable à tout moment", text: "Changez la destination d'une carte, passez de l'avis Google à votre menu, ou désactivez une carte perdue depuis votre espace, sans reprogrammer quoi que ce soit." },
  { title: "NFC et QR code", text: "Le NFC pour les smartphones récents, le QR code pour tous les autres. Les deux sont suivis séparément." },
  { title: "Données protégées", text: "Vos statistiques ne sont visibles que par vous. Nous n'enregistrons aucune donnée personnelle de vos clients." },
];

const FAQ = [
  { q: "Faut-il une application pour scanner la carte ?", a: "Non. Les iPhone et la plupart des Android lisent le NFC nativement. Le QR code s'ouvre avec l'appareil photo." },
  { q: "Vers quelles pages une carte peut-elle envoyer ?", a: "Vers votre page d'avis Google, ou vers n'importe quelle page de votre site : menu, réservation, catalogue, promotion. Pour la sécurité de vos clients, votre site est vérifié une fois par notre équipe avant d'être utilisé." },
  { q: "Pourquoi le client n'a-t-il pas de question avant Google ?", a: "Google interdit de filtrer les clients mécontents avant de les envoyer vers les avis. Nos cartes envoient tout le monde directement sur Google : c'est honnête et conforme." },
  { q: "Un scan, c'est un avis ?", a: "Non. Un scan, c'est un client qui a ouvert le lien de votre carte. Nous l'affichons clairement comme tel, sans gonfler les chiffres." },
  { q: "Que se passe-t-il si je change de fiche Google ou de site ?", a: "Vous modifiez le lien dans votre espace : vos cartes redirigent immédiatement vers la nouvelle adresse, sans être reprogrammées." },
];

export default async function Home() {
  // Email de contact et bandeau réglés dans /admin/parametres (mis en cache).
  const [{ contactEmail, homepageBanner }, pilot] = await Promise.all([getSiteSettings(), getPilotResults()]);
  // Pilote CM Café : chiffres réels mis à jour automatiquement (lib/pilot-results.ts), publiés avec l'accord du gérant.
  const pilotResults = [
    {
      label: "Nouveaux avis Google",
      value: `+${pilot.newReviews}`,
      detail: `${pilot.period} : de ${pilot.reviewsBefore} à ${pilot.reviews} avis, dont +${pilot.firstDays.reviews} les ${pilot.firstDays.days} premiers jours`,
    },
    { label: "Scans des cartes", value: pilot.scans.toLocaleString("fr-FR"), detail: `${pilot.googleShare} % envoyés vers la page d'avis Google` },
    {
      label: "Note Google",
      value: `${pilot.rating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ★`,
      detail: `sur ${pilot.reviews} avis`,
    },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      {/* En-tête */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-3xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <a href="#fonctionnement" className="hidden hover:text-accent sm:inline">Fonctionnement</a>
          <Link href="/demo" className="hidden hover:text-accent sm:inline">Démo</Link>
          <Link href="/tarifs" className="hidden hover:text-accent sm:inline">Tarifs</Link>
          <a href="#contact" className="hidden hover:text-accent sm:inline">Contact</a>
          <Link href="/connexion" className="rounded-full border border-foreground px-4 py-2 font-medium hover:bg-foreground hover:text-background">
            Espace commerçant
          </Link>
        </nav>
      </header>

      {homepageBanner && <p className="bg-lilas px-6 py-2.5 text-center text-sm font-medium">{homepageBanner}</p>}

      <main className="flex-1">
        {/* Accroche */}
        <section className="mx-auto max-w-4xl px-6 pt-16 pb-24 text-center">
          <p className="text-sm font-medium tracking-wide text-muted uppercase">Cartes NFC et QR codes connectés</p>
          <h1 className="mt-6 text-5xl leading-[1.05] sm:text-7xl">
            Vos avis Google et votre site, <em className="text-accent">en un geste</em>.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            Vos clients approchent leur téléphone de la carte et arrivent directement sur votre page d&apos;avis Google, votre menu ou vos réservations. Vous suivez tout depuis
            votre espace.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/inscription" className="rounded-full bg-accent px-7 py-3.5 font-medium text-foreground transition-colors hover:bg-accent-dark">
              Créer mon compte
            </Link>
            <Link href="/demo" className="rounded-full border border-border bg-card px-7 py-3.5 font-medium hover:bg-subtle">
              Voir la démo
            </Link>
            <a href="#fonctionnement" className="rounded-full border border-border bg-card px-7 py-3.5 font-medium hover:bg-subtle">
              Comment ça marche
            </a>
          </div>
        </section>

        {/* Résultat réel d'un client pilote (accord du gérant, déc. 2026). Chiffres vrais et datés : avis comptés sur la fiche
            Google avant / après la pose des cartes. Aucune promesse : les résultats varient selon l'établissement. */}
        <section aria-labelledby="resultats" className="mx-auto max-w-5xl px-6 pb-24">
          <div className="rounded-3xl border border-border bg-card p-8 md:p-12">
            <p className="text-sm font-medium tracking-wide text-muted uppercase">Résultat chez notre premier client pilote</p>
            <h2 id="resultats" className="mt-3 text-4xl md:text-5xl">
              CM Café <em className="text-accent">· Paris 15</em>
            </h2>
            <p className="mt-2 text-muted">Restaurant &amp; Bar</p>
            <dl className="mt-10 grid gap-6 sm:grid-cols-3">
              {pilotResults.map((r) => (
                <div key={r.label} className="rounded-2xl bg-subtle p-6">
                  <dt className="text-sm text-muted">{r.label}</dt>
                  <dd className="mt-2 text-5xl font-bold tabular-nums">{r.value}</dd>
                  <dd className="mt-2 text-sm text-muted">{r.detail}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-xs text-muted">
              Résultat observé du {pilot.from} au {pilot.to}, après la pose des cartes ; chiffres mis à jour automatiquement. Un scan n&apos;est pas un avis : les avis sont comptés sur la fiche Google du
              restaurant. Les résultats varient selon l&apos;établissement.
            </p>
          </div>
        </section>

        {/* Fonctionnement */}
        <section id="fonctionnement" className="scroll-mt-8 bg-card py-24">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-center text-4xl sm:text-5xl">
              Trois secondes, <em className="text-accent">zéro friction</em>
            </h2>
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="rounded-2xl bg-background p-8">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lilas font-bold">{i + 1}</span>
                  <h3 className="mt-6 text-lg font-bold">{step.title}</h3>
                  <p className="mt-2 text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Avantages */}
        <section className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="max-w-2xl text-4xl sm:text-5xl">
            La carte est simple. <em className="text-accent">La plateforme fait la différence.</em>
          </h2>
          <div className="mt-14 grid gap-6 sm:grid-cols-2">
            {BENEFITS.map((benefit) => (
              <div key={benefit.title} className="rounded-2xl border border-border bg-card p-8">
                <h3 className="text-lg font-bold">{benefit.title}</h3>
                <p className="mt-2 text-muted">{benefit.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Engagement : pas de filtrage des avis */}
        <section className="bg-foreground py-20 text-background">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-4xl sm:text-5xl">
              Honnête <em className="text-accent">par principe</em>
            </h2>
            <p className="mt-6 text-lg opacity-70">
              Pas de question « Êtes-vous satisfait ? » pour écarter les clients mécontents : c&apos;est interdit par Google et ça finit par se voir.
              Une carte « avis » envoie chaque client directement sur Google, et un scan n&apos;est jamais compté comme un avis.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-card py-24">
          <div className="mx-auto max-w-3xl px-6">
            <h2 className="text-center text-4xl sm:text-5xl">
              Questions <em className="text-accent">fréquentes</em>
            </h2>
            <div className="mt-12 divide-y divide-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                    {item.q}
                    <span aria-hidden className="text-accent transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="mx-auto max-w-3xl scroll-mt-8 px-6 py-24 text-center">
          <h2 className="text-4xl sm:text-5xl">
            Parlons de <em className="text-accent">votre établissement</em>
          </h2>
          <p className="mt-6 text-lg text-muted">
            Restaurant, boutique, salon, enseigne avec plusieurs points de vente : nous vous aidons à choisir le nombre de cartes et leur emplacement.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className="rounded-full bg-accent px-7 py-3.5 font-medium text-foreground transition-colors hover:bg-accent-dark">
                Nous écrire
              </a>
            )}
            <Link href="/inscription" className="rounded-full border border-border bg-card px-7 py-3.5 font-medium hover:bg-subtle">
              Créer mon compte
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted">
          <span>© Insidy</span>
          <nav className="flex flex-wrap gap-5">
            <Link href="/mentions-legales" className="hover:text-foreground">Mentions légales</Link>
            <Link href="/confidentialite" className="hover:text-foreground">Confidentialité</Link>
            <Link href="/conditions" className="hover:text-foreground">Conditions générales</Link>
            <Link href="/connexion" className="hover:text-foreground">Espace commerçant</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
