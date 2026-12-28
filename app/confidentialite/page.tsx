import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Confidentialité — Insidy NFC" };

// Contenu fidèle au fonctionnement réel du service (à mettre à jour si le code change).
export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de" accent="confidentialité" updated="28 décembre 2026">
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

      <h2>Connexion de votre compte Google (facultatif)</h2>
      <p>
        L&apos;administrateur d&apos;une entreprise peut connecter le compte Google qui gère ses fiches d&apos;établissement, pour voir tous ses avis Google
        dans le tableau de bord et y répondre. Cette connexion passe par Google (autorisation « Google Business Profile ») ; nous ne voyons jamais votre mot de
        passe Google.
      </p>
      <ul>
        <li>Données lues chez Google : l&apos;adresse email du compte Google, la liste de vos fiches d&apos;établissement (nom, adresse) et leurs avis.</li>
        <li>
          Usage : uniquement afficher vos fiches et vos avis dans votre tableau de bord, et publier sur Google les réponses que vous écrivez. Aucune autre
          utilisation, aucune revente, aucune publicité.
        </li>
        <li>
          Conservation : les avis ne sont <strong>jamais enregistrés</strong> chez nous, ils sont lus en direct chez Google à chaque affichage. Nous
          conservons seulement l&apos;adresse email du compte Google, la fiche reliée à chaque boutique et un jeton d&apos;accès, <strong>chiffré</strong>,
          lisible uniquement par notre serveur.
        </li>
        <li>
          Arrêt : Paramètres → Compte Google → « Déconnecter » supprime le jeton et révoque l&apos;accès chez Google. Vous pouvez aussi retirer l&apos;accès
          depuis myaccount.google.com/permissions. La suppression de l&apos;entreprise efface ces données.
        </li>
      </ul>
      <p>
        L&apos;utilisation des informations reçues des API Google respecte les{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
          Règles relatives aux données utilisateur des services API Google
        </a>
        , y compris les exigences d&apos;utilisation limitée.
      </p>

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
