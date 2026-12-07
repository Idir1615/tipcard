import type { NextConfig } from "next";

// En-têtes de sécurité envoyés sur toutes les pages.
const SECURITY_HEADERS = [
  // Interdit d'afficher le site dans une iframe d'un autre site (clickjacking : faux bouton par-dessus « Désactiver »…).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Le navigateur ne devine pas le type d'un fichier (ex. : un faux PNG exécuté comme script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // N'envoie que le domaine (pas le chemin ni les paramètres) aux sites externes.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Le site n'utilise ni caméra, ni micro, ni géolocalisation.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Développement uniquement : ouvrir le site local depuis un téléphone du même Wi-Fi (adresse 192.168.x.x).
  allowedDevOrigins: ["192.168.*.*"],
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
