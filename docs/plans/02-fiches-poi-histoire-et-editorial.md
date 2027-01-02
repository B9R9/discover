# Plan 02 — Fiches POI longues, Histoire insolite/classique & Ton éditorial

## Vue d'ensemble

Aujourd'hui, un POI ne dispose que d'une phrase courte dans l'infobulle (`PlaceBubble`). Ce plan donne de la profondeur et du plaisir de lecture à chaque lieu :
1. **Chaque POI a sa page de description longue** : photo en haut, informations pratiques (catégorie, adresse, site officiel, lancement de l'audio, direction/itinéraire) puis récit long.
2. **Les POIs historiques** disposent d'un contenu enrichi structuré en **histoire classique**, **histoire peu banale / insolite** et **tips sur place**, accessible dès l'infobulle et développé sur la page du lieu.
3. **Ton éditorial unifié** : toutes les descriptions sont réécrites pour être amusantes, éveiller la curiosité et donner envie de partager le lieu en un geste.

---

## Décisions d'architecture

- **Schéma POI rétrocompatible (`GuidePlaceDetails`)** : enrichir les entrées POI sans casser les champs courts `fr`/`en` utilisés comme accroche dans l'infobulle :
  - `hook`: accroche vive (1–2 phrases pour l'infobulle et l'aperçu de partage)
  - `longText`: récit complet amusant et immersif (`fr`, `en`, `fi`)
  - `photoUrl` / `photoCredit`: photo d'en-tête (locale légère ou distante cachée, avec placeholder illustré par catégorie)
  - `audioId?: string`: identifiant de capsule audio du POI (branché sur le lecteur existant, généralisé au Plan 04)
  - `tips?: LocalizedText`: conseils malins sur place (meilleure heure, détail caché à lever des yeux, quoi commander)
  - `history?: { classic: LocalizedText; unusual: LocalizedText }`: réservé aux POIs historiques (`heritage` / monuments / lieux chargés d'histoire)
- **Accès rapide depuis l'infobulle (`PlaceBubble`)** :
  - Pour tout POI : bouton **« Lire la suite »** (ou tap sur le titre/carte) qui ouvre la page `/place/[id]`, et bouton **« Écouter »** dès qu'un audio est attaché au POI.
  - Pour un POI historique : sélecteur rapide à puces directement dans l'infobulle (**En bref · Insolite · Classique · Tips**) permettant de picorer l'anecdote peu banale sans quitter la carte, ou d'ouvrir la fiche complète.
- **Respect strict de la règle métier Détour** : sur la page longue d'un POI, un lieu non découvert (hors mode démo guide si brouillard actif) ne propose que la **direction**, jamais l'itinéraire complet, exactement comme sur la carte.

---

## Liste des tâches (tranches verticales)

### Tâche 2.1 : Page de description longue d'un POI (`/place/[id]`)
**Taille :** M (5 fichiers) · **Dépendances :** Aucune

**Description :** Étendre le type et le sélecteur de texte POI (`guideText.ts`), créer l'écran `PlaceDetailScreen.tsx` exposé via la route Expo Router `app/src/app/place/[id].tsx`, et relier `PlaceBubble` ainsi que les cartes d'`explore.tsx` vers cette fiche complète : photo plein cadre en haut avec bouton retour accessible, bandeau d'infos (icône catégorie, adresse, site officiel direct, bouton Itinéraire/Direction, emplacement bouton Audio), puis description longue aérée respectant les styles Nordique et Carnet (clair et sombre).

**Critères d'acceptation :**
- [ ] Toucher « Voir la fiche » sur `PlaceBubble` ou toucher un lieu dans `Explorer` ouvre `/place/[id]` avec photo en haut, bloc infos et description longue.
- [ ] Si le POI possède déjà une piste audio associée, un bouton « Écouter » lance/met en pause l'audio depuis la fiche et coupe proprement le son à la fermeture ou sur Stop.
- [ ] Contraste ≥ 4,5:1 vérifié dans `tokens.test.ts` en modes clair/sombre et styles Nordique/Carnet.
- [ ] Traductions UI ajoutées en `fr`, `en`, `fi`, `sv`.

**Vérification :**
- [ ] Tests composants asynchrones (`await render`, `await fireEvent.press`) : `npm test -- app/src/screens/PlaceDetailScreen.test.tsx`
- [ ] Typecheck & lint : `npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/places/guideText.ts`
- `app/src/screens/PlaceDetailScreen.tsx` (nouveau, < 300 lignes)
- `app/src/screens/PlaceDetailScreen.test.tsx` (nouveau)
- `app/src/app/place/[id].tsx` (nouveau, 1 ligne de ré-export)
- `app/src/components/MapBubbles.tsx`

---

### Tâche 2.2 : Volets « Histoire peu banale », « Histoire classique » et « Tips » sur les POIs historiques
**Taille :** S (3–4 fichiers) · **Dépendances :** Tâche 2.1

**Description :** Ajouter le composant `HistoricalPlaceTabs.tsx` utilisable à la fois en version compacte dans l'infobulle (`PlaceBubble`) et en sections complètes dans `PlaceDetailScreen`. Dès qu'un POI possède `history` / `tips`, l'utilisateur peut basculer dès l'infobulle entre l'**anecdote peu banale** (« Ce qu'on ne raconte pas »), l'**histoire classique** (les repères clés) et les **tips pratiques**.

**Critères d'acceptation :**
- [ ] Sur un POI historique, l'infobulle affiche les onglets/puces permettant de lire l'histoire insolite, l'histoire classique et les tips sans quitter la carte.
- [ ] Sur un POI non historique (ex. coffee shop récent), l'infobulle reste épurée (accroche + tips éventuels, sans onglets historiques vides).
- [ ] Sur `PlaceDetailScreen`, les trois encarts sont mis en page distinctement selon la charte (`docs/design.md`).

**Vérification :**
- [ ] Tests : `npm test -- app/src/components/HistoricalPlaceTabs.test.tsx app/src/screens/PlaceDetailScreen.test.tsx`
- [ ] Typecheck : `npm run typecheck`

**Fichiers touchés :**
- `app/src/components/HistoricalPlaceTabs.tsx` (nouveau)
- `app/src/components/HistoricalPlaceTabs.test.tsx` (nouveau)
- `app/src/components/MapBubbles.tsx`
- `app/src/screens/PlaceDetailScreen.tsx`

---

### Tâche 2.3 : Bouton de partage « Pépite » & Réécriture éditoriale curieuse et amusante (Helsinki & Paris)
**Taille :** M (4 fichiers) · **Dépendances :** Tâches 2.1 et 2.2

**Description :** Ajouter sur `PlaceDetailScreen` (et en action rapide) un partage natif (`Share.share` React Native, zéro dépendance tierce) qui génère un court texte complice tiré de l'anecdote / punchline du lieu. Rédiger les descriptions longues, tips, histoires classiques et histoires peu banales pour le catalogue Helsinki et Paris avec une charte éditoriale précise : **amusant, véridique (sourcé), piquant la curiosité et donnant envie de le raconter à quelqu'un** (en `fr`, `en` et `fi`).

**Critères d'acceptation :**
- [ ] Chaque POI d'Helsinki et Paris dispose d'une description longue vivante + d'un tip concret ; chaque POI historique dispose de ses deux récits (classique + peu banal) sourcés.
- [ ] Le bouton « Partager » ouvre la feuille de partage native du téléphone avec le nom du lieu, l'anecdote d'accroche et l'adresse, sans envoyer aucune donnée privée au serveur.
- [ ] Un test vérifie qu'aucun POI du catalogue n'a de description longue ou d'accroche manquante dans les langues actives.

**Vérification :**
- [ ] Tests : `npm test -- app/src/features/places/`
- [ ] Format, typecheck & lint : `npm run format && npm run typecheck && npm run lint`

**Fichiers touchés :**
- `app/src/features/places/placeShareText.ts` (nouveau)
- `app/src/screens/PlaceDetailScreen.tsx`
- `app/src/features/places/guide.json` (ou découpage par ville sous `features/places/catalogs/` au Plan 04)
- `app/src/features/places/guideParis.json`

---

### Checkpoint final Plan 02
- [ ] `npm run format && npm run typecheck && npm run lint && npm test` tout vert.
- [ ] Vérification visuelle clair/sombre et grande taille de police sur infobulle historique + page longue POI.
- [ ] Mise à jour de `docs/README.md`, `docs/design.md` (composant fiche longue & encart insolite) et `docs/roadmap.md`.

## Risques et parades
| Risque | Impact | Parade |
| :--- | :--- | :--- |
| Anecdotes historiques inventées (hallucinations LLM) | Élevé | Sourcer chaque anecdote insolite sur des archives/guides officiels (MyHelsinki Historia, HAM, Carnavalet, BnF) comme exigé dans `PILOTE.md` |
| Infobulle trop haute sur petit écran quand les onglets historiques s'ouvrent | Moyen | Limiter l'aperçu dans l'infobulle à 4 lignes avec renvoi fluide vers `/place/[id]` pour le texte intégral |
