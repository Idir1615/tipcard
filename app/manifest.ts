import type { MetadataRoute } from "next";

// Application installable (PWA) : « Ajouter à l'écran d'accueil » ouvre directement l'espace commerçant.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Insidy NFC",
    short_name: "Insidy NFC",
    description: "Vos cartes NFC et QR, vos scans et vos avis Google.",
    start_url: "/tableau-de-bord",
    display: "standalone",
    background_color: "#f6f1eb",
    theme_color: "#f6f1eb",
    lang: "fr",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
