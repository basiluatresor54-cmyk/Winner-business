# BASILUA TECH · Réseau & Vente — sources des mises à jour

L'application en ligne est un seul fichier : `en-ligne/index.html` (copié dans le dépôt `reseau-vente`).
Chaque amélioration est écrite à part ici, puis ajoutée à la fin de `index.html` (sans rien enlever).

| Fichier | Rôle |
|---|---|
| `prepaid.py` | Case « Déjà payé » (le client a envoyé l'argent, reste la livraison) |
| `relance.js` + `relance.sql`, `contact.sql` | Relancer un livreur, passer à un autre livreur, « Vu », cliente contactée |
| `cashguard.py` | Confirmation des paiements d'abonnement en espèces |
| `gm.js` | Répertoire clients, message groupé, catégories, prospects, suivis, pastilles de couleur |
| `photos.js` + `vitrine_gerant.sql` | Photos rangées dans le stockage en ligne (données plus légères) |
| `todo.js` | Accueil « À faire aujourd'hui » |
| `pw.js` + `pw.sql` | Mot de passe oublié : code de secours du patron, demandes de l'équipe |
| `help.js` | Aide « ? » sur chaque écran (questions + recherche + vidéos YouTube), loupe en haut |
| `formation.js` | Formation : les 32 vidéos de la chaîne, étape par étape, avec progression |
| `excel.js` + `errlog.sql` | Sauvegarde Excel (plusieurs feuilles), journal des erreurs |
| `marketing.js` + `marketing.sql` | Clients à relancer, messages à mes clients, annonce dans l'app (Admin) ; aide au démarrage ; « Faire ma pub » pour les vendeurs |
| `newcomer.js` | Premier jour simple : « Vos premiers pas » une étape à la fois avec sa vidéo, écrans vides qui expliquent, boutique d'exemple à effacer |
| `tidy.py` | Rangement : même résultat, affichage plus rapide |
| `*_apply.py` | Scripts qui ajoutent chaque morceau dans `index.html` |

Règles : on n'enlève rien, on ajoute ; on teste avant chaque mise en ligne ; aucune clé secrète dans l'application (seulement la clé publique).
