@AGENTS.md

# Insidy NFC — règles du projet

SaaS de cartes NFC / QR « Laissez-nous un avis Google ». Contexte complet (produit, MVP, données, suite) : `docs/contexte.md`, à lire avant toute action.

## Méthode de travail

- L'assistant code ; Idir pilote et valide. Réponses courtes, en français.
- À chaque étape : expliquer en bref ce qui a été fait et pourquoi (Idir doit pouvoir le présenter à Thibault).
- Proposer l'approche avant les gros choix (schéma, librairie, architecture).
- Ne jamais supposer qu'Idir a lancé une commande ou créé un fichier sans sa confirmation.
- Next.js 16 : lire `node_modules/next/dist/docs/` avant d'écrire du code Next.

## Produit — règles non négociables

- **Tap → destination, toujours.** Jamais de page « Êtes-vous satisfait ? » ni de filtrage d'avis avant Google ; aucune page intermédiaire.
- Destination d'une carte : l'avis Google de sa boutique (par défaut) ou une page du site de l'entreprise. **Un site doit être validé par un admin** (`organization_domains`) et cette validation est revérifiée à chaque scan.
- La route `/n/[code]` (NFC) et `/q/[code]` (QR) : trouver la carte → enregistrer le scan → **302 immédiat** vers la destination. Aucune page intermédiaire. Carte inconnue ou désactivée : page simple, sans erreur technique.
- La puce contient l'adresse du SaaS, jamais l'adresse de destination.
- Une adresse par carte ; code public aléatoire et imprévisible.
- Statuts de carte : `pending` (en attente d'activation), `active`, `disabled`.
- **Tracking honnête** : un scan n'est jamais un avis. Distinguer scans NFC, scans QR, redirections et avis Google. Tout taux scan → avis est affiché comme « estimé ».

## Sécurité

- Isolation stricte entre organisations via la RLS Supabase, dès la première table.
- Rôles dans une entreprise : `owner` (admin de l'organisation), `manager` (responsable d'UNE boutique), `collaborator` (sa/ses cartes, lecture seule). Toute nouvelle table ou fonction respecte ces règles côté base (`is_org_owner`, `is_store_manager`, `can_read_store`), pas seulement à l'affichage.
- Clés uniquement dans `.env.local` (jamais dans le code, un commit ou le chat). `.env.example` liste les noms, sans valeurs.
- Aucune clé secrète dans une variable `NEXT_PUBLIC_`.
- Toute entrée validée côté serveur. Tokens OAuth Google protégés.
- RGPD : durée de conservation des scans définie ; pas de donnée personnelle inutile.

## Code

- Charte graphique Insidy (polices Queens / Suisse Intl, couleurs) : `docs/design-system.md`. Ne pas ajouter de couleur hors palette.
- Stack : Next.js 16 (App Router, pas de `src/`) + TypeScript + Supabase + Tailwind 4 + Vercel.
- **Noms techniques en anglais** (tables, colonnes, variables, fichiers). Textes visibles et adresses en français.

## Git

- Jamais `git add -A` ni `git add .` : ajouter les fichiers nommément.
- Messages de commit en français. Jamais de force push.
- Dépôt GitHub : `Idir1615/insidy-nfc` (privé). À transférer vers l'organisation `vendome-house` quand Thibault aura donné les droits.
