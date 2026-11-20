import Link from "next/link";

// Page d'accueil commerciale. PREMIÈRE VERSION : textes et prix à valider avec Thibault.
// Règle : aucun faux chiffre, aucun faux témoignage ; on ne promet que ce qui existe (le reste est marqué « bientôt »).

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

const STEPS = [
  { title: "Le client approche son téléphone", text: "De la carte NFC posée sur le comptoir, ou il scanne le QR code. Aucune application à installer." },
  { title: "Il arrive directement sur Google", text: "La page « Écrire un avis » de votre établissement s'ouvre en une fraction de seconde. Pas d'étape en plus." },
  { title: "Vous suivez les résultats", text: "Scans par carte, par boutique, par jour : vous voyez quelles cartes fonctionnent le mieux." },
];

const BENEFITS = [
  { title: "Une carte, un emplacement", text: "Nommez chaque carte (Comptoir, Terrasse, Table 1) et comparez leurs performances." },
  { title: "Modifiable à tout moment", text: "Changez de fiche Google ou désactivez une carte perdue depuis votre espace, sans reprogrammer quoi que ce soit." },
  { title: "NFC et QR code", text: "Le NFC pour les smartphones récents, le QR code pour tous les autres. Les deux sont suivis séparément." },
  { title: "Données protégées", text: "Vos statistiques ne sont visibles que par vous. Nous n'enregistrons aucune donnée personnelle de vos clients." },
];

const PLANS = [
  {
    name: "Essentiel",
    price: "9,90 €",
    period: "/ mois",
    extra: "+ 29 € par carte",
    features: ["Cartes NFC et QR codes", "Redirection directe vers Google", "Statistiques de scans", "Activation et désactivation des cartes", "Plusieurs boutiques"],
    soon: [] as string[],
    highlight: false,
  },
  {
    name: "Pro",
    price: "29 €",
    period: "/ mois",
    extra: "+ 29 € par carte",
    features: ["Toute l'offre Essentiel"],
    soon: ["Note et avis Google dans votre tableau de bord", "Analyse de vos avis", "Réponses aux avis suggérées par IA"],
    highlight: true,
  },
];

const FAQ = [
  { q: "Faut-il une application pour scanner la carte ?", a: "Non. Les iPhone et la plupart des Android lisent le NFC nativement. Le QR code s'ouvre avec l'appareil photo." },
  { q: "Pourquoi le client n'a-t-il pas de question avant Google ?", a: "Google interdit de filtrer les clients mécontents avant de les envoyer vers les avis. Nos cartes envoient tout le monde directement sur Google : c'est honnête et conforme." },
  { q: "Un scan, c'est un avis ?", a: "Non. Un scan, c'est un client qui a ouvert votre page d'avis. Nous l'affichons clairement comme tel, sans gonfler les chiffres." },
  { q: "Que se passe-t-il si je change de fiche Google ?", a: "Vous modifiez le lien dans votre espace : toutes vos cartes redirigent immédiatement vers la nouvelle fiche." },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* En-tête */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="font-display text-3xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <a href="#fonctionnement" className="hidden hover:text-accent sm:inline">Fonctionnement</a>
          <a href="#tarifs" className="hidden hover:text-accent sm:inline">Tarifs</a>
          <a href="#contact" className="hidden hover:text-accent sm:inline">Contact</a>
          <Link href="/connexion" className="rounded-full border border-foreground px-4 py-2 font-medium hover:bg-foreground hover:text-background">
            Espace commerçant
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        {/* Accroche */}
        <section className="mx-auto max-w-4xl px-6 pt-16 pb-24 text-center">
          <p className="text-sm font-medium tracking-wide text-muted uppercase">Cartes NFC et QR codes pour avis Google</p>
          <h1 className="mt-6 text-5xl leading-[1.05] sm:text-7xl">
            Plus d&apos;avis Google, <em className="text-accent">en un geste</em>.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
            Vos clients approchent leur téléphone de la carte et arrivent directement sur votre page d&apos;avis Google. Vous suivez tout depuis
            votre espace.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/inscription" className="rounded-full bg-accent px-7 py-3.5 font-medium text-background transition-colors hover:bg-accent-dark">
              Créer mon compte
            </Link>
            <a href="#fonctionnement" className="rounded-full border border-border bg-card px-7 py-3.5 font-medium hover:bg-subtle">
              Comment ça marche
            </a>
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

        {/* Engagement Google */}
        <section className="bg-foreground py-20 text-background">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-4xl sm:text-5xl">
              Honnête <em className="text-accent">par principe</em>
            </h2>
            <p className="mt-6 text-lg opacity-70">
              Pas de question « Êtes-vous satisfait ? » pour écarter les clients mécontents : c&apos;est interdit par Google et ça finit par se voir.
              Chaque client arrive directement sur Google, et un scan n&apos;est jamais compté comme un avis.
            </p>
          </div>
        </section>

        {/* Tarifs */}
        <section id="tarifs" className="mx-auto max-w-5xl scroll-mt-8 px-6 py-24">
          <h2 className="text-center text-4xl sm:text-5xl">
            Des tarifs <em className="text-accent">simples</em>
          </h2>
          <p className="mt-4 text-center text-muted">Sans engagement. Prix HT.</p>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div key={plan.name} className={`flex flex-col rounded-2xl p-8 ${plan.highlight ? "bg-lilas" : "border border-border bg-card"}`}>
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <p className="mt-4">
                  <span className="text-5xl font-bold">{plan.price}</span> <span className="text-muted">{plan.period}</span>
                </p>
                <p className="mt-1 text-sm text-muted">{plan.extra}</p>
                <ul className="mt-8 flex flex-1 flex-col gap-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <span aria-hidden className="text-accent">✓</span>
                      {feature}
                    </li>
                  ))}
                  {plan.soon.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <span aria-hidden className="text-accent">✓</span>
                      <span>
                        {feature} <span className="ml-1 rounded-full bg-card px-2 py-0.5 text-xs font-medium">Bientôt</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/inscription"
                  className={`mt-8 rounded-full px-6 py-3 text-center font-medium transition-colors ${plan.highlight ? "bg-foreground text-background hover:opacity-90" : "bg-accent text-background hover:bg-accent-dark"}`}
                >
                  Commencer
                </Link>
              </div>
            ))}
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
            {CONTACT_EMAIL && (
              <a href={`mailto:${CONTACT_EMAIL}`} className="rounded-full bg-accent px-7 py-3.5 font-medium text-background transition-colors hover:bg-accent-dark">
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
          <Link href="/connexion" className="hover:text-foreground">Espace commerçant</Link>
        </div>
      </footer>
    </div>
  );
}
