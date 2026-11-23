// Prépare des cartes vierges (statut « pending ») et affiche les adresses à écrire sur les puces.
// Réservé à l'admin Insidy (clé secrète). Usage : node --env-file=.env.local scripts/create-cards.mjs 5
// Préférer l'espace admin (/admin/cartes) : lots nommés, export CSV, journal des actions.

import { randomInt } from "node:crypto";

// Sans caractères ambigus (0/O, 1/l/I) pour pouvoir recopier le code à la main.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://insidy-nfc.vercel.app";

const count = Number(process.argv[2] ?? 1);
if (!Number.isInteger(count) || count < 1 || count > 500) {
  console.error("Nombre de cartes invalide (entre 1 et 500).");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Variables Supabase manquantes : lancer avec --env-file=.env.local");
  process.exit(1);
}

const generateCode = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const rows = Array.from({ length: count }, () => ({ code: generateCode() }));

const response = await fetch(`${url}/rest/v1/cards`, {
  method: "POST",
  headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=representation" },
  body: JSON.stringify(rows),
});
if (!response.ok) {
  console.error("Échec :", response.status, await response.text());
  process.exit(1);
}

const cards = await response.json();
console.log(`${cards.length} carte(s) créée(s) :\n`);
for (const card of cards) {
  console.log(`Code ${card.code}   NFC : ${SITE_URL}/n/${card.code}   QR : ${SITE_URL}/q/${card.code}`);
}
