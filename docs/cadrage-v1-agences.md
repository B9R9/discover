# Cadrage v1 : Détour pour les agences de voyage

Note du 2026-12-17. Point de départ : l'app actuelle est trop riche pour une première version. Idée de Baptiste : vendre Détour à une agence de voyage, qui l'offre à ses voyageurs pour leur proposer des activités et des balades pendant leur voyage. Helsinki d'abord, Android seulement.

Rien n'est codé ici. Les choix marqués « proposé » attendent l'accord de Baptiste (section 4).

## 1. Qui utilise l'app, et ce que l'agence y gagne

| | Agence (le client qui paie) | Voyageur (l'utilisateur) |
|---|---|---|
| Qui | Agence ou réceptif qui envoie des voyageurs à Helsinki | Client de l'agence, sur place quelques jours, sans connaître la ville |
| Ce qu'il fait | Choisit pour chaque voyage des activités, des balades et des sorties ; donne un code à ses clients | Entre le code, voit sa carte du voyage, suit les balades, découvre les lieux en photo |
| Ce qu'il attend | Des clients contents sans plus de travail pour l'équipe, une image moderne, un service en plus à vendre | Savoir quoi faire maintenant, à côté, sans chercher ; un souvenir du voyage |

Ce que l'agence y gagne :

- **Un guide sur place à sa marque**, sans guide humain : ses balades et ses bons plans dans la poche du client, pendant tout le séjour.
- **Moins de questions au téléphone** (« on fait quoi ce soir ? ») : les sorties du jour sont dans l'app.
- **Un produit qui se distingue** : la carte qui se dévoile et les photos font un carnet de voyage que le client garde et montre. C'est ce que les concurrents (PDF, liste de liens, appli générique) n'ont pas.
- **Plus tard, un levier de vente** : activités payantes proposées dans l'app, partenariats avec des lieux.

## 2. La v1 minimale

### Le parcours, de bout en bout

1. L'agence envoie à Baptiste le contenu d'un voyage (fichier ou tableau) ; Baptiste le met en ligne.
2. L'agence reçoit un **code de voyage** (ex. `HEL-NOEL-4K7P`), avec un lien et un QR code à mettre dans le carnet de voyage ou l'e-mail de confirmation.
3. Le voyageur installe l'app, entre le code (ou ouvre le lien). Pas de compte, pas d'e-mail.
4. L'app ouvre son voyage : la carte d'Helsinki, les activités et balades de l'agence, les sorties des dates du séjour.
5. À la fin, le voyageur garde son carnet (photos, carte dévoilée) sur son téléphone.

### Garder, cacher, retirer

| Fonction existante | v1 | Pourquoi |
|---|---|---|
| Carte, brouillard, chemin parcouru | Garder | C'est la signature de l'app |
| Photo qui valide un lieu, dissipation | Garder | Le jeu et le souvenir |
| Direction seulement pour un lieu non découvert | Garder pour les lieux OSM, **itinéraire pour les activités de l'agence** (proposé) | L'agence veut que son client trouve l'activité qu'elle a choisie |
| Voyages (démarrer, arrêter, filtre carte), PR 5 | Garder, **créé tout seul par le code de voyage** | Un voyage de l'agence = un voyage dans l'app |
| Balades « Détour » (curées, lisibles sans compte) | Garder, devenues **balades de l'agence** | Déjà le bon modèle : contenu semé par script, lu sans compte |
| Balades audio (écoute), PR 8 | Garder l'écoute, **cacher l'enregistrement** | Un audio guide écrit par l'agence a de la valeur ; enregistrer demande un compte |
| Sorties (événements datés) | Garder, filtrées sur les dates du voyage | « Quoi faire ce soir » |
| Anglais, PR 10 | Garder | La plupart des voyageurs ne lisent pas le français |
| Lieux à toi (spots, chez quelqu'un) | Garder, discret | Local, sans serveur, ne coûte rien |
| Import depuis la galerie, PR 6 | Cacher | Utile, pas essentiel ; une permission de plus à expliquer |
| Rappels de voyage, PR 11 | Cacher | Le voyage a des dates fixes, l'arrêt se fait seul à la date de fin |
| Cercle : amis, posts, mots doux, carte d'un ami, lieux envoyés, J'y vais | Cacher | Demande un compte par e-mail (bloqué faute de domaine) et de la modération |
| Partage d'un voyage aux amis, PR 7 | Cacher | Dépend du Cercle |
| Spots publics, balades dessinées par l'utilisateur | Cacher | Contenu utilisateur à modérer |
| Achats de cartes (déjà cachés) | Retirer du parcours | L'agence paie, pas le voyageur |
| Compte par code e-mail | Cacher | Remplacé par le code de voyage |

« Cacher » veut dire : le code reste, un seul interrupteur par fonction (`features.ts`), rien n'est supprimé.

### Ce qui manque

1. **Le voyage côté serveur** : une table `trips` (code, agence, nom, dates, langue) et ses contenus (`trip_items` : activité, balade ou sortie, avec ordre, jour conseillé, mot de l'agence). Une route `GET /trips/:code`, ouverte sans compte, qui ne reçoit aucune position. La règle « la position reste sur l'appareil » ne change pas.
2. **L'entrée par code** : un écran au premier lancement (« Tu as un code de voyage ? »), le lien `discover://trip/<code>` et son QR. Sans code, l'app montre Helsinki avec les balades Détour (pour la démo et le store).
3. **La saisie du voyage pour l'agence** : en v1, **pas de back-office**. Un fichier JSON par voyage, semé par un script comme `npm run events` et `npm run walks -- seed` le font déjà. Baptiste fait la saisie pour les premières agences. Un formulaire web viendra quand il y aura plusieurs agences.
4. **La marque de l'agence** : son nom et son logo sur l'écran du voyage. Simple, et c'est ce qui fait qu'elle se sent chez elle.
5. **Des chiffres pour l'agence** : combien de codes activés, combien de balades suivies, sans rien sur les déplacements (compteurs anonymes côté serveur). Sans ça, difficile de renouveler le contrat.
6. **Une première agence et un vrai voyage** : 5 à 10 activités, 2 ou 3 balades, écrits avec elle. C'est le test.

## 3. Pitch d'une page pour une agence (plan)

1. **Le problème** : une fois sur place, vos clients sont seuls. Ils vous appellent, ou cherchent sur Google et ratent ce que vous aviez prévu pour eux.
2. **La réponse** : Détour, votre guide dans leur poche. Vos activités, vos balades et les sorties du moment, sur une carte d'Helsinki qui se dévoile au fil de leurs pas.
3. **Comment ça marche pour vous** : vous nous envoyez le programme, vous recevez un code et un QR code à glisser dans le carnet de voyage. C'est tout.
4. **Comment ça marche pour eux** : un code, pas de compte. Ils suivent les balades, prennent les lieux en photo, et repartent avec un carnet de voyage illustré.
5. **Respect de la vie privée** : leurs déplacements restent sur leur téléphone. Vous voyez combien de clients l'utilisent, jamais où ils vont.
6. **Captures d'écran** : carte avec brouillard, balade, fiche d'activité, carnet final.
7. **Offre de lancement** : pilote gratuit sur un voyage, puis prix par voyageur ou forfait annuel (à décider).
8. **Contact**.

## 4. Questions pour Baptiste

Ce qui bloque le code :

1. **Le modèle de prix change-t-il ?** Aujourd'hui : app payante au téléchargement et achats de cartes (`CLAUDE.md`, `product-concept.md`). Pour une agence : app gratuite, contenu débloqué par le code, l'agence paie. Proposé : app gratuite sur le store, achats retirés du parcours. Il faudra mettre à jour `CLAUDE.md` et le concept.
2. **Itinéraire vers les activités de l'agence ?** La règle « lieu non découvert = direction seulement » gêne un voyageur pressé. Proposé : itinéraire pour les activités choisies par l'agence, direction seulement pour le reste.
3. **Quelle agence vises-tu en premier ?** Une agence française qui vend Helsinki, un réceptif finlandais, un hôtel ? Cela fixe la langue du contenu et le pitch.

Ce qui peut attendre :

4. Prix pour l'agence : par voyageur, par voyage, ou forfait annuel ?
5. Marque blanche complète (app au nom de l'agence) ou Détour avec le logo de l'agence ? Proposé : logo seulement en v1.
6. Le code expire-t-il à la fin du voyage, et le carnet reste-t-il lisible après ? Proposé : le contenu de l'agence reste, plus de nouvelles sorties.
7. L'agence veut-elle voir les photos de ses clients (avec leur accord) pour sa communication ? Proposé : pas en v1.

## 5. Les PR ouvertes

Les PR 5 à 12 sont empilées (chacune part de la précédente) et rien n'a été testé sur le téléphone.

| PR | Contenu | Proposé |
|---|---|---|
| 5 | Correctifs, cartes sans achat, lanterne, voyages, filtres | Fusionner : socle de la v1 |
| 6 | Import depuis la galerie | Fusionner, caché |
| 7 | Partage d'un voyage aux amis | Fusionner, caché |
| 8 | Balades audio | Fusionner, enregistrement caché |
| 9 | Rien ne se chevauche | Fusionner |
| 10 | Anglais | Fusionner : indispensable |
| 11 | Rappels de voyage | Fusionner, caché |
| 12 | Brouillons de confidentialité | Fusionner, à revoir pour le cas agence (qui est responsable des données) |

Pourquoi tout fusionner plutôt que fermer : les PR 9, 10 et 12, utiles à la v1, partent des PR 6 à 8. Les détacher demanderait de les refaire sur la PR 5, avec des conflits. Fusionner dans l'ordre puis cacher par interrupteur coûte moins, et rien n'est perdu si une agence demande le partage ou le Cercle plus tard. L'autre voie, si tu préfères une base plus petite : fusionner 5, 9 et 10 seulement (refaites sur 5), et laisser 6, 7, 8 et 11 ouvertes en attente.

## 6. Étapes proposées après accord

1. Fusionner la pile, tester sur le téléphone (jamais fait).
2. Interrupteurs `features.ts` et parcours sans compte ni achat.
3. Voyage côté serveur, code et lien, écran d'entrée du code.
4. Itinéraire pour les activités de l'agence (si question 2 = oui).
5. Logo de l'agence, compteurs anonymes.
6. Un voyage pilote avec une agence, en vrai à Helsinki.

Chaque étape aura sa phase dans `docs/roadmap.md`, validée avant de coder.
