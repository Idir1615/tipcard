// Aide « Où trouver mon lien d'avis Google ? », sous le champ du lien (ajout et modification d'une boutique).
// Les 3 formats proposés sont ceux acceptés par la liste fermée (lib/validation.ts).
export function GoogleLinkHelp() {
  return (
    <details className="rounded-xl border border-border bg-subtle p-3 text-sm font-normal">
      <summary className="cursor-pointer font-medium">Où trouver mon lien d&apos;avis Google ?</summary>
      <div className="mt-3 flex flex-col gap-4">
        <div>
          <p className="font-medium">1. Vous gérez votre fiche Google (le plus simple)</p>
          <ol className="mt-1 list-decimal pl-5 text-muted">
            <li>
              Connecté au compte Google qui gère votre établissement, tapez <strong className="text-foreground">le nom de votre établissement</strong> dans Google.
            </li>
            <li>La fiche de votre établissement s&apos;affiche, avec vos outils de gestion.</li>
            <li>
              Cliquez sur <strong className="text-foreground">« Demander des avis »</strong> (ou « Obtenir plus d&apos;avis »).
            </li>
            <li>Copiez le lien proposé (il ressemble à g.page/r/…/review) et collez-le ici.</li>
          </ol>
        </div>
        <div>
          <p className="font-medium">2. Depuis Google Maps (sur téléphone ou ordinateur)</p>
          <ol className="mt-1 list-decimal pl-5 text-muted">
            <li>Ouvrez Google Maps et cherchez votre établissement.</li>
            <li>
              Touchez <strong className="text-foreground">« Partager »</strong>, puis <strong className="text-foreground">« Copier le lien »</strong> (il ressemble à maps.app.goo.gl/…).
            </li>
            <li>Collez-le ici. Vos clients arriveront sur votre fiche, à un clic du bouton « Avis ».</li>
          </ol>
        </div>
        <p className="text-xs text-muted">
          Le lien de la méthode 1 ouvre directement la fenêtre « Écrire un avis » : c&apos;est le meilleur pour vos clients. Vous pourrez changer le lien à tout moment, sans
          toucher à vos cartes.
        </p>
      </div>
    </details>
  );
}
