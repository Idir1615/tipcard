// Réponses types aux avis Google : un point de départ que le commerçant relit et personnalise avant de publier.
// Plusieurs variantes par note, pour éviter des réponses toutes identiques (moins naturelles pour les clients).

export type ReplyTemplate = { label: string; text: string };

// « Estelle Drct » → « Estelle » ; auteur anonyme → pas de prénom.
export function firstName(author: string): string | null {
  const name = author.trim().split(/\s+/)[0] ?? "";
  if (!name || author === "Utilisateur Google") return null;
  return name;
}

export function replyTemplates(rating: number | null, author: string, storeName: string): ReplyTemplate[] {
  const name = firstName(author);
  const hello = name ? `Bonjour ${name}` : "Bonjour";
  const thanks = name ? `Merci beaucoup ${name}` : "Merci beaucoup";
  const shop = storeName.trim() || "notre établissement";

  if (rating !== null && rating >= 4) {
    return [
      {
        label: "Remerciement",
        text: `${thanks} pour ce super avis ! Toute l'équipe de ${shop} est ravie que vous ayez passé un bon moment. Au plaisir de vous revoir très vite !`,
      },
      {
        label: "Chaleureux",
        text: `${hello}, un grand merci pour vos mots qui font plaisir à toute l'équipe ! Nous vous attendons avec plaisir pour votre prochaine visite chez ${shop}.`,
      },
      { label: "Court", text: `${thanks}, ravis que vous ayez apprécié ! À très bientôt chez ${shop}.` },
    ];
  }
  if (rating !== null && rating <= 2) {
    return [
      {
        label: "Excuses",
        text: `${hello}, merci d'avoir pris le temps de nous écrire. Nous sommes sincèrement désolés que votre expérience n'ait pas été à la hauteur. Nous aimerions en savoir plus pour corriger le tir : n'hésitez pas à nous contacter directement. L'équipe de ${shop}`,
      },
      {
        label: "Nouvelle chance",
        text: `${hello}, nous regrettons vivement ce que vous décrivez : ce n'est pas l'accueil que nous voulons offrir. Vos remarques ont été transmises à toute l'équipe, et nous serions heureux de vous recevoir à nouveau pour vous montrer le meilleur de ${shop}.`,
      },
    ];
  }
  // 3 étoiles, ou avis sans note.
  return [
    {
      label: "Merci + progrès",
      text: `${hello}, merci pour votre avis. Nous sommes contents que certains points vous aient plu, et nous prenons note de vos remarques pour nous améliorer. Au plaisir de vous revoir chez ${shop} !`,
    },
    { label: "Court", text: `${thanks} pour votre retour, il nous aide à progresser. À bientôt chez ${shop} !` },
  ];
}
