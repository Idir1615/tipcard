# Intégration Google Places API — analyse et plan

> Rédigé le 23/11/2026. **Statut : développé le 23/11/2026 en mode « 100 % gratuit »** (migration 0013). Activé dès que `GOOGLE_PLACES_API_KEY` est renseignée.
> Prérequis bloquant : un projet Google Cloud avec facturation (compte d'Insidy, à décider avec Thibault).
> Règles Google vérifiées le 23/11/2026 sur la documentation officielle (sources en fin de document) ; elles changent souvent : à revérifier avant la mise en production.

## 1. Analyse : où ça s'intègre dans l'existant

| Existant | Ce que Places change |
|---|---|
| `stores` (nom, `google_review_url` collé à la main) | Le commerçant **cherche** son établissement ; le lien d'avis est **généré** à partir du Place ID : `https://search.google.com/local/writereview?placeid=<id>`. Ce format est déjà dans notre liste fermée (migration 0007) : la redirection des cartes ne change pas. |
| Redirection `/n/` `/q/` (`record_scan`) | **Aucun changement.** Elle ne fait jamais d'appel à Google (rapidité, coût nul par scan). |
| Statistiques de scans | **Aucun changement.** Les avis Google sont affichés à part, avec leur source : un scan n'est jamais un avis. |
| RLS « members manage stores » (owner et manager) | Conservée. Les nouvelles colonnes suivent la même policy. |

**Choix d'architecture : tout passe par le serveur.**
Le navigateur ne parle jamais à Google : il appelle nos routes, qui appellent Places API (New) avec une clé serveur. Avantages : clé jamais exposée, contrôle d'accès (utilisateur connecté), quota par entreprise, Field Masks maîtrisés.

**Pas de Maps JavaScript API au départ** : la recherche par nom ou adresse suffit, et une carte interactive ajoute une 2ᵉ clé, un coût par affichage et des conditions supplémentaires. À reconsidérer plus tard.

## 2. Règles Google qui conditionnent le design

| Règle | Conséquence pour nous |
|---|---|
| Le **Place ID** peut être stocké indéfiniment | On stocke `google_place_id` dans `stores`. |
| Latitude / longitude : conservation **30 jours maximum** (conditions EEE) | On **ne les stocke pas** (inutiles sans carte). |
| Les autres contenus Google (adresse, téléphone, horaires, note, avis, photos) : stockage restreint | **Pas de copie en base.** La fiche Google est rechargée en direct quand le commerçant l'ouvre. |
| Avis : afficher l'**auteur** (nom, photo, lien) et l'attribution **Google Maps** (logo non modifié, ou le texte « Google Maps ») ; préciser que les avis sont triés par pertinence | Composant d'affichage dédié qui respecte ces règles. |
| Places API renvoie **5 avis maximum** | Affiché tel quel ; la totalité des avis = Google Business Profile API (autre projet, connexion du propriétaire). |
| Facturation : un appel est facturé au **SKU le plus cher** des champs demandés | Field Masks stricts, et un seul appel de détails par sélection. |

**Point à valider (zone grise)** : le nom et l'adresse affichés en préremplissage. Proposition : le commerçant les **confirme ou corrige** avant d'enregistrer ; on stocke alors *ses* données (nom de boutique), pas une copie de Google. L'adresse Google n'est pas stockée.

## 3. Parcours commerçant

1. Mes boutiques → **+ Ajouter une boutique** → onglet « Rechercher sur Google » (l'ajout manuel actuel reste possible).
2. Il tape « MBS Design » ou une adresse : suggestions Google (Autocomplete New, avec jeton de session) dès 3 caractères, avec 300 ms d'attente entre deux frappes.
3. Plusieurs adresses ? Chaque suggestion affiche nom **et** adresse : il choisit la bonne.
4. Fiche aperçu (Place Details) : nom, adresse, note, nombre d'avis, 5 avis, site, téléphone, horaires.
5. **Associer cet établissement** → la boutique est créée avec le nom confirmé, le Place ID et le lien d'avis généré.
6. Ensuite, dans la fiche boutique : bouton **« Voir la fiche Google »** (chargée à la demande, pas à chaque affichage de la liste, pour maîtriser les coûts).
7. Bonus utile : le site internet trouvé sur Google peut être proposé à la déclaration dans « Sites de l'entreprise » (toujours validé par un admin).

## 4. Fichiers

### À créer
| Fichier | Rôle |
|---|---|
| `supabase/migrations/0013_google_places.sql` | Colonnes `stores.google_place_id` ; table `google_api_usage` + fonction `consume_google_quota` (quota par entreprise et par jour) |
| `lib/google-places.ts` | Client serveur Places API (New) : `autocomplete`, `placeDetails`, Field Masks, conversion vers nos types, gestion des erreurs (403, 429, 5xx), délai max |
| `app/tableau-de-bord/boutiques/google/suggestions/route.ts` | Route serveur : suggestions (connecté + quota) |
| `app/tableau-de-bord/boutiques/google/details/route.ts` | Route serveur : fiche d'un établissement (connecté + quota) |
| `components/GooglePlaceSearch.tsx` | Client : barre de recherche, suggestions, jeton de session, sélection |
| `components/GooglePlaceCard.tsx` | Affichage : note, avis avec auteurs, horaires, attribution Google Maps |
| `tests/google-places.test.ts` | Tests (voir section 7) |

### À modifier
| Fichier | Modification |
|---|---|
| `app/tableau-de-bord/actions.ts` | `createStoreFromPlace` : revalide le Place ID côté serveur, génère le lien d'avis, crée la boutique |
| `app/tableau-de-bord/boutiques/page.tsx` | Bouton « + Ajouter une boutique » avec les 2 modes ; « Voir la fiche Google » par boutique |
| `lib/validation.ts` | `PLACE_ID_PATTERN`, `buildGoogleReviewUrl(placeId)` |
| `next.config.ts` | Autoriser les photos d'auteurs Google (`images.remotePatterns`) si on utilise `next/image` |
| `.env.example`, `README.md`, `tests/security.test.ts` | Nouvelle variable, documentation, fonction SQL protégée |

## 5. Supabase (migration 0013)

- `stores.google_place_id text` : facultatif, format contrôlé (`^[A-Za-z0-9_-]{10,300}$`), unique **par entreprise** (une entreprise ne relie pas deux fois le même établissement ; deux entreprises différentes, si : c'est l'admin qui arbitre).
- `google_api_usage (organization_id, day, calls)` + `consume_google_quota()` (security definer) : refuse au-delà d'un plafond, par exemple **300 appels par entreprise et par jour**. Protège la facture contre un bug ou un abus.
- Pas de latitude/longitude, pas de copie des avis.
- RLS : inchangée pour `stores` ; `google_api_usage` sans lecture directe (fonction uniquement).

## 6. Sécurité et coûts techniques

- `GOOGLE_PLACES_API_KEY` : **serveur uniquement** (jamais `NEXT_PUBLIC_`), dans `.env.local` et Vercel.
- Dans Google Cloud : clé **restreinte à Places API (New)** ; **plafond de requêtes par jour** sur l'API ; **alerte budget** (ex. : 50 €/mois). La restriction par adresse IP n'est pas possible sur Vercel (IP variables) : ces plafonds la remplacent.
- Field Masks explicites, jamais `*`.
- Jeton de session : créé par le navigateur (`crypto.randomUUID()`), un par recherche, jamais réutilisé.
- Erreurs : message clair au commerçant (« Recherche Google momentanément indisponible »), jamais de détail technique ; l'ajout manuel reste disponible.

## 7. Tests Vitest

- `buildGoogleReviewUrl` produit un lien accepté par `isGoogleReviewUrl` (liste fermée existante).
- `PLACE_ID_PATTERN` : vrais Place ID acceptés ; injections, chaînes vides ou trop longues refusées.
- Conversion de la réponse Places → nos types : champs manquants (pas d'avis, pas de site, pas d'horaires) gérés sans erreur.
- Client Places avec `fetch` simulé : Field Mask envoyé, jeton de session transmis, 403 / 429 / panne → erreur propre.
- Routes : refus sans connexion ; refus quand le quota est dépassé.
- Sécurité : `consume_google_quota` et `google_api_usage` inaccessibles à un visiteur non connecté.

## 8. Variables d'environnement

```
# Clé Google Places API (New), restreinte à cette API. Serveur uniquement : jamais NEXT_PUBLIC_.
GOOGLE_PLACES_API_KEY=
```

## 9. Estimation des coûts (tarifs relevés le 23/11/2026, en dollars)

- Une recherche qui **se termine par une sélection** : les suggestions sont gratuites (session) et l'appel de détails est facturé **Place Details Enterprise + Atmosphere** : **1 000 appels gratuits par mois**, puis **25 $ pour 1 000**.
- Une recherche **abandonnée** (aucune sélection) : seules les suggestions sont facturées (SKU Autocomplete Requests). C'est faible, mais à surveiller.
- Chaque ouverture de **« Voir la fiche Google »** = 1 appel Enterprise + Atmosphere.

| Usage mensuel | Appels de détails | Coût estimé |
|---|---|---|
| 50 commerçants, 5 consultations chacun | ≈ 300 | 0 $ (dans la gratuité) |
| 300 commerçants, 10 consultations | ≈ 3 300 | ≈ 58 $ |
| 1 000 commerçants, 10 consultations | ≈ 11 000 | ≈ 250 $ |

À rapprocher du prix de l'abonnement : la fiche Google est un bon argument pour l'offre « Pro ».

## 10. Plan de développement

1. **Thibault** : projet Google Cloud + facturation, activation de Places API (New), clé restreinte, plafond journalier, alerte budget.
2. Migration 0013 (Place ID, quota) + tests de sécurité.
3. `lib/google-places.ts` + tests (sans réseau, `fetch` simulé).
4. Routes serveur (suggestions, détails) avec connexion et quota.
5. Recherche et sélection dans « Mes boutiques » ; association → lien d'avis généré.
6. Fiche Google (note, avis, horaires) avec les attributions exigées.
7. Test réel sur 3 établissements (un seul site, une enseigne à plusieurs adresses, un établissement sans avis), puis suivi des coûts dans Google Cloud pendant 2 semaines.

Plus tard : Maps JavaScript (carte), photos (SKU Place Photos, attribution obligatoire), Google Business Profile API (tous les avis, réponses ; demande d'accès à faire tôt).

## Sources (consultées le 23/11/2026)

- [Places API Usage and Billing](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing)
- [Autocomplete (New) and session pricing](https://developers.google.com/maps/documentation/places/web-service/session-pricing)
- [Google Maps Platform core services pricing list](https://developers.google.com/maps/billing-and-pricing/pricing)
- [Changes to Google Maps Platform … monthly credit (FAQ)](https://developers.google.com/maps/billing-and-pricing/faq)
- [Policies and attributions for Places API](https://developers.google.com/maps/documentation/places/web-service/policies)
- [Google Maps Platform EEA Service Specific Terms](https://cloud.google.com/terms/maps-platform/eea/maps-service-terms)

## Mise en service sans aucun coût (à faire par la personne qui crée le compte Google Cloud)

Insidy bloque déjà les appels avant les seuils gratuits (900 fiches et 8 000 suggestions par mois, 30 fiches et 300 suggestions par entreprise et par jour). Ces réglages Google ajoutent un 2e filet :

1. [console.cloud.google.com](https://console.cloud.google.com) → nouveau projet « Insidy NFC » → associer un compte de facturation (carte bancaire exigée par Google, même pour la gratuité).
2. APIs et services → Bibliothèque → activer **Places API (New)** uniquement.
3. Identifiants → Créer une clé API → **Restreindre la clé** : API = Places API (New) seulement.
4. APIs et services → Places API (New) → **Quotas** : limiter les requêtes **Place Details** à **30 par jour** et **Autocomplete** à **300 par jour** (Google refuse au lieu de facturer).
5. Facturation → **Budgets et alertes** : budget de 1 €, alertes à 50 % et 100 %.
6. Copier la clé dans `.env.local` et dans Vercel (Settings → Environment Variables) sous le nom `GOOGLE_PLACES_API_KEY`, puis redéployer.
7. Suivre la consommation dans Admin → Vue globale (« Google Places : quota gratuit du mois »).
