# Plan 03 — Nouveaux filtres, Catégories POI, Balades Cinéma & Glace à Helsinki

## Vue d'ensemble

Ce plan enrichit la découverte thématique sur la carte et dans l'onglet Balades / Explorer :
1. **Nouvelles catégories de POIs et filtres Carte/Explorer** :
   - **Plages** (`beach`) visibles sur la carte avec leur propre filtre.
   - **Marchés & Food courts** (`market_foodcourt`, surtout en France mais aussi halles nordiques) en POIs avec **un filtre dédié séparé** des restaurants et cafés.
   - **Shopping** (`shop`) avec son propre filtre.
   - **Culture** (`culture`) qui remplace le filtre trop étroit « Musées » et **rattache les Bibliothèques** (Oodi, Bibliothèque nationale de Finlande, BnF Richelieu, Sainte-Geneviève…) aux musées et lieux culturels.
   - **Design District** (`design`) avec son propre filtre. rajouté mias architecture a faire, toruver les adresses
   - **Marche au puce** (`flea_market`) avec son propre filtre.rajouté mias architecture a faire, toruver les adresses
2. **Filtre « Aux alentours » dans les Balades (et POIs proches)** : permet de voir les balades et pépites dans un rayon d'escapade autour de la ville sélectionnée.
3. **Balades sur le thème du Cinéma** : parcourir les lieux de tournage de scènes cultes.
4. **Marches sur la glace à Helsinki** : prises en compte uniquement lorsque le statut officiel des pistes hivernales municipales l'autorise.
5. **a explore pour plus de contenu** : https://www.myhelsinki.fi/visit-helsinki/
---

## Décisions d'architecture

- **Alignement des catégories entre `shared` et `app`** :
  Dans `shared/src/index.ts`, étendre proprement `PLACE_CATEGORIES` (ou mapper vers des clés stables au lieu d'indices numériques `kind: 0..5` fragiles dans `guide*.json`) :
  - `cafe` (☕ Cafés)
  - `restaurant` (🍽️ Restaurants & bars)
  - `market` (🧺 Marchés & food courts — **séparé** de `restaurant` et `cafe`)
  - `culture` (🏛️ Culture — regroupe **musées, bibliothèques**, salles et centres d'art)
  - `heritage` (🏰 Histoire & monuments)
  - `park` (🌳 Parcs & nature)
  - `beach` (🏖️ Plages)
  - `sauna` (🧖 Saunas & bains)
  - `shop` (🛍️ Shopping)
  Les filtres horizontaux de `MapToggles` n'affichent que les catégories ayant au moins 1 POI dans la zone courante (ex. pas de puce « Saunas » vide si une ville n'en a pas).
- **Rayon court périurbain du filtre « Aux alentours » (`AROUND_CITY_MARGIN_KM = 15`)** :
  - Chaque ville du catalogue (**Helsinki, Porvoo, Turku, Tampere, Paris, Bordeaux…**) est **entièrement autonome et propre à elle-même** : « Aux alentours » ne doit jamais aspirer une autre ville autonome du catalogue !
  - Mode normal (par défaut) : `isInCity(city, point)` (strictement dans les `bounds` urbains de la ville).
  - Mode **« Aux alentours »** activé : inclut la couronne périurbaine immédiate jusqu'à **12–15 km hors des limites (`bounds`) de la ville** (`distanceToBoundsKm(city.bounds, point) <= (city.aroundMarginKm ?? 15)` **ET** `!belongsToAnotherCatalogCity(point, city.id)`). Exemples concrets : îles/forêts d'Espoo ou Vantaa juste autour d'Helsinki, Ruissalo/archipel proche autour de Turku, Billnäs à 10 km de Fiskars, communes limitrophes autour de Paris/Bordeaux — sans jamais mélanger Porvoo avec Helsinki.
- **Collecte OSM côté serveur mise à jour** : mettre à jour le mapping Overpass dans `server/src/collect/` pour taguer correctement `amenity=library` → `culture`, `amenity=marketplace` / `amenity=food_court` → `market`, `natural=beach` / `leisure=beach_resort` → `beach`, et les commerces patrimoniaux/remarquables → `shop`.
- **Sécurité « Marches sur la glace » à Helsinki** :
  - Brancher un connecteur serveur léger sur l'API municipale ouverte des installations sportives d'extérieur d'Helsinki (**Lipas / Ulkoliikunta.fi**, unités de type patinoire marine / piste hivernale sur glace `retkiluistelurata` / `jäälatu` / tracés entretenus type Laajalahti–Munkkiniemi ou Vuosaari).
  - **Fail-closed strict** : si l'API municipale indique `closed` / `unusable`, ou si la dernière vérification a plus de **18 heures**, le tracé sur glace **n'est pas affiché** comme praticable (ou affiche un badge rouge « Glace non ouverte par la Ville » dans Explorer) et ne propose aucun guidage. Lorsqu'une piste officielle est ouverte, affichage d'un bandeau sécurité obligatoire (rester sur le tracé balisé, courants sous les ponts, pics à glace *jäänaskalit*, urgence 112).

---

## Liste des tâches (tranches verticales)

### Tâche 3.1 : Nouvelle taxonomie de filtres (Plages, Marchés & Food courts séparés, Shopping, Culture + Bibliothèques)
**Taille :** M (5 fichiers) · **Dépendances :** Aucune

**Description :** Remplacer le tableau rigide à 6 indices `['café', 'restaurant', 'musée', 'sauna', 'marché', 'parc'][p.kind]` de `useGuidePlaces.ts` par des clés de catégories explicites incluant `beach`, `market` (Marchés & Food courts, distinct de `restaurant`/`cafe`), `shop` (Shopping) et `culture` (englobant Musées et Bibliothèques). Adapter `MapToggles.tsx`, `explore.tsx` et le mapping OSM `server/src/collect/` + traductions `fr`, `en`, `fi`, `sv`.

**Critères d'acceptation :**
- [ ] Une bibliothèque (ex. Oodi à Helsinki, BnF Richelieu à Paris) remonte sous le filtre **Culture** (et non ignorée ou isolée).
- [ ] Les marchés et food courts s'activent/désactivent via leur propre filtre **Marchés & food courts**, indépendamment des restaurants et cafés.
- [ ] Les filtres **Plages** et **Shopping** filtrent leurs POIs sur la carte et dans Explorer, et se masquent automatiquement si la ville courante n'a aucun lieu de cette catégorie.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/places/ app/src/lib/i18n/t.test.ts server/src/collect/`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `shared/src/index.ts`
- `app/src/features/places/useGuidePlaces.ts`
- `app/src/components/MapToggles.tsx`
- `app/src/app/explore.tsx`
- `app/src/lib/i18n/{fr,en,fi,sv}.ts`

---

### Tâche 3.2 : Ajout des POIs Plages, Marchés & Food courts (France/Finlande), Bibliothèques et Shopping
**Taille :** M (4 fichiers) · **Dépendances :** Tâche 3.1

**Description :** Enrichir les catalogues d'Helsinki et Paris (et les seeds `server/recommended/`) avec des adresses vérifiées (coordonnées issues de `api.hel.fi/servicemap` et BAN/OSM, sites web officiels directs) :
- **Helsinki** : Plages (Hietaranta / Hietsu, Pihlajasaari, Aurinkolahti), Halles & Food courts (Vanha kauppahalli, Hakaniemen kauppahalli, Hietalahden kauppahalli, Teurastamo,https://trainfactory.com/, https://www.myhelsinki.fi/visit/eat-and-drink/quick-guide-helsinki-market-halls/), Culture/Bibliothèques (Oodi, Bibliothèque nationale de Finlande, Rikhardinkadun kirjasto), Shopping design (Design District / Fredrikinkatu, Artek, Marimekko, Academic Bookstore).
- **Paris** : Marchés & Food courts (Marché d'Aligre, Marché des Enfants-Rouges, Marché Bastille, Marché Saint-Quentin, Ground Control, La Félicità / Communale), Culture/Bibliothèques (BnF Richelieu, Bibliothèque Sainte-Geneviève, Bibliothèque Forney), Shopping (Passages couverts, Merci, Shakespeare and Company, puces), Plages urbaines / baignades d'été Bassin de la Villette.

**Critères d'acceptation :**
- [ ] Toutes les coordonnées GPS proviennent du registre officiel ou d'OpenStreetMap (écart < 20 m de l'entrée réelle).
- [ ] Toutes les URLs passent le test anti-comparateurs du Plan 01 (`guideUrls.test.ts`).
- [ ] Chaque nouveau filtre affiche immédiatement des lieux pertinents à Helsinki et Paris.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/places/`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/features/places/guide.json`
- `app/src/features/places/guideParis.json`
- `server/recommended/helsinki.json`
- `server/recommended/paris.json`

---

### Tâche 3.3 : Filtre « Aux alentours » dans Balades et Carte (couronne périurbaine 12–15 km)
**Taille :** M (5 fichiers) · **Dépendances :** Aucune

**Description :** Ajouter dans `features/city/cities.ts` une fonction pure `isAroundCity(city, coord, allCities)` qui sélectionne les balades et POIs situés dans la couronne périurbaine immédiate (**12 à 15 km autour des `bounds` de la ville**, personnalisable via `city.aroundMarginKm`), tout en **excluant strictement** tout point tombant dans les `bounds` d'une autre destination autonome du catalogue (Helsinki, Porvoo, Turku, etc. restent chacune chez elle). Ajouter la puce filtre **« Aux alentours »** dans l'onglet Balades (`OutingsScreen.tsx`) et sur la carte.

**Critères d'acceptation :**
- [ ] Filtre désactivé : seules les balades et adresses situées dans `city.bounds` apparaissent.
- [ ] Filtre « Aux alentours » activé : ajoute uniquement les balades/POIs de la proche périphérie (≤ 15 km des limites de la ville) sans jamais faire remonter Porvoo ou Turku quand on est sur Helsinki.
- [ ] Tests unitaires sur `isAroundCity` (dans la ville, dans la couronne ≤ 15 km, dans une autre ville autonome → exclu, au-delà de 15 km → exclu).

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/city/cities.test.ts`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/city/cities.ts`
- `app/src/features/city/cities.test.ts`
- `app/src/screens/OutingsScreen.tsx`
- `app/src/screens/MapScreen.tsx`
- `app/src/lib/i18n/{fr,en,fi,sv}Outings.ts`

---

### Checkpoint A (après Tâches 3.1 à 3.3)
- [ ] `npm run typecheck && npm run lint && npm test` au vert.
- [ ] Filtres Plages, Marchés & Food courts, Shopping, Culture (+ Bibliothèques) et « Aux alentours » fonctionnels en 4 langues.

---

### Tâche 3.4 : Balades sur les thèmes du Cinéma (lieux de scènes cultes)
**Taille :** M (4–5 fichiers) · **Dépendances :** Tâche 3.1

**Description :** Ajouter un tag/thème `cinema` (🎬 Cinéma) dans l'onglet Balades et créer les premières balades thématiques **Cinéma** recalées sur le réseau piéton (`footRoute.ts`) :
- **Paris Cinéma** : *Montmartre d'Amélie Poulain & Minuit à Paris* (Café des Deux Moulins, Maison Collignon, Saint-Étienne-du-Mont) et *Paris d'Inception & de la Nouvelle Vague* (Pont de Bir-Hakeim, rue César-Franck, Pont-Neuf, Quai des Orfèvres).
- **Helsinki Cinéma** : *Le Helsinki d'Aki Kaurismäki & Helsinki doublure d'Hollywood* (lieux des *Feuilles mortes*, Corona/Andorra/Kallio, Place du Sénat ayant doublé Saint-Pétersbourg/Moscou dans *Reds* et *Gorky Park*).

**Critères d'acceptation :**
- [ ] Les tracés piétons suivent de vraies voies piétonnes (`footRoute.ts`) et chaque étape correspond à une scène de film réelle et documentée.
- [ ] Un filtre thématique « Cinéma » dans l'onglet Balades permet d'isoler ces parcours en un clic.
- [ ] Aucun point intermédiaire muet n'est dessiné comme étape cliquable (règle de `lessons.md`).

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/walks/`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `server/walks/paris-cinema-montmartre.json` (nouveau)
- `server/walks/paris-cinema-rive-gauche.json` (nouveau)
- `server/walks/helsinki-cinema-kaurismaki.json` (nouveau)
- `app/src/features/demo/demoWalks.ts`
- `app/src/screens/OutingsScreen.tsx`

---

### Tâche 3.5 : Marches sur la glace à Helsinki avec vérification officielle d'ouverture
**Taille :** M (5 fichiers) · **Dépendances :** Aucune

**Description :** Créer côté serveur `server/src/events/helsinkiIceTracks.ts` qui interroge l'API ouverte municipale des pistes hivernales entretenues par la Ville d'Helsinki (Ulkoliikunta / Lipas : pistes sur glace marine officiellement damées et contrôlées) et expose un endpoint léger `GET /cities/helsinki/ice-status` (avec horodatage `checkedAt` et statut par tracé : `open` | `closed` | `unknown`). Côté app (`features/walks/useIceWalkStatus.ts`), n'activer sur la carte les balades d'hiver sur glace **que** si `status === 'open'` et `now - checkedAt < 18h`, et afficher une modale/bandeau d'avertissement de sécurité avant de démarrer le parcours.

**Critères d'acceptation :**
- [ ] Si le statut officiel est `closed`, `unknown`, hors-ligne expiré (> 18 h) ou en été, aucune marche sur la glace n'apparaît comme praticable sur la carte.
- [ ] Lorsque l'autorité municipale marque une piste officielle comme ouverte (`open`), la balade s'affiche avec un badge « Glace contrôlée par la Ville — vérifié il y a X h » et exige l'acquittement d'un rappel sécurité (rester sur le tracé balisé, éviter ponts et chenaux, pics à glace *jäänaskalit*, 112).
- [ ] Tests unitaires couvrant les 4 états (`open` frais, `open` périmé > 18 h, `closed`, erreur réseau → masqué par sécurité).

**Vérification :**
- [ ] Tests : `npm test -- server/src/events/ app/src/features/walks/`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `shared/src/index.ts`
- `server/src/events/helsinkiIceTracks.ts` (nouveau)
- `server/src/api/` (route `iceStatus.ts` + fake dans `*.test.ts`)
- `app/src/features/walks/useIceWalkStatus.ts` (nouveau)
- `app/src/components/IceSafetyBanner.tsx` (nouveau)

---

### Checkpoint final Plan 03
- [ ] `npm run format && npm run typecheck && npm run lint && npm test` tout vert.
- [ ] Mise à jour de `docs/README.md`, `docs/runbook.md` et `docs/roadmap.md`.

## Risques et parades
| Risque | Impact | Parade |
| :--- | :--- | :--- |
| Danger physique si une marche sur la glace s'affiche sur cache obsolète au dégel | Critique | Politique *fail-closed* stricte : TTL max 18 h sur `checkedAt`, uniquement les tracés municipaux balisés, zéro tracé « glace libre » improvisé |
| Trop de puces de filtres sur une seule ligne de la carte | Moyen | Barre horizontale défilante (`ScrollView horizontal`) n'affichant que les catégories non vides dans la ville active |
