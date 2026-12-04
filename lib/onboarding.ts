// Guide de démarrage du commerçant : étapes cochées automatiquement d'après ses données.

export type OnboardingStep = { key: string; title: string; text: string; done: boolean; href: string; action: string };

export function getOnboardingSteps(input: {
  storeCount: number;
  storesWithAddress: number;
  activeCardCount: number;
  scanCount: number;
}): OnboardingStep[] {
  return [
    {
      key: "store",
      title: "Ajouter une boutique",
      text: "Son nom et son lien Google « Écrire un avis », la destination par défaut de vos cartes.",
      done: input.storeCount > 0,
      href: "/tableau-de-bord/boutiques",
      action: "Ajouter une boutique",
    },
    {
      key: "card",
      title: "Relier une carte",
      text: "Sur votre téléphone, ouvrez d’abord le site Insidy NFC dans votre navigateur et connectez-vous à votre compte. Approchez ensuite le téléphone de la carte neuve, puis touchez « Relier cette carte à ma boutique ».",
      done: input.activeCardCount > 0,
      href: "/tableau-de-bord/cartes",
      action: "Relier une carte",
    },
    {
      key: "scan",
      title: "Faire un premier scan",
      text: "Approchez un téléphone de la carte (ou scannez son QR code) : le scan apparaît ici en 1 à 2 secondes.",
      done: input.scanCount > 0,
      href: "/tableau-de-bord/cartes",
      action: "Voir mes cartes",
    },
    {
      key: "address",
      title: "Ajouter l'adresse de la boutique",
      text: "Pour afficher sa carte Google Maps à côté de vos cartes.",
      done: input.storeCount > 0 && input.storesWithAddress === input.storeCount,
      href: "/tableau-de-bord/boutiques",
      action: "Ajouter l'adresse",
    },
  ];
}
