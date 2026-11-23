# Checklist avant de vendre Insidy NFC

> Rédigée le 23/11/2026 par Idir. À parcourir avec Thibault.
> ✅ = fait · 🟡 = brouillon prêt, à valider · ⬜ = à faire

## 🔴 Bloquant : impossible de vendre sans

| | Sujet | Pourquoi | Qui décide |
|---|---|---|---|
| 🟡 | **Mentions légales, conditions générales, confidentialité** | Obligatoires pour vendre en ligne. Pages en ligne (`/mentions-legales`, `/conditions`, `/confidentialite`) avec les zones **[À COMPLÉTER]** surlignées | Thibault (contenu juridique, idéalement relu par un juriste) |
| ⬜ | **Contrat de sous-traitance RGPD (DPA)** | Nous traitons des données pour le compte des commerçants | Thibault |
| ⬜ | **Paiement (Stripe)** : abonnement, factures, TVA | Rien n'est encaissé aujourd'hui | Thibault (compte Stripe, tarifs) |
| ⬜ | **Hébergement payant** | Vercel gratuit **interdit en usage commercial** ; Supabase gratuit **met le projet en pause après ~1 semaine sans activité** → toutes les cartes cesseraient de fonctionner | Thibault (budget, compte) |
| ⬜ | **Domaine définitif** (ex. : `go.insidy.com`) | Écrit dans chaque carte : à fixer **avant** toute production en série. Voir [verrouillage des cartes](verrouillage-cartes-nfc.md) | Thibault |

## 🟠 Important : dès les premiers clients

| | Sujet | Pourquoi | Qui |
|---|---|---|---|
| ⬜ | **Emails envoyés depuis notre domaine** (SMTP personnalisé) | Les emails Supabase par défaut sont **limités à quelques envois par heure** : au-delà, plus personne ne peut s'inscrire ni réinitialiser son mot de passe | Nécessite le domaine, puis configuration |
| ⬜ | **Parcours de commande des cartes** | Comment un commerçant commande et reçoit ses cartes | Thibault (process), puis développement |
| ✅ | **Export des données / suppression du compte** (RGPD) | Paramètres → « Exporter mes données » / « Supprimer mon compte » | Fait |
| ⬜ | **Inviter un collègue** dans son entreprise | Un gérant voudra donner l'accès à son équipe | Développement (sans validation nécessaire) |
| ⬜ | **Sauvegardes et alerte si le site tombe** | Si la redirection tombe, toutes les cartes sont inutilisables | Plan payant + configuration |
| ✅ | **Sécurité** : isolation entre entreprises, liste fermée des liens Google, en-têtes HTTP, espace admin invisible (404) | — | Fait, couvert par des tests |

## 🟢 Valeur ajoutée

| | Sujet | Note |
|---|---|---|
| ⬜ | **Avis Google dans le tableau de bord** (API Google Business Profile) | Justifie l'offre Pro. **Demande d'accès à faire tôt** : plusieurs semaines de délai |
| ⬜ | Redirection vers le site de l'entreprise | Voir [destinations-sites-entreprise.md](destinations-sites-entreprise.md) |
| ⬜ | QR code avec le logo, alertes, multi-boutique pour les enseignes | Après le lancement |
