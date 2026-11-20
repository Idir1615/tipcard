# DecoFlow — Design System
> Document de référence pour Claude Code. À placer à la racine du repo et mentionner dans CLAUDE.md.

---

## Polices disponibles

| Famille | Fichiers | Graisses |
|---|---|---|
| `Queens` | `QueensCondensed_W-Regular.woff2/.woff`, `QueensCondensed-Regular.ttf`, `QueensCondensed-Italic.ttf` | 400 normal, 400 italic |
| `SuisseIntl` | `SuisseIntl-Regular`, `SuisseIntl-Medium`, `SuisseIntl-Bold` (.otf + .ttf) | 400, 500, 700 |

**Règle d'usage — simple et stricte :**
- `Queens` → tous les titres (H1, H2), en regular ou italic selon l'effet voulu. L'italic crée une tension éditoriale, à utiliser pour mettre un mot en valeur.
- `SuisseIntl` → tout le reste sans exception : H3, sous-titres, accroche, corps de texte, boutons, labels, navigation, badges, inputs. En regular (400), medium (500) ou bold (700) selon le contexte.

---

## Couleurs

### Palette principale

| Nom | Hex | Usage |
|---|---|---|
| Cream | `#f6f1eb` | Arrière-plan global de toute l'interface |
| Orange | `#ef8949` | Accent principal — CTA primaire, highlights, éléments à attirer l'œil |
| Lilas | `#cac8f6` | Accent secondaire — fonds de cards, badges doux, sections alternées |
| Violet | `#a4a2ed` | Accent tertiaire — boutons secondaires, icônes actives, hover states |
| Beige | `#dab591` | Accent chaleureux — illustrations, séparateurs décoratifs, fonds de sections |

### Textes

| Nom | Hex | Usage |
|---|---|---|
| Texte dark | `#1a1814` | Texte sur fond cream, beige ou lilas |
| Texte light | `#f6f1eb` | Texte sur fond orange, violet ou sections foncées |
| Texte muted | `#7a746b` | Texte secondaire, légendes, placeholders, métadonnées |

### Fonds

| Nom | Hex | Usage |
|---|---|---|
| Bg global | `#f6f1eb` | Fond de page principal |
| Bg subtle | `#ede8e1` | Fond de cards, inputs, zones encadrées |
| Bg inverse | `#1a1814` | Sections à fond sombre (footer, hero alternatif) |

### Divers

| Nom | Hex | Usage |
|---|---|---|
| Bordure | `#d8d2c8` | Bordures neutres, dividers |
| Focus | `#a4a2ed` | Outline focus — accessibilité |
| Erreur | `#d94f3d` | Messages d'erreur — exception palette |
| Succès | `#4d8c5e` | Confirmations — exception palette |

> ⚠️ **Règle stricte** : ne pas introduire d'autres couleurs sans validation. L'erreur et le succès sont les seules exceptions autorisées à la palette principale.

---

## Typographie — Règles par élément

> Les tailles sont indicatives — Claude Code les adapte au contexte. Ce qui est non négociable : le choix de la famille et du style.

### Titres H1 / H2
- Police : `Queens`, weight 400, normal ou **italic**
- L'italic est encouragé pour mettre un mot clé en tension visuelle
- Le mot en italic peut prendre la couleur `#ef8949` pour l'accentuer davantage
- Couleur : `#1a1814` sur fond clair — `#f6f1eb` sur fond foncé

### H3 — Sous-titre de bloc, titre de card
- Police : `SuisseIntl`, weight 700
- Couleur : `#1a1814` ou `#f6f1eb` selon fond

### Accroche / Tagline
- Police : `SuisseIntl`, weight 400
- Couleur : `#7a746b` sur fond clair — `#f6f1eb` à 70% opacité sur fond foncé

### Corps de texte
- Police : `SuisseIntl`, weight 400
- Couleur : `#1a1814`

### Texte secondaire / Légende
- Police : `SuisseIntl`, weight 400
- Couleur : `#7a746b`

### Label / Eyebrow
- Police : `SuisseIntl`, weight 500, MAJUSCULES, letter-spacing généreux
- Couleur : `#ef8949` ou `#a4a2ed` selon contexte

---

## Boutons

### Primaire (CTA principal)
- Fond : `#ef8949` — Texte : `#f6f1eb`
- Police : `SuisseIntl` weight 500, uppercase
- Hover : `#e07a3a`

### Secondaire
- Fond : `#a4a2ed` — Texte : `#f6f1eb`
- Hover : `#8e8cd8`

### Ghost / Outline
- Fond : transparent — Border : `1.5px solid #1a1814` — Texte : `#1a1814`
- Hover : fond `#1a1814`, texte `#f6f1eb`

### Doux (actions secondaires, inside cards)
- Fond : `#cac8f6` — Texte : `#1a1814`
- Hover : `#b8b6f0`

---

## Badges / Tags

| Type | Fond | Texte | Usage |
|---|---|---|---|
| Neutre | `#ede8e1` | `#7a746b` | Statut par défaut |
| Actif | `#cac8f6` | `#1a1814` | Validé, actif, envoyé |
| Accent | `#ef8949` | `#f6f1eb` | Nouveau, à l'attention |
| Violet | `#a4a2ed` | `#f6f1eb` | Badge spécial (ex : Collectif Insidy) |
| Beige | `#dab591` | `#1a1814` | Catégorie, tag neutre chaud |

- Police : `SuisseIntl` weight 500, uppercase
- Border-radius : `4px` ou `999px` (pill)

---

## Règles générales

- **Arrière-plan global toujours `#f6f1eb`** — jamais blanc pur
- **Queens ne s'utilise que pour les titres** — jamais en UI (boutons, labels, nav)
- **Pas d'ombre portée agressive** — `box-shadow: 0 2px 12px rgba(26,24,20,0.07)` max
- **Border-radius** : `6px` boutons/inputs — `12px` cards — `999px` pills
- **Images produit** : toujours sur fond `#ede8e1` ou `#f6f1eb`, jamais fond blanc pur
- **Pas de couleur error/success dans les éléments décoratifs**