# Leçons

Ajoute ici chaque erreur corrigée et la règle qui évite de la refaire. Relis ce fichier au début de chaque session.

Format :
- **Erreur** : ce qui s'est passé
- **Règle** : ce qu'on fait désormais

## Entrées

- **Erreur** : le texte des onglets non sélectionnés utilisait `colors.paper` sur la barre `tabBar`. Correct en clair, presque invisible en sombre (`#1C1A21` sur `#121017`), et je ne l'ai vu qu'après le passage à `userInterfaceStyle: automatic`. Le test de contraste ne couvrait pas ce couple.
- **Règle** : un texte posé sur un fond propre (barre, bouton, carte) a son token `on<Fond>` dans les deux jeux de couleurs et une ligne dans `tokens.test.ts`. Ne jamais réutiliser `paper` ou `ink` comme couleur de texte sur un fond qui n'est pas celui de la page. Après un changement global de thème, ouvrir chaque écran en clair ET en sombre.

- **Erreur** : j'ai d'abord supposé que les consignes Claude devaient rester à la racine, sans vérifier que Claude Code accepte aussi `.claude/CLAUDE.md`.
- **Règle** : vérifier les emplacements officiellement chargés par l'outil et distinguer les consignes d'agent des documents produit partagés avant de proposer une organisation.

- **Erreur** : la doc et le runbook n'étaient pas prévus dans le workflow ; rien ne forçait à les écrire pendant le développement.
- **Règle** : chaque changement met à jour `docs/README.md` et `docs/runbook.md` dans le même commit, et `.claude/lessons.md` avant de clore la tâche (règle 7 de `.claude/CLAUDE.md`).

- **Erreur** : avec « réduire les animations », `withDelay` et `withTiming` de Reanimated sautent aussi le délai : l'écran de lancement aurait disparu tout de suite. Vu seulement en rendant l'écran dans ce mode.
- **Règle** : un fondu qui sert de minuterie passe `ReduceMotion.Never` au délai et à l'animation. Vérifier chaque écran animé aussi avec les animations réduites.

- **Erreur** : après ajout d'`expo-task-manager`, l'app plantait sur le téléphone dès qu'une position arrivait en arrière-plan (permission `RECEIVE_BOOT_COMPLETED` manquante). Les tests Jest ne pouvaient pas le voir.
- **Règle** : après tout ajout de module natif, vérifier le manifeste généré (`app/android/app/src/main/AndroidManifest.xml`) et lancer l'app sur le téléphone en lisant `adb logcat | grep -E "FATAL|AndroidRuntime"` avant de dire que c'est fini.

- **Erreur** : premier choix de bibliothèque d'union (`polyclip-ts`) pris sans mesure ; 7 fois plus lente que `polygon-clipping` sur nos données.
- **Règle** : pour du calcul lourd côté app, écrire d'abord le test de perf avec des données réalistes, puis choisir la bibliothèque sur mesure.

- **Erreur** : `syncBackgroundTracking` ne démarrait la tâche que si `hasStartedLocationUpdatesAsync` renvoyait `false`. Après un crash, la tâche restait enregistrée sans service : plus jamais d'enregistrement en arrière-plan.
- **Règle** : ne pas se fier à l'état « enregistré » d'une tâche native pour savoir si elle tourne ; rendre le démarrage idempotent et l'appeler à chaque synchronisation. Vérifier sur l'appareil avec `dumpsys activity services`.

- **Erreur** : l'app ouverte et la tâche de fond pouvaient écrire une position en même temps ; les deux lisaient le même dernier point, d'où deux points à 0,8 m.
- **Règle** : toute écriture qui lit puis écrit (`recordLocations`) passe par une file unique.

- **Erreur** : le test de perf du brouillard imposait 1,5 s en temps absolu ; il passait sur le Mac (1,2 s) et a cassé la CI GitHub (2,2 s).
- **Règle** : pas de seuil en millisecondes absolues dans un test qui tourne en CI. Comparer deux mesures sur la même machine (ici : un nouveau point coûte moins de 1/20 de la construction complète), avec au plus un plafond large contre les régressions énormes.

- **Erreur** : `npx prettier --write src ../docs` lancé depuis `app/` a reformaté `docs/design.md` en entier : le `.prettierignore` de la racine (qui exclut `*.md`) n'est pas lu quand Prettier tourne depuis un sous-dossier.
- **Règle** : formater avec `npm run format` depuis la racine, jamais Prettier à la main sur des chemins hors du dossier courant.

- **Erreur** : pendant un test sur le téléphone, mes appuis `adb` sont partis dans une autre app : une notification en haut de l'écran les a interceptés.
- **Règle** : avant chaque appui `adb`, vérifier que l'app a le focus (`dumpsys window | grep mCurrentFocus`) et éviter le haut de l'écran ; s'arrêter et demander dès qu'une autre app apparaît.

- **Erreur** : formulaire rendu défilant pour le clavier, mais rien ne défilait : Android plein écran (edge-to-edge) ne réduit pas l'écran quand le clavier s'ouvre.
- **Règle** : tout écran avec un champ texte est dans un `KeyboardAvoidingView` (`behavior="padding"`), vérifié sur le téléphone clavier ouvert.

- **Erreur** : test hors ligne sur le téléphone (serveur arrêté) jugé d'abord comme un `fetch` bloqué. En fait, le cache HTTP d'Android répondait à la place du serveur (`Cache-Control: max-age=3600`) : ni requête, ni erreur, et le repli sur SQLite n'était pas testé du tout.
- **Règle** : pour tester un repli hors ligne ou un appel réseau sur l'appareil, vider d'abord le cache HTTP de l'app (`run-as ... rm -rf cache/http-cache`) et prouver par un log quel chemin a été pris, au lieu de déduire à partir d'un silence.

- **Erreur** : appuis `adb` à des coordonnées lues sur une capture : après la fermeture du clavier la page avait bougé, l'appui est tombé sur le mauvais bouton et le test de connexion est reparti de zéro (un code e-mail perdu, 60 s d'attente).
- **Règle** : sur le téléphone, appuyer sur un élément par son texte, avec les coordonnées lues dans `uiautomator dump` juste avant l'appui, jamais d'après une capture plus ancienne.

- **Erreur** : clé secrète Supabase enregistrée depuis `supabase projects api-keys` sans `--reveal` : le CLI renvoie une valeur masquée (`sb_secret_3o··········`) de la bonne longueur, refusée ensuite avec `Invalid API key`.
- **Règle** : après avoir enregistré un secret, le tester tout de suite par un appel réel (ici l'endpoint admin, attendu 200) avant de s'en servir ailleurs.

- **Erreur** : la tâche de fond ouvrait la base avec `openDatabaseAsync` puis `closeAsync` à chaque position. expo-sqlite lui rend la connexion native déjà ouverte par `SQLiteProvider` ; quand le ramasse-miettes JS libère cette poignée, `sharedObjectDidRelease` ferme la connexion partagée, et toute requête de l'app échoue ensuite (`NativeDatabase.prepareAsync has been rejected`, `NullPointerException`). Invisible avec 106 lieux, systématique vers 20 s avec 3 500 lieux en cache (plus de mémoire, ramasse-miettes plus tôt).
- **Règle** : une seule poignée expo-sqlite par base et par processus, gardée en vie, jamais fermée par un module qui partage la connexion de `SQLiteProvider`. Après un changement de volume de données, laisser l'app ouverte au moins 2 min sur le téléphone en lisant `adb logcat -s ReactNativeJS:V`.

- **Erreur** : une ANR sur le téléphone juste après l'ajout de RevenueCat, d'abord attribuée au paywall. La pile de l'ANR (bugreport) et le même test sur le code d'avant (`git stash`) ont montré que c'était ancien : au lancement, environ 30 s de calcul (3 500 lieux en cache) bloquent JS et l'écran ; un appui pendant ce temps donne l'ANR.
- **Règle** : sur une ANR, lire la pile (`adb bugreport`, puis `FS/data/anr/` dans le zip) et refaire le même geste sur le code d'avant le changement, au même moment après le lancement, avant d'accuser le changement.

- **Erreur** : le lendemain, appuis `adb` lancés sans vérifier le focus : l'app n'était plus au premier plan, les appuis sont tombés sur l'écran d'accueil et ont ouvert l'app Téléphone (aucun appel passé). La vérification du focus était faite, mais dans la même commande que les appuis, sans arrêt si elle échouait.
- **Règle** : vérifier le focus dans une commande à part, lire le résultat, et n'envoyer les appuis que si `mCurrentFocus` est `com.b9r9.dtour`. Sinon, ne rien toucher et demander.

- **Erreur** : avec un département entier en cache (3 493 lieux), le lancement bloquait l'app environ 30 s. Deux causes, invisibles avec les 106 lieux de Biscarrosse : une liste qui rendait chaque lieu (17 533 vues natives), et une insertion SQLite attendue par lieu (16,5 s d'allers-retours JS et natif).
- **Règle** : toute liste affichée est bornée (ou virtualisée) dès qu'elle vient de données serveur. Toute écriture SQLite de plus de quelques dizaines de lignes passe par des insertions groupées. Mesurer sur le téléphone avec le volume réel (`dumpsys meminfo` pour le nombre de vues, logs de durée) avant et après.

- **Erreur** : j'ai commencé à détailler des changements au runner sans avoir d'abord séparé ses capacités déjà présentes de ses lacunes, malgré l'existence de fichiers locaux ignorés et de worktrees.
- **Règle** : avant de proposer une évolution d'agent, inventorier le code local ignoré, l'état persistant et tous les worktrees ; ne planifier que les lacunes vérifiées et préserver tout état préexistant.

- **Erreur** : le délai d'appel Claude de 30 minutes rendait toute indisponibilité trop bloquante, et le relais Hermes n'était pas défini.
- **Règle** : pour une orchestration multi-agent, utiliser un délai court et explicite, permettre le relais local pour la planification/implémentation, mais conserver une revue indépendante comme condition d'approbation ; reprendre une revue suspendue sans réexécuter l'implémentation.

## Runner local : modes et reprise

- Un repli ne doit jamais valider : le travail d'Hermes finit en `awaiting_claude_review`, et seule une revue Claude réelle (après un health check borné) le fait passer à `approved`.
- Ne pas réessayer une erreur d'authentification, de crédit ou de quota : seuls timeout et réseau, avec un nombre borné d'essais.
- Un arbre Git sale est normal : mesurer ce que l'agent change par empreinte (baseline) au lieu d'exiger un arbre propre, et ne jamais envoyer à Claude les changements de l'utilisateur.
- Garder chaque module sous 500 lignes : déplacer les fonctions dans un nouveau module et les ré-importer, les tests patchent les noms du runner.

- **Erreur** : la charte annonçait « contraste 4,5:1 pour tout texte » et « 6:1 » sur le bouton principal sans les mesurer ; le rouge tampon faisait 4,43:1 sur le papier (5,49:1 sur le bouton) et, en sombre, 4,09:1 sur les cartes.
- **Règle** : tout couple texte/fond de la charte est dans `app/src/theme/tokens.test.ts`, qui échoue sous 4,5:1. On change la valeur du token, pas l'exigence.

- **Erreur** : tests de composants écrits en synchrone ; `@testing-library/react-native` 14 rend et déclenche les événements en asynchrone (`render function has not been called`).
- **Règle** : dans les tests de composants, `await render(...)` et `await fireEvent.press(...)`.

- Un corps JSON limité à quelques Ko ne suffit pas pour une liste d'ids : dimensionner la limite sur le pire cas (5000 ids de 120 caractères) avant d'ajouter une route qui reçoit une liste.

- **Erreur** : ajouter un service (`placeShares`, `events`) à `Services` casse tous les tests qui construisent l'objet à la main.
- **Règle** : après avoir ajouté un champ à `Services`, chercher `walks: fakeWalks(` dans `server/src/api/*.test.ts` et ajouter le fake partout dans la même passe ; le fake qui dépend du cercle prend la même instance `fakeSocial()` que le test.

- **Erreur** : la PR 14 partait de `main` (sans l'anglais de la PR 10) ; fusionnée sur la pile, ses clés n'avaient pas de texte anglais et un test construisait `CachedPlace` sans `recommended`.
- **Règle** : une branche qui ne part pas de la pile se fusionne dessus avant d'ajouter quoi que ce soit, puis typecheck tout de suite ; chaque nouvelle clé de `fr*.ts` a son texte dans `en*.ts`.
- Cacher une fonctionnalité, c'est passer son interrupteur à `false` dans `app/src/features/flags/features.ts`, pas supprimer son code ; ses tests forcent l'interrupteur à `true`.

- **Erreur** : livrer à Baptiste des ambiances sonores fabriquées par programme, sans pouvoir les écouter. Il les a trouvées affreuses.
- **Règle** : pas de son d'ambiance synthétisé ; une voix enregistrée seule, ou un vrai enregistrement libre de droits. Dire clairement ce qui n'a pas été écouté, et livrer une page d'écoute avant de brancher tout le contenu.
- **Erreur** : une image d'Helsinki masquée pour Paris au lieu d'être remplacée. **Règle** : quand on ajoute une ville, chercher chaque élément propre à l'ancienne (images comprises) et fournir son équivalent.
- L'écran Explorer (`app/src/app/explore.tsx`) était resté sur Helsinki, jugé « désactivé » à tort : une route absente de `_layout.tsx` garde quand même son onglet. Avant d'écarter un écran, vérifier qu'il n'est vraiment pas accessible.
- `router.project-osrm.org` ignore le profil `foot` de l'URL et calcule pour la voiture. Pour un tracé à pied : `features/walks/footRoute.ts`.

- **Erreur** : les 50 premières adresses d'Helsinki étaient placées à la main ; 36 étaient fausses de plus de 50 m, donc impossibles à valider par une photo sur place.
- **Règle** : une position ne se devine pas. À Helsinki, la prendre dans le registre de la Ville (`api.hel.fi/servicemap`) ; ailleurs, dans une source vérifiable. Une balade se contrôle en regardant son tracé sur une carte.

- **Erreur** : le test d'Explorer tournait sans fin après l'ajout d'un hook qui lit la base : le faux `useSQLiteContext` rendait un nouvel objet à chaque rendu, donc l'effet `[db]` repartait toujours.
- **Règle** : un faux `useSQLiteContext` rend toujours le même objet, comme le vrai.

- **Erreur** : les appels à `queryRenderedFeatures` de la carte passaient `layerIds`, un nom d'option d'une ancienne version de MapLibre : ignorée, elle faisait chercher dans toutes les couches, et un toucher pouvait être pris pour un autre repère. Le typecheck le signalait, mais ses erreurs déjà connues cachaient celle-ci.
- **Règle** : l'option s'appelle `layers` (v11). Lire les erreurs de typecheck du fichier qu'on modifie, même anciennes.

- **Erreur** : `queryRenderedFeatures(point, { layerIds })` : MapLibre React Native 11 attend `layers` et ignore le reste sans rien dire. Toutes les couches répondaient, un départ de balade passait pour un lieu inconnu et aucune infobulle ne s'ouvrait. TypeScript le signalait, mais `main` avait déjà des dizaines d'erreurs de types.
- **Règle** : ne pas fusionner avec un typecheck rouge ; une erreur « No overload matches this call » sur une API native est un bug à corriger, pas du bruit.

- **Erreur** : la carte d'une balade audio dessinait tous les points de passage du tracé (6) alors que le guide n'avait que 4 récits : Baptiste cherchait un son à chaque point.
- **Règle** : un point dessiné sur une carte promet quelque chose à toucher ou à écouter. Les points qui ne servent qu'au calcul du tracé ne se dessinent pas, et la carte et le panneau lisent la même liste.

- **Erreur** : recherche de sons par script sur Freesound avant d'avoir lu son `robots.txt`, qui interdit les robots de Claude.
- **Règle** : lire le `robots.txt` d'un site avant la première requête par script, y compris pour des fichiers sous licence libre.

- **Erreur** : interpréter dans un retour UX brut « voix générée via Chatterbox fort accent québécois » comme une demande d'accent québécois (alors que c'était le défaut observé), et proposer un rayon de 85 km pour « Aux alentours » qui englobait d'autres villes autonomes comme Porvoo.
- **Règle** : dans un retour UX télégraphique, distinguer le défaut constaté de la cible voulue. Pour les audios français : **français de France métropolitaine sans accent québécois, en alternant voix d'homme et voix de femme** (idem alternance homme/femme en `en` et `fi`). Pour le filtre « Aux alentours » : rayon périurbain court (~12–15 km hors limites de la ville) ; chaque ville du catalogue (Helsinki, Porvoo, Turku…) reste autonome et ne déborde jamais dans une autre.
