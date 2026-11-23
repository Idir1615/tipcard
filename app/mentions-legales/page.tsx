import type { Metadata } from "next";
import { LegalPage, Todo } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Mentions légales — Insidy NFC" };

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions" accent="légales" updated="23 novembre 2026">
      <h2>Éditeur du site</h2>
      <p>
        <Todo>raison sociale</Todo>, <Todo>forme juridique</Todo> au capital de <Todo>montant</Todo> €<br />
        Siège social : <Todo>adresse</Todo>
        <br />
        RCS : <Todo>ville et numéro</Todo> · SIRET : <Todo>numéro</Todo> · TVA intracommunautaire : <Todo>numéro</Todo>
        <br />
        Contact : <Todo>email de contact</Todo>
      </p>
      <p>
        Directeur de la publication : <Todo>nom</Todo>
      </p>

      <h2>Hébergement</h2>
      <p>
        Site : Vercel Inc., États-Unis (<Todo>adresse postale de Vercel, à reprendre sur vercel.com/legal</Todo>).
        <br />
        Base de données et authentification : Supabase Inc. (région de stockage : <Todo>région du projet Supabase</Todo>).
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        Les textes, la charte graphique et le logiciel Insidy NFC sont la propriété de <Todo>raison sociale</Todo>. Les polices de caractères sont utilisées
        sous licence. Google est une marque de Google LLC ; Insidy NFC n&apos;est ni affilié à Google, ni approuvé par Google.
      </p>
    </LegalPage>
  );
}
