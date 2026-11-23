import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Confidentialité — Insidy NFC" };

// Contenu fidèle au fonctionnement réel du service (à mettre à jour si le code change).
export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de" accent="confidentialité" updated="23 novembre 2026">
      <h2>Responsable du traitement</h2>
      <p>
        <Todo>raison sociale et adresse</Todo>. Contact pour toute question sur vos données : <Todo>email dédié</Todo>.
      </p>

      <h2>Données des commerçants (clients du service)</h2>
      <ul>
        <li>Compte : adresse email et mot de passe (le mot de passe est stocké chiffré, personne ne peut le lire).</li>
        <li>Entreprise : nom de l&apos;entreprise, des boutiques et des cartes, liens Google « Écrire un avis », adresses des sites de l&apos;entreprise.</li>
        <li>Finalité : fournir le service (redirection des cartes, tableau de bord, statistiques). Base légale : exécution du contrat.</li>
        <li>Durée : pendant toute la durée du compte. La suppression du compte (Paramètres → Supprimer mon compte) efface ces données.</li>
      </ul>

      <h2>Données des personnes qui scannent une carte</h2>
      <p>
        Lorsqu&apos;une personne scanne une carte, nous enregistrons uniquement : la carte concernée, la date et l&apos;heure, la source (NFC ou QR code), le
        type d&apos;appareil (iPhone, Android, ordinateur ou non identifié) et le fait que la redirection a eu lieu. Nous n&apos;enregistrons{" "}
        <strong>ni adresse IP, ni identifiant, ni cookie</strong> : ces données ne permettent pas d&apos;identifier la personne.
      </p>
      <p>
        Ces scans sont conservés <strong>13 mois</strong>, puis supprimés automatiquement. Notre hébergeur (Vercel) peut conserver des journaux techniques
        contenant l&apos;adresse IP pendant une durée limitée, pour la sécurité et le bon fonctionnement du service.
      </p>
      <p>Après le scan, la personne est envoyée sur Google ou sur le site du commerçant : ses échanges avec ce site relèvent de sa propre politique de confidentialité.</p>

      <h2>Sous-traitants</h2>
      <ul>
        <li>Vercel Inc. (hébergement du site), États-Unis : <Todo>garanties de transfert, ex. clauses contractuelles types / Data Privacy Framework</Todo>.</li>
        <li>Supabase Inc. (base de données, authentification, emails de connexion) : <Todo>région et garanties</Todo>.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Le site utilise uniquement des cookies nécessaires à la connexion à l&apos;espace commerçant. Aucun cookie publicitaire ni de mesure d&apos;audience.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, de portabilité et d&apos;opposition. Depuis votre espace : Paramètres →
        « Exporter mes données » et « Supprimer mon compte ». Pour toute autre demande : <Todo>email dédié</Todo>. Vous pouvez aussi saisir la CNIL
        (cnil.fr).
      </p>
    </LegalPage>
  );
}
