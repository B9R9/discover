# Détour • Helsinki à l’oreille

Pilote Android pour une présentation à Comptoir des Voyages. Aucune affiliation annoncée.
Les quatre ambiances de synthèse accompagnent désormais des récits lus par la voix française de l’appareil. En anglais, seules les ambiances sont jouées. Les textes en français et anglais invitent à comparer chaque composition avec le lieu réel.

## Essai à distance

Ouvrir Helsinki-racontee.html dans un navigateur et sélectionner une étape. Cette démo autonome ne demande ni GPS ni compte. Choisir une voix française. La disponibilité hors ligne dépend des voix installées.

## Essai mobile

1. Utiliser Node 24, lancer `npm ci` à la racine, puis `cd app && npx expo install expo-speech` et reconstruire le client natif Android puis suivre docs/runbook.md et app/.env.example pour relier l’app au serveur de test.
2. Vérifier la présence de la balade de server/walks/helsinki-centre.json. Si absente, suivre server/walks/README.md sur la base de test uniquement. Un second semis crée un doublon.
3. Dans Balades, ouvrir « Le centre d'Helsinki, de la gare à la cathédrale ». Vérifier le libellé Immersion sonore. L’association dépend du titre exact, de l’absence d’auteur et du départ près de la gare. Pour généraliser, prévoir une clé éditoriale stable en base.
4. Essayer Écouter librement, changer de piste, mettre en pause, relancer le récit depuis le début et fermer. La fermeture doit couper le son. Vérifier les deux langues. Les MP3 locaux sont intégrés au bundle. Le chargement de la liste des balades et du fond de carte reste dépendant du réseau.
5. Pour Écouter sur place, autoriser la position et garder la fiche ouverte. Tester les quatre étapes sur Android réel, GPS précis puis dégradé, avec et sans casque. Vérifier les interruptions par appel, la reprise, la priorité des alertes et la lecture manuelle si la position manque. Aucun guidage de traversée ni déclenchement garanti en arrière-plan.

## Avant diffusion

- Lancer `node scripts/test-helsinki.mjs` pour contrôler les ressources et les règles de déclenchement sur distances simulées. Lancer ensuite `npm run format`, revoir les changements puis exécuter les contrôles de .github/workflows/ci.yml, dont typecheck, lint et tests.
- Vérifier le tracé réellement recalé et chaque déclenchement sur le terrain. Faire valider les textes par un guide local. Faire écouter au casque à bas volume.
- Pour chaque environnement, tester les droits d’accès aux données, la suppression de compte, les permissions et la politique de confidentialité. Valider les secrets côté serveur et les procédures de restauration.
- Produire un build Android signé, le tester en diffusion interne puis valider le retour à la version précédente. Aucun déploiement effectué.
- Ce pilote ne fournit ni console agence ni attribution de voyages par code. Avant une vente, convenir du contenu réservé aux voyageurs, du support et des indicateurs de satisfaction.

## Narration française

Laisser le téléphone en français. Le lecteur met le fond en boucle à 16 % pendant la voix. Tester le volume sur plusieurs appareils, la prononciation des noms finlandais et les interruptions. La démo HTML propose aussi de désactiver le fond. Le verrou de dépendances pour expo-speech a été ajouté manuellement et contrôlé par npm ci --dry-run. Régénérer et vérifier l’intégrité du paquet avec accès au registre avant distribution.

## Repères historiques

- [Gare centrale, MyHelsinki](https://www.myhelsinki.fi/places/helsinki-central-railway-station/)
- [Monument à Runeberg, HAM](https://www.hamhelsinki.fi/en/sculptures/johan-ludvig-runebergs-memorial/)
- [Marché au hareng, Ville d’Helsinki](https://tapahtumat.hel.fi/en/articles/general/helsinki-baltic-herring-market-kicks-off-helsinkis-autumn-season)
- [Cathédrale, paroisse d’Helsinki](https://www.helsinginseurakunnat.fi/en/helsingintuomiokirkko/artikkelit/esed2f4rd)
- [Statues, paroisse d’Helsinki](https://www.helsinginseurakunnat.fi/en/helsingintuomiokirkko/artikkelit/kafedralnyjsobor)

## Mise à jour GPS — Détour Balade

Utiliser Detour-Balade.html pour cette version du podcast. Sur téléphone, privilégier un hébergement HTTPS. Accepter la localisation et garder la page visible. Les navigateurs peuvent bloquer le démarrage de la voix. Le bouton de reprise permet de réessayer. Sans GPS, choisir un chapitre. Les deux modes utilisent le même texte. Le mixage dynamique par phrase est propre à la démo web.

Chaque récit local est lancé dans un rayon de 40 m sur une mesure récente (15 s maximum, précision annoncée de 30 m ou mieux). Il se termine même si on s’éloigne. Un récit terminé ne repart plus pendant cette session. Un arrêt suivi d’un redémarrage remet le parcours à zéro. Sélectionner un chapitre quitte le mode automatique.

Coordonnées indicatives à tester sur place, issues de repères cartographiques © OpenStreetMap contributors (https://www.openstreetmap.org/copyright) et des vues de la statue de Runeberg. Les étapes du fichier de semis ont changé. Pour une balade déjà publiée, corriger la géométrie existante sur la base de test avant diffusion sans dupliquer la balade.

## Collection Helsinki • 4 balades, 16 étapes

Ouvrir docs/demo/Detour-Balade.html. Choisir le parcours en haut, puis le GPS ou une étape individuelle. Le changement de parcours arrête l’écoute et le GPS. Le navigateur doit autoriser la localisation pour le mode automatique. Les distances sont à vol d’oiseau. Aucune navigation piétonne dans le lecteur web.

Dans l’app, vérifier les tracés déjà publiés avant mise en service. Les définitions locales architecture, katajanokka-jugend et suomenlinna ont changé. Actualiser les géométries existantes sur la base de test, sans relancer le semis en double. Vérifier les points sur place, particulièrement la porte du Roi et le quai du ferry. Aucun accès aux bâtiments n’est nécessaire pour écouter les récits.

### Sources éditoriales

- Architecture — [Amos Rex](https://amosrex.fi/en/about-us/about-amos-rex/), [Oodi](https://oodihelsinki.fi/en/facilities/floors/), [Finlandia](https://www.finlandiatalo.fi/finlandia-talo/arkkitehtuuri-ja-design/), [Kamppi](https://www.myhelsinki.fi/visit/neighbourhoods/72-hours-in-downtown-helsinki/).
- Suomenlinna — [Débarcadère](https://suomenlinna.fi/en/suomenlinna-visitor-centre-the-best-tips-for-your-visit/), [Église](https://www.finnisharchitecture.fi/projects/suomenlinna-church), [Musée](https://suomenlinnatours.com/en/activities-at-suomenlinna/suomenlinna-museum/), [Légende de la porte](https://forte-cultura.com/en/suomenlinna-fi/).
- Katajanokka — [Cathédrale](https://www.myhelsinki.fi/places/uspenski-cathedral/), [Histoire du quartier](https://historia.hel.fi/en/alueet/southern/katajanokka-from-disgrace-to-art-nouveau-gem), [Allas](https://www.allaspool.fi/en/pools-and-saunas/).

## Pilote Helsinki • Apparence

Le style Nordique est actif par défaut. Dans Profil → Réglages → Apparence, désactiver Style nordique pour retrouver Carnet. La préférence est enregistrée en SQLite. Elle est indépendante du style du fond de carte et du mode clair ou sombre du système. Tester les deux choix après redémarrage, dans les deux modes du système. Vérifier la lisibilité à grande taille de police.

L’onglet Balades affiche les parcours éditoriaux d’Helsinki. Le filtre Audio permet de retrouver les quatre parcours sonorisés. La liste dépend des données publiées sur le serveur. La carte démarre sur Helsinki avant la première position réelle. La localisation conserve sa précision et son comportement normal.

La démo docs/demo/Detour-Balade.html reproduit les deux styles pour les quatre parcours sonores. Réglages est accessible en haut de page. La démo utilise le stockage du navigateur si disponible.

## Explorer • Helsinki

Quinze lieux sélectionnés dans le fichier de recommandations. Les cartes sont disponibles sans connexion. La sélection est indépendante de la progression sur la carte et ne marque aucune découverte. Chaque fiche renvoie à une page d’information externe et à Google Maps pour l’itinéraire à pied par nom et adresse. Les distances indicatives sont calculées à vol d’oiseau avec les coordonnées approximatives du catalogue. Vérifier les entrées sur place avant diffusion. Aucun horaire en temps réel.

La démo HTML ajoute un raccourci depuis le lecteur pour classer les adresses depuis l’étape affichée. Dans l’application mobile, ouvrir Explorer puis Autour de moi. La demande concerne une position ponctuelle. Tester avec et sans permission. Les favoris sont stockés sur l’appareil, séparément dans le navigateur et dans l’application.

## Explorer par envie

La dernière version contient 19 lieux répartis en six catégories et sept sélections thématiques. Les durées sont des idées de temps à consacrer à une halte. Les suggestions ne tiennent pas compte des horaires en temps réel, des files, des transports ni de la météo.

Explorer → Les coups de cœur de votre Welcome Host → Modifier la sélection locale permet de cocher ou retirer des lieux sur cet appareil. Cette collection est un exemple éditorial indépendant des favoris du voyageur. Aucun compte d’agence, transfert de données, publication ou partage entre voyageurs. Les choix sont conservés dans le navigateur si le stockage local est disponible, et dans SQLite pour le client mobile. Pour la production, prévoir validation éditoriale et droits par agence avant diffusion.
