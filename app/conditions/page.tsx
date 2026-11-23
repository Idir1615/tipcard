import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Conditions générales — Insidy NFC" };

// STRUCTURE de conditions générales : le texte juridique définitif est à rédiger / valider.
export default function TermsPage() {
  return (
    <LegalPage title="Conditions" accent="générales" updated="23 novembre 2026">
      <h2>1. Objet</h2>
      <p>
        Les présentes conditions encadrent l&apos;utilisation du service Insidy NFC : fourniture de cartes NFC et de QR codes, redirection vers la page
        d&apos;avis Google de l&apos;établissement ou vers une page de son site validée par Insidy, et accès à un espace de suivi des scans.
      </p>

      <h2>2. Compte</h2>
      <p>
        Le commerçant est responsable de la confidentialité de ses identifiants et des informations saisies (notamment les liens Google et les adresses de site de ses
        boutiques).
      </p>

      <h2>3. Usage conforme aux règles de Google</h2>
      <p>
        Une carte dirigée vers l&apos;avis Google envoie chaque client directement sur Google, sans filtrage préalable des avis. Le commerçant s&apos;engage à ne pas détourner le service
        pour solliciter des avis de manière contraire aux règles de Google (avis rémunérés, faux avis, sélection des clients satisfaits…).
      </p>

      <h2>4. Statistiques</h2>
      <p>
        Les statistiques indiquent des scans (ouvertures du lien d&apos;une carte). Un scan n&apos;est pas un avis : Insidy NFC ne garantit aucun nombre
        d&apos;avis publiés.
      </p>

      <h2>5. Prix, commande et paiement</h2>
      <p>
        <Todo>tarifs, modalités de commande des cartes, abonnement, facturation, TVA</Todo>
      </p>

      <h2>6. Livraison des cartes</h2>
      <p>
        <Todo>délais, frais, remplacement d&apos;une carte défectueuse</Todo>
      </p>

      <h2>7. Droit de rétractation</h2>
      <p>
        <Todo>applicabilité (clients professionnels ou particuliers) et modalités</Todo>
      </p>

      <h2>8. Disponibilité et responsabilité</h2>
      <p>
        <Todo>engagement de disponibilité, limites de responsabilité</Todo>
      </p>

      <h2>9. Durée, résiliation et suppression des données</h2>
      <p>
        Le commerçant peut supprimer son compte à tout moment depuis Paramètres. <Todo>conditions de résiliation de l&apos;abonnement</Todo>
      </p>

      <h2>10. Données personnelles</h2>
      <p>
        Voir la <a href="/confidentialite" className="underline">politique de confidentialité</a>. <Todo>contrat de sous-traitance (DPA) pour les commerçants</Todo>
      </p>

      <h2>11. Droit applicable</h2>
      <p>
        Droit français. <Todo>tribunal compétent</Todo>
      </p>
    </LegalPage>
  );
}
