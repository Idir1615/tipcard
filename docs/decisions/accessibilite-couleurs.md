# Décision à prendre : lisibilité des couleurs de la charte

> Rédigé le 27/11/2026. Contrastes mesurés selon la norme WCAG (minimum 4,5 pour le texte courant, 3 pour les grands titres).

## Déjà corrigé (sans changer la palette)

| Élément | Avant | Après |
|---|---|---|
| Boutons orange (texte crème sur orange) | 2,24 : difficile à lire, surtout en extérieur sur téléphone | Texte **noir** sur orange : ≈ 7,4 |
| Champs de formulaire sur téléphone | Texte en 14 px : l'iPhone zoome à chaque saisie | 16 px sur téléphone |

## À valider (demande de modifier la palette Insidy)

| Élément | Contraste | Norme | Piste |
|---|---|---|---|
| Mots en italique orange des titres (`#ef8949` sur crème) | 2,24 | 3 (grand texte) | Un orange plus foncé pour le texte uniquement (l'orange actuel reste pour les fonds et les décors) |
| Texte gris secondaire (`#7a746b` sur crème) | 4,12 | 4,5 | Gris légèrement plus foncé (ex. `#6b655d`) |
| Messages d'erreur / de succès sur blanc | 4,09 / 4,02 | 4,5 | Teintes un peu plus foncées |

La charte interdit d'ajouter des couleurs sans validation : ces changements sont à décider avec Thibault (et à reporter dans `docs/design-system.md`, partagé avec DecoFlow).
