# Cadrage v1 : Détour pour les agences de voyage

Note du 2026-12-17. Point de départ : l'app actuelle est trop riche pour une première version. Idée de Baptiste : vendre Détour à une agence de voyage, qui l'offre à ses voyageurs pour leur proposer des activités et des balades pendant leur voyage. Helsinki d'abord, Android seulement.

Rien n'est codé ici. Les choix marqués « proposé » attendent l'accord de Baptiste (section 4).

**Deux publics, une seule app** (précision de Baptiste, 2026-12-17) : l'app est aussi proposée au grand public, pas seulement par l'agence. Le même Détour sert les deux : sans code, on a Helsinki et les balades Détour ; avec un code d'agence, on a en plus le voyage et les balades du Welcome Host. **Aucun contact avec Comptoir tant que le produit n'est pas prêt.**

## 1. Qui utilise l'app, et ce que chacun y gagne

| | Agence (le client qui paie) | Voyageur (l'utilisateur) |
|---|---|---|
| Qui | Agence ou réceptif qui envoie des voyageurs à Helsinki | Client de l'agence, sur place quelques jours, sans connaître la ville |
| Ce qu'il fait | Choisit pour chaque voyage des activités et des balades ; donne un code à ses clients | Entre le code, voit sa carte du voyage, suit les balades, découvre les lieux en photo |
| Ce qu'il attend | Des clients contents sans plus de travail pour l'équipe, une image moderne, un service en plus à vendre | Savoir quoi faire maintenant, à côté, sans chercher ; un souvenir du voyage |

Le **grand public** (touriste en individuel, habitant curieux) télécharge l'app sur le store, sans code. Il a Helsinki, le brouillard, les lieux à découvrir, les balades Détour, les lieux touristiques, cafés et restaurants. C'est aussi la vitrine que l'agence peut essayer seule avant de signer, et ce qui fait vivre l'app hors des voyages vendus.

Ce que l'agence y gagne :

- **Un guide sur place à sa marque**, sans guide humain : ses balades et ses bons plans dans la poche du client, pendant tout le séjour.
- **Moins de questions au téléphone** (« on fait quoi ce soir ? ») : les bonnes adresses et les balades sont dans l'app.
- **Un produit qui se distingue** : la carte qui se dévoile et les photos font un carnet de voyage que le client garde et montre. C'est ce que les concurrents (PDF, liste de liens, appli générique) n'ont pas.
- **Plus tard, un levier de vente** : activités payantes proposées dans l'app, partenariats avec des lieux.

## 1 bis. Cible : Comptoir des Voyages

Première agence visée (choix de Baptiste du 2026-12-17) : Comptoir des Voyages, agence française de voyages sur mesure.

Ce qu'on sait d'elle, d'après son site et la presse (vérifié le 2026-12-17) :

- Elle vend Helsinki dans plusieurs voyages : « Trio finlandais » (train Helsinki, Turku, Tampere, 7 jours), « Sous le soleil de minuit » (famille, Helsinki puis Laponie, 7 jours), « Le grand tour de la Baltique » (ferry, 11 jours), « Des saunas aux banyas ».
- Elle a **déjà une application, Luciole**, gratuite pour ses clients depuis 2016 : formalités, vols, bons d'hôtel, itinéraire personnalisé, GPS hors ligne, « autour de moi » en douze catégories, carnet après le voyage, album souvenirs à imprimer.
- Elle a des **Welcome Hosts à Helsinki** (des habitants qui accueillent ses voyageurs et donnent leurs adresses) et une sélection « Secrets de Comptoir ». **Baptiste est lui-même Welcome Host pour Comptoir à Helsinki** : il a le contact, il connaît les voyageurs et leurs questions, et le contenu du prototype vient de lui.

Conséquence pour le pitch : on ne remplace pas Luciole, qui fait déjà la logistique, le GPS et les adresses. Détour apporte ce que Luciole n'a pas : **le jeu** (la ville qui se dévoile, la photo qui valide un lieu), **des balades à pied racontées**, et un carnet qui se remplit tout seul en marchant. Deux façons de le vendre, à tester avec eux :

1. **Une expérience Helsinki en plus de Luciole**, offerte sur certains voyages (par exemple la famille de « Sous le soleil de minuit », où le jeu plaît aux enfants), avec un lien depuis Luciole.
2. **Les balades du Welcome Host mises en jeu** (angle proposé, puisque Baptiste l'est) : ses adresses deviennent des lieux à découvrir, ses conseils des extraits audio. Le voyageur garde « son » Welcome Host dans la poche, même quand Baptiste n'est pas là. Comptoir n'a aucun contenu à produire.

Baptiste pitche de l'intérieur, en partenaire local : il ne vend pas un logiciel de plus, il propose de prolonger ce qu'il fait déjà pour leurs voyageurs. La question à poser à son contact en premier : qui chez eux décide des outils numériques, et Luciole peut-elle ouvrir un lien ou un code vers une autre app ?

## 2. La v1 minimale

### Le contenu (choix de Baptiste, 2026-12-17)

La v1 propose quatre choses, pour les deux publics :

1. **Le brouillard de la ville** : Helsinki cachée, dévoilée en marchant et en prenant les lieux en photo.
2. **Des balades thématiques** : street art, design, bord de mer, sauna, histoire, cafés… Chacune avec son tracé, ses étapes et un texte (ou un audio) par étape.
3. **Des lieux touristiques à visiter** : musées, monuments, points de vue, îles.
4. **Des cafés et des restaurants**.

Les sorties (événements datés) passent après la v1.

D'où viennent les lieux :

| Source | Ce qu'elle donne | Limites |
|---|---|---|
| **Adresses de Baptiste (Welcome Host)** | Une sélection courte (une trentaine de lieux), avec un mot de conseil par lieu, marqués « coup de cœur » | Saisie à la main, c'est la partie qui a le plus de valeur |
| **OpenStreetMap** (collecte déjà en place) | Tous les lieux nommés d'Helsinki, environ 4 800 aujourd'hui, avec leur catégorie (culture, patrimoine, restauration…) | Pas d'horaires fiables, pas de photo, pas de note : bon pour le brouillard et « quelque chose par là », pas pour recommander |
| **Linked Events** (API ouverte de la ville d'Helsinki) | Les événements, pour les sorties après la v1 | L'API MyHelsinki (lieux et activités) a été fermée en 2023 |

Proposé : OpenStreetMap remplit la carte, et les adresses de Baptiste sont la couche « recommandée », mise en avant et reprise dans les balades. Un lieu OSM sans recommandation reste un lieu à découvrir (direction seulement) ; un coup de cœur a son mot et, si on le décide, l'itinéraire (question 2).

Ce que ça change pour le prototype : il suffit de 2 balades thématiques complètes et d'une vingtaine de coups de cœur (lieux touristiques, cafés, restaurants) le long de ces balades. Les lieux OSM autour servent de décor.

### Le parcours, de bout en bout

1. L'agence envoie à Baptiste le contenu d'un voyage (fichier ou tableau) ; Baptiste le met en ligne.
2. L'agence reçoit un **code de voyage** (ex. `HEL-NOEL-4K7P`), avec un lien et un QR code à mettre dans le carnet de voyage ou l'e-mail de confirmation.
3. Le voyageur installe l'app, entre le code (ou ouvre le lien). Pas de compte, pas d'e-mail.
4. L'app ouvre son voyage : la carte d'Helsinki, les activités et balades de l'agence.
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
| Sorties (événements datés) | Après la v1 | Hors des quatre contenus choisis ; Linked Events plus tard |
| Anglais, PR 10 | Garder | La plupart des voyageurs ne lisent pas le français |
| Lieux à toi (spots, chez quelqu'un) | Garder, discret | Local, sans serveur, ne coûte rien |
| Import depuis la galerie, PR 6 | Cacher | Utile, pas essentiel ; une permission de plus à expliquer |
| Rappels de voyage, PR 11 | Cacher | Le voyage a des dates fixes, l'arrêt se fait seul à la date de fin |
| Cercle : amis, posts, mots doux, carte d'un ami, lieux envoyés, J'y vais | Cacher | Demande un compte par e-mail (bloqué faute de domaine) et de la modération |
| Partage d'un voyage aux amis, PR 7 | Cacher | Dépend du Cercle |
| Spots publics, balades dessinées par l'utilisateur | Cacher | Contenu utilisateur à modérer |
| Achats de cartes (déjà cachés) | Retirer du parcours | L'agence paie, pas le voyageur |
| Compte par code e-mail | Cacher | Remplacé par le code de voyage |

« Cacher » veut dire : absent du prototype et de la v1, mais le code existant est gardé.

### Ce qui manque

1. **Le voyage côté serveur** : une table `trips` (code, agence, nom, dates, langue) et ses contenus (`trip_items` : activité ou balade, avec ordre, jour conseillé, mot de l'agence). Une route `GET /trips/:code`, ouverte sans compte, qui ne reçoit aucune position. La règle « la position reste sur l'appareil » ne change pas.
2. **L'entrée par code** : un écran au premier lancement (« Tu as un code de voyage ? »), le lien `discover://trip/<code>` et son QR. Sans code, l'app montre Helsinki avec les balades Détour (pour la démo et le store).
3. **La saisie du voyage pour l'agence** : en v1, **pas de back-office**. Un fichier JSON par voyage, semé par un script comme `npm run events` et `npm run walks -- seed` le font déjà. Baptiste fait la saisie pour les premières agences. Un formulaire web viendra quand il y aura plusieurs agences.
4. **La marque de l'agence** : son nom et son logo sur l'écran du voyage. Simple, et c'est ce qui fait qu'elle se sent chez elle.
5. **Des chiffres pour l'agence** : combien de codes activés, combien de balades suivies, sans rien sur les déplacements (compteurs anonymes côté serveur). Sans ça, difficile de renouveler le contrat.
6. **Une première agence et un vrai voyage** : 5 à 10 activités, 2 ou 3 balades, écrits avec elle. C'est le test.

## 3. Pitch d'une page pour Comptoir des Voyages (plan)

1. **Le constat** (vu par votre Welcome Host) : Luciole emmène vos voyageurs partout. Mais une fois à Helsinki, à pied, sans programme, ils font ce que tout le monde fait, et me posent les mêmes questions.
2. **La réponse** : Détour, la ville à découvrir comme un jeu. Helsinki est cachée, elle se dévoile au fil de leurs pas, et chaque lieu se gagne d'une photo.
3. **Ce que ça ajoute à Luciole** : les balades et les adresses de votre Welcome Host à Helsinki, racontées par lui et à découvrir en jeu, un carnet illustré qui se fait tout seul. Pas de doublon avec la logistique.
4. **Pour vos voyageurs** : un code dans leur carnet de voyage ou dans Luciole, pas de compte. Les familles et les curieux y passent des heures.
5. **Pour vous** : vous envoyez le programme, nous mettons le voyage en ligne. Vous voyez combien de clients l'utilisent, jamais où ils vont : les déplacements restent sur leur téléphone.
6. **Captures du prototype** : code, carte avec brouillard, balade, photo qui dévoile, carnet final.
7. **Proposition** : un pilote gratuit sur un voyage Helsinki la saison prochaine, puis un prix par voyageur ou par an.
8. **Contact**.

## 4. Questions pour Baptiste

Ce qui bloque le code :

1. **Le modèle de prix pour les deux publics ?** Aujourd'hui : app payante au téléchargement et achats de cartes (`CLAUDE.md`, `product-concept.md`). Un voyageur d'agence ne doit rien payer. Proposé : app gratuite sur le store ; le grand public a Helsinki et les balades Détour, et paie plus tard des balades ou des villes en plus ; l'agence paie pour ses voyageurs. Il faudra mettre à jour `CLAUDE.md` et le concept.
2. **Itinéraire vers les activités de l'agence ?** La règle « lieu non découvert = direction seulement » gêne un voyageur pressé. Proposé : itinéraire pour les activités choisies par l'agence, direction seulement pour le reste.
3. ~~Quelle agence vises-tu en premier ?~~ Réglé : Comptoir des Voyages (section 1 bis). Baptiste est leur Welcome Host à Helsinki, donc le contact existe ; angle proposé : les balades du Welcome Host.

Ce qui peut attendre :

4. Prix pour l'agence : par voyageur, par voyage, ou forfait annuel ?
5. Marque blanche complète (app au nom de l'agence) ou Détour avec le logo de l'agence ? Proposé : logo seulement en v1.
6. Le code expire-t-il à la fin du voyage, et le carnet reste-t-il lisible après ? Proposé : le contenu de l'agence reste.
7. L'agence veut-elle voir les photos de ses clients (avec leur accord) pour sa communication ? Proposé : pas en v1.

## 5. Le prototype (prochaine étape, sans code)

Avant de toucher à l'app, on montre l'idée à une agence avec un prototype cliquable : des écrans enchaînés, sans serveur ni vraie carte. Il sert à savoir si l'agence achète, et ce qu'elle veut voir.

Écrans du voyageur (le parcours de la section 2) :

1. Accueil : « Tu as un code de voyage ? » et le champ du code.
2. Le voyage : nom, dates, logo de l'agence, programme jour par jour.
3. La carte d'Helsinki avec le brouillard, les activités de l'agence et la position.
4. Fiche d'une activité : mot de l'agence, horaires, itinéraire.
5. Une balade : tracé, étapes, extrait audio.
6. Un café ou un restaurant coup de cœur, avec le mot du Welcome Host.
7. Photo qui valide un lieu, la carte qui se dévoile.
8. Le carnet à la fin du voyage.

Le même prototype montre le parcours grand public : on passe l'écran du code (« Je n'ai pas de code ») et on arrive sur Helsinki avec les balades Détour.

Côté agence, une seule page : le programme du voyage tel qu'elle l'enverrait, et ce qu'elle reçoit (code, QR, chiffres d'usage).

Contenu : l'étape Helsinki d'un de leurs voyages (proposé : « Sous le soleil de minuit », en famille), avec 2 balades thématiques et une vingtaine de coups de cœur de Baptiste (lieux touristiques, cafés, restaurants). Les visuels suivent la charte de `docs/design.md`, à la marque Détour, avec un emplacement « logo de l'agence » plutôt que leur logo : on ne leur montre pas une fausse app Comptoir.

Le prototype et le pitch restent chez Baptiste : rien n'est envoyé à Comptoir avant que le produit soit prêt. Ce qu'on demandera à l'agence le moment venu : utiliserait-elle ça, pour quels voyages, à quel prix, et qui saisirait le programme.

## 6. Les PR ouvertes

Les PR 5 à 12 (pile de fonctions, jamais testée sur le téléphone) restent ouvertes et en attente tant que le prototype n'a pas été montré. Ce que l'agence dira décidera de ce qui entre dans la v1 (tableau de la section 2). Rien n'est perdu à attendre.
