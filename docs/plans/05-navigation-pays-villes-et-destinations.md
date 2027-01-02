# Plan 05 — Navigation Pays → Villes → Villages artistiques, Tips culture & 10 Nouvelles Destinations

## Vue d'ensemble

Ce plan fait passer Détour d'un duo `Helsinki | Paris` à une application multi-pays et multi-échelles fluide :
1. **Refonte de la sélection des destinations (Carte & Réglages)** et **niveaux de carte avec transitions caméra** : **Pays → Ville / Village artistique → Événements & Lieux**.
2. **Tips sur le pays, sa culture et ses habitudes**, intégrés à la fois au niveau Pays (fiche + capsule audio d'accueil) et en rappels contextuels dans les lieux.
3. **10 nouvelles destinations** servies via l'architecture légère du Plan 04 :
   - **Finlande (villes)** : **Turku**, **Porvoo**, **Rovaniemi**, **Tampere**
   - **Finlande (villages artistiques & historiques)** : **Fiskars**, **Mathildedal** (*Matilda*), **Billnäs** (*Bilnäs*)
   - **France** : **Le Blanc-Mesnil**, **Bordeaux**
   - **États-Unis** : **New York**

---

## Décisions d'architecture

- **Modèle de destination autonome à 2 familles (`DestinationKind`)** :
  Chaque entrée de `destinations.ts` appartient à un `CountryId` (`finland`, `france`, `usa`) et est **propre à elle-même** (son propre centre, ses propres `bounds`, ses propres balades et POIs, sans se mélanger avec une autre ville) :
  - `'city'` : villes autonomes — **Helsinki**, **Porvoo**, **Turku**, **Tampere**, **Rovaniemi**, **Paris**, **Le Blanc-Mesnil**, **Bordeaux**, **New York** (chacune sélectionnable directement au même niveau dans son pays).
  - `'art_village'` : villages artistiques et historiques (*ruukki* d'artisans et de design) — **Fiskars**, **Mathildedal**, **Billnäs** (affichés dans une sous-section dédiée 🎨 *Villages d'art & d'histoire* du pays dans le sélecteur, et avec un marqueur distinctif sur la carte de niveau Pays).
- **3 niveaux de carte & transitions fluides (`CameraRef.flyTo / fitBounds`)** :
  - **Niveau 1 — Pays (zoom ~4.5–6)** : centré sur le pays choisi ; affiche les épingles des villes et villages d'art du pays + un tiroir/carte en bas **« Clés du pays : culture & habitudes »** (avec bouton audio Chatterbox 90 s + cartes *À savoir / À faire / Faux-pas à éviter*).
  - **Niveau 2 — Ville ou Village d'art (zoom ~11–13.5)** : transition caméra animée (`flyTo` 900 ms, respectant `ReduceMotion`) vers la destination choisie ; les villages voisins restent visibles sous forme de repères discrets aux bords ou via « Aux alentours ».
  - **Niveau 3 — Quartier / Rue (zoom ≥ 14)** : POIs filtrables, tracés de balades, événements et fêtes actifs du jour.
- **Sélecteur unifié Carte & Réglages (`DestinationPickerSheet.tsx`)** :
  - Sur la carte : remplace la barre de 2 pilules `CitySwitch.tsx` par **un seul bouton pilule** (`🇫🇮 Helsinki ▾`) + un bouton rapide de dézoom niveau Pays (`🇫🇮`).
  - Au tap : ouvre une feuille modale groupée par **Pays** (Finlande, France, États-Unis), avec sous-groupe *Villes* et sous-groupe *Villages d'art & escapades*, barre de recherche rapide et indicateur « Téléchargé hors-ligne ».
  - Dans `Profil → Réglages` : ouvre ce même sélecteur pour changer de destination par défaut et gérer ses packs hors-ligne.
- **Vérification stricte des positions GPS (zéro coordonnée inventée)** :
  - Finlande : API `servicemap` / Digitransit / National Land Survey (Maanmittauslaitos) & OpenStreetMap vérifié.
  - France (Le Blanc-Mesnil, Bordeaux) : Base Adresse Nationale (`api-adresse.data.gouv.fr`) + OpenStreetMap (et vérification de l'historique éventuel de la branche `origin/worktree-bug-gironde-bordeaux`).
  - New York : NYC Open Data / OpenStreetMap vérifié.

---

## Liste des tâches (tranches verticales)

### Tâche 5.1 : Modèle `Country` / `Destination` (incluant `art_village`) & Sélecteur Carte + Réglages
**Taille :** M (5 fichiers) · **Dépendances :** Plan 04 Tâche 4.1

**Description :** Faire évoluer `features/city/cities.ts` vers un catalogue typé de **Pays** (`COUNTRIES`) et **Destinations** (`DESTINATIONS`, avec `countryId`, `kind: 'city' | 'town' | 'art_village'`, `timeZone`, `center`, `bounds`, `parentHubId?: DestinationId`). Remplacer les pilules multiples de `CitySwitch.tsx` par une pilule compacte ouvrant `DestinationPickerSheet.tsx` (groupé par pays, badges « Village d'art », recherche) et brancher le même sélecteur dans `ProfileScreen.tsx`.

**Critères d'acceptation :**
- [ ] Avec 12 destinations enregistrées, l'en-tête de la carte tient sur une seule pilule compacte sans débordement sur petit écran.
- [ ] Les villages artistiques (Fiskars, Mathildedal, Billnäs) apparaissent clairement sous leur pays avec le badge *Village d'art* (et non noyés au même rang que New York ou Paris).
- [ ] Changer de destination depuis la carte ou depuis `Profil → Réglages` met à jour SQLite (`city`) et synchronise la carte, Balades et Explorer.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/city/cities.test.ts app/src/components/DestinationPickerSheet.test.tsx`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/city/cities.ts`
- `app/src/features/city/cities.test.ts`
- `app/src/components/CitySwitch.tsx`
- `app/src/components/DestinationPickerSheet.tsx` (nouveau)
- `app/src/screens/ProfileScreen.tsx`

---

### Tâche 5.2 : Niveau Carte « Pays » & Transitions caméra (`Pays ↔ Ville ↔ Lieu`)
**Taille :** M (4–5 fichiers) · **Dépendances :** Tâche 5.1

**Description :** Ajouter sur `MapScreen` la gestion de l'échelle Pays (`viewLevel: 'country' | 'city'`) : toucher le bouton Pays dans l'en-tête (ou dézoomer sous le seuil `zoom < 8`) anime la caméra vers l'emprise du pays et affiche une couche MapLibre `CountryDestinationsLayer.tsx` (marqueurs cliquables des villes et villages artistiques du pays). Toucher une ville ou un village artistique déclenche une transition fluide `flyTo` vers ses `bounds` et charge ses POIs/balades. Changer de pays enchaîne un dézoom/vol fluide vers la nouvelle destination (instantané si l'accessibilité « Réduire les animations » est active).

**Critères d'acceptation :**
- [ ] Depuis Helsinki, passer au niveau « Finlande » montre d'un coup d'œil Helsinki, Porvoo, Fiskars, Billnäs, Mathildedal, Turku, Tampere et Rovaniemi sur la carte.
- [ ] Toucher Fiskars ou Turku sur la carte nationale zoome avec une transition fluide et ouvre la carte locale de cette destination.
- [ ] Avec « Réduire les animations » activé sur le système, la caméra bascule sans animation longue génante.

**Vérification :**
- [ ] Tests : `npm test -- app/src/screens/MapScreen.test.tsx`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/components/CountryDestinationsLayer.tsx` (nouveau)
- `app/src/features/map/cameraTransitions.ts` (nouveau)
- `app/src/screens/MapScreen.tsx`
- `app/src/screens/MapScreen.test.tsx`

---

### Tâche 5.3 : Tips sur le pays, sa culture et ses habitudes (Fiche Pays + Audio + Micro-tips)
**Taille :** M (4 fichiers) · **Dépendances :** Tâche 5.2, Plan 04 Tâche 4.3

**Description :** Créer le contenu structuré et le composant `CountryCultureCard.tsx` affiché au niveau Pays sur la carte ET en en-tête de l'onglet Explorer :
- **Finlande** : étiquette du sauna, rapport au silence et à l'espace personnel, *jokamiehenoikeus* (droit d'accès à la nature), pause *kahvi & pulla*, chaussures à l'entrée, sécurité hivernale/réflecteurs (*heijastin*).
- **France** : le « Bonjour » obligatoire en entrant dans une boutique, rythme des marchés et heures de table, carafe d'eau et pain inclus, terrasses et vie de quartier.
- **États-Unis (New York)** : culture du *tipping* (18–22 %), rythme des *delis* / *bodegas*, règles implicites du trottoir et du métro (uptown/downtown, local/express).
Chaque fiche Pays inclut **une capsule audio Chatterbox amusante** (« Le kit de survie culturel en 90 secondes ») en `fr`, `en`, `fi` et relie certains conseils aux POIs correspondants.

**Critères d'acceptation :**
- [ ] Au niveau carte Pays et dans Explorer, l'utilisateur peut lire les cartes « Culture & habitudes » et lancer l'audio culturel du pays en `fr`, `en`, `fi`.
- [ ] Les textes suivent le ton amusant, bienveillant et curieux défini au Plan 02, avec bouton de partage d'un tip culturel.

**Vérification :**
- [ ] Tests : `npm test -- app/src/components/CountryCultureCard.test.tsx`
- [ ] Typecheck & i18n : `npm run typecheck && npm test -- app/src/lib/i18n/t.test.ts`

**Fichiers touchés :**
- `app/src/features/city/countryCulture.json` (nouveau, ou servi par pack pays)
- `app/src/components/CountryCultureCard.tsx` (nouveau)
- `app/src/components/CountryCultureCard.test.tsx` (nouveau)
- `app/src/app/explore.tsx`

---

### Checkpoint A (après Tâches 5.1 à 5.3)
- [ ] Architecture multi-pays, transitions caméra, affichage des villages d'art et fiches/audios culturels validés et testés avant l'injection massive des 10 nouvelles destinations.

---

### Tâche 5.4 : Destinations Finlande — Turku, Porvoo, Tampere, Rovaniemi
**Taille :** M (packs données + tests de validation) · **Dépendances :** Checkpoint A, Plans 01–04

**Description :** Constituer et valider les packs complets (POIs vérifiés avec sites officiels directs, descriptions longues amusantes + volets historiques insolite/classique/tips, marchés/halles, bibliothèques/culture, saunas, plages, balades piétonnes recalées via `footRoute.ts`, fêtes locales et audios Chatterbox `fr`/`en`/`fi`) pour :
- **Porvoo** (ville autonome à part entière) : vieux Porvoo en bois, greniers rouges au bord de la rivière, cathédrale (histoire Diète de 1809 + anecdotes), torréfacteurs, chocolateries et berges.
- **Turku** : château, cathédrale, berges de l'Aura, Kauppahalli, bibliothèque principale, Ruissalo (plages & villas).
- **Tampere** : anciennes usines de briques rouges Finlayson & Tampella au bord des rapides Tammerkoski, capitale mondiale du sauna public (Rajaportti, Rauhaniemi, Kaupinoja), Kauppahalli, musée Moomin, Pyynikki.
- **Rovaniemi** : ensemble architectural d'Alvar Aalto (bibliothèque, hôtel de ville, Lappia-talo), Arktikum, confluent Kemijoki/Ounasjoki, culture lapone/arctique authentique au-delà des clichés touristiques.

**Critères d'acceptation :**
- [ ] Coordonnées GPS contrôlées sur registres finlandais / OSM ; tracés piétons continus ; 0 URL de comparateur.
- [ ] Audios Chatterbox (`fr`, `en`, `fi`) générés et servis via le système de packs du Plan 04 (zéro alourdissement du binaire).

**Vérification :**
- [ ] Script de validation automatique des packs (coordonnées dans `bounds`, URLs officielles, champs i18n complets, tracés valides) + `npm test`.

**Fichiers touchés :**
- `server/recommended/{porvoo,turku,tampere,rovaniemi}.json`
- `server/walks/{porvoo,turku,tampere,rovaniemi}-*.json`
- `scripts/validate_destination_pack.ts` (nouveau validateur commun)

---

### Tâche 5.5 : Villages artistiques finlandais — Fiskars, Mathildedal, Billnäs
**Taille :** M (packs données + liaisons « Aux alentours ») · **Dépendances :** Checkpoint A

**Description :** Créer les 3 packs `kind: 'art_village'` pour les anciennes forges (*ruukki*) devenues villages d'artisans, d'artistes et de gastronomie locale :
- **Fiskars** (*Fiskarsin ruukki*, fondé en 1649) : coopérative d'artisans/designers Onoma, ateliers de verre/bois/céramique, brasserie-distillerie artisanale, balade le long de la rivière Fiskarsinjoki.
- **Billnäs** (*Billnäsin ruukki*, fondé en 1641 à Raasepori, à 10 km de Fiskars) : halles de briques et forges historiques au bord du Mustionjoki, chocolaterie, artisans, liaison douce avec Fiskars.
- **Mathildedal** (*Matilda*, parc national de Teijo près de Salo/Turku) : maisons d'ouvriers rouges au bord de l'archipel, boulangerie de village, microbrasserie, alpagas, sentiers entre mer et lacs de Teijo.

**Critères d'acceptation :**
- [ ] Les 3 villages remontent clairement sur la carte nationale finlandaise (badge *Village d'art*) et dans la section *Villages d'art* du sélecteur de destinations (et Fiskars ↔ Billnäs, distants de ~10 km, peuvent se voir mutuellement via « Aux alentours »).
- [ ] Minimum 10–15 POIs d'ateliers/histoire/gastronomie vérifiés et 1 à 2 balades commentées par village en `fr`, `en`, `fi`.

**Vérification :**
- [ ] Validateur `validate_destination_pack.ts` + `npm test`.

**Fichiers touchés :**
- `server/recommended/{fiskars,billnas,mathildedal}.json`
- `server/walks/{fiskars,billnas,mathildedal}-*.json`
- `app/src/features/city/cities.ts`

---

### Tâche 5.6 : Destinations France — Le Blanc-Mesnil & Bordeaux
**Taille :** M (packs données + événements/marchés) · **Dépendances :** Checkpoint A

**Description :** Créer les packs complets pour **Le Blanc-Mesnil** (rattaché aussi au rayon « Aux alentours » de Paris !) et **Bordeaux** (en vérifiant d'abord s'il existe des éléments réutilisables sur `origin/worktree-bug-gironde-bordeaux`) :
- **Le Blanc-Mesnil** : Parc urbain Jacques Duclos (le plus grand de Seine-Saint-Denis), Ferme Notre-Dame, patrimoine architectural des cités-jardins et modernisme de banlieue (André Lurçat), marchés de la ville, Musée de l'Air et de l'Espace voisin au Bourget (en limite/alentours), lieux culturels (Deux Pièces Cuisine, médiathèque Édouard-Glissant), anecdotes historiques peu banales.
- **Bordeaux** : quais et Miroir d'eau, Chartrons, Saint-Michel & Marché des Capucins, Halles de Bacalan / Boca Foodcourt (filtre Marchés & Food courts !), Darwin, Cité du Vin, bibliothèques/musées (CAPC, Mériadeck), shopping rue Sainte-Catherine / passage Sarget, balades thématiques (dont Cinéma & Histoire maritime) + escapades « Aux alentours » (océan/plages, vignobles).

**Critères d'acceptation :**
- [ ] Les marchés français et food courts de Bordeaux et du Blanc-Mesnil remontent bien sous le filtre dédié « Marchés & food courts ».
- [ ] Le Blanc-Mesnil est sélectionnable directement comme destination **et** visible via « Aux alentours » depuis Paris.
- [ ] Coordonnées vérifiées sur la Base Adresse Nationale / OSM ; sites officiels uniquement ; audios `fr`, `en`, `fi`.

**Vérification :**
- [ ] Validateur `validate_destination_pack.ts` + `npm test`.

**Fichiers touchés :**
- `server/recommended/{blanc-mesnil,bordeaux}.json`
- `server/walks/{blanc-mesnil,bordeaux}-*.json`
- `app/src/features/city/cities.ts`

---

### Tâche 5.7 : Destination États-Unis — New York
**Taille :** M (pack données + fuseau `America/New_York` + fêtes locales) · **Dépendances :** Checkpoint A

**Description :** Ajouter le pays **États-Unis** (`usa`, fuseau `America/New_York`) et le pack complet **New York** :
- POIs iconiques et pépites de quartier (Manhattan, Brooklyn, Queens) couvrant toutes les catégories : Food courts & marchés (Chelsea Market, Essex Market, Smorgasbord, Time Out Market Dumbo — lien officiel du lieu sur place), Culture & grandes bibliothèques (NYPL Stephen A. Schwarzman Building et son histoire insolite des lions Patience & Fortitude, MoMA, Brooklyn Museum, Morgan Library), Plages accessibles en métro (Coney Island, Rockaway Beach !), Parcs (Central Park, High Line, Brooklyn Bridge Park), Shopping indépendant & historique.
- Balades thématiques incluant **New York Cinéma** (scènes cultes : *Ghostbusters* Hook & Ladder 8 + NYPL, *When Harry Met Sally* Katz's, *Taxi Driver*, *Spider-Man* / *Once Upon a Time in America* à DUMBO).
- Calendrier des fêtes locales (`feasts` par ville/pays) et gestion propre du fuseau `America/New_York` pour les événements du jour.

**Critères d'acceptation :**
- [ ] Les dates/heures d'événements et le filtre « actif aujourd'hui » utilisent `America/New_York` (vérifié par un test unitaire depuis un appareil réglé sur `Europe/Paris` ou `Europe/Helsinki`).
- [ ] Fiche culture États-Unis / New York active au niveau Pays ; POIs, balades Cinéma, plages et food courts complets avec audios `fr`, `en`, `fi`.

**Vérification :**
- [ ] Validateur `validate_destination_pack.ts` + `npm test` + `npm run typecheck`.

**Fichiers touchés :**
- `app/src/features/city/cities.ts`
- `app/src/features/events/feasts.ts` (calendrier par destination)
- `server/recommended/new-york.json`
- `server/walks/new-york-*.json`

---

### Checkpoint final Plan 05
- [ ] Les 12 destinations (Helsinki, Paris + 10 nouvelles) passent toutes `validate_destination_pack.ts`.
- [ ] Le poids de l'application de base reste stable (~30 Mo) grâce au chargement de packs du Plan 04.
- [ ] `npm run format && npm run typecheck && npm run lint && npm test` tout vert.
- [ ] Mise à jour complète de `docs/README.md`, `docs/runbook.md` et `docs/roadmap.md`.
